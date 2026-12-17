"use server";

import { isStoreDemoMode } from "@/lib/storefront";
import { onlyDigits } from "@/lib/format";
import {
  checkoutSchema,
  orderItemsSchema,
  zodFieldErrors,
} from "@/lib/validation";
import type { ActionState } from "@/lib/action-state";
import {
  calculateShipping,
  ShippingError,
} from "@/lib/shipping-server";
import {
  isMercadoPagoConfigured,
  MercadoPagoError,
} from "@/lib/mercadopago";
import { createPreferenceForOrder } from "@/lib/payment-orders";
import { updateOrderStatus } from "@/lib/orders";
import type { ShippingQuote } from "@/lib/shipping";

export async function placeOrderAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (isStoreDemoMode()) {
    return {
      status: "error",
      message:
        "O checkout está desativado no modo de demonstração. A loja está apenas apresentando o catálogo.",
    };
  }

  if (!isMercadoPagoConfigured()) {
    return {
      status: "error",
      message:
        "O pagamento está temporariamente indisponível. Configure as credenciais do Mercado Pago para finalizar.",
    };
  }

  const accepted = formData.get("accepted") === "on";
  if (!accepted) {
    return {
      status: "error",
      message: "Confirme que você está ciente das condições do pedido.",
      fieldErrors: {
        accepted: ["Confirme para continuar."],
      },
    };
  }

  let items: Array<{ variantId: number; quantity: number }>;
  try {
    const parsed = JSON.parse(String(formData.get("items") ?? "[]"));
    const result = orderItemsSchema.safeParse(parsed);
    if (!result.success) {
      return {
        status: "error",
        message: "Sua sacola precisa ser revista antes de continuar.",
      };
    }
    items = result.data;
  } catch {
    return {
      status: "error",
      message: "Não foi possível ler sua sacola. Tente novamente.",
    };
  }

  const rawData = {
    customerName: String(formData.get("customerName") ?? ""),
    customerEmail: String(formData.get("customerEmail") ?? ""),
    customerPhone: onlyDigits(String(formData.get("customerPhone") ?? "")),
    addressCep: onlyDigits(String(formData.get("addressCep") ?? "")),
    addressStreet: String(formData.get("addressStreet") ?? ""),
    addressNumber: String(formData.get("addressNumber") ?? ""),
    addressComplement: String(formData.get("addressComplement") ?? ""),
    addressNeighborhood: String(formData.get("addressNeighborhood") ?? ""),
    addressCity: String(formData.get("addressCity") ?? ""),
    addressState: String(formData.get("addressState") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    paymentMethod: "checkout_pro",
  };

  if (rawData.customerPhone.length < 10 || rawData.customerPhone.length > 11) {
    return {
      status: "error",
      message: "Informe um telefone válido com DDD.",
      fieldErrors: {
        customerPhone: ["Informe um telefone com DDD."],
      },
    };
  }

  const parsed = checkoutSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Revise os campos destacados para continuar.",
      fieldErrors: zodFieldErrors(parsed.error),
    };
  }

  const expectedSubtotalCents = Number(
    formData.get("expectedSubtotalCents") ?? NaN,
  );
  if (!Number.isInteger(expectedSubtotalCents)) {
    return {
      status: "error",
      message: "Valor do pedido inválido. Revise a sacola.",
    };
  }

  const selectedServiceId = String(
    formData.get("shippingServiceId") ?? "",
  ).trim();

  let selected: ShippingQuote | null = null;
  if (selectedServiceId) {
    try {
      const quotes = await calculateShipping({
        destinationCep: parsed.data.addressCep,
        items,
      });
      selected = quotes.find((quote) => quote.id === selectedServiceId) ?? null;
    } catch (error) {
      if (error instanceof ShippingError) {
        return {
          status: "error",
          message: error.message,
          fieldErrors: {
            shippingServiceId: ["Calcule e selecione uma opção de frete."],
          },
        };
      }
      return {
        status: "error",
        message: "Não foi possível confirmar o frete agora. Tente novamente.",
      };
    }

    if (!selected) {
      return {
        status: "error",
        message: "Selecione uma opção de frete válida antes de finalizar.",
        fieldErrors: {
          shippingServiceId: ["Selecione uma opção de frete."],
        },
      };
    }
  } else {
    selected = {
      id: "",
      serviceId: "",
      label: "Frete teste (R$ 0,00)",
      company: "",
      priceCents: 0,
      deliveryDays: 0,
      estimatedDaysMin: 0,
      estimatedDaysMax: 0,
    };
  }

  const { OrderError, placeOrder } = await import("@/lib/orders");

  let order;
  try {
    order = await placeOrder({
      ...parsed.data,
      shippingMethod: selected.label,
      shippingCents: selected.priceCents,
      shippingServiceId: selected.serviceId,
      shippingCompany: selected.company,
      shippingDeliveryDays: selected.deliveryDays,
      items,
      expectedSubtotalCents,
    });
  } catch (error) {
    if (error instanceof OrderError) {
      return { status: "error", message: error.message };
    }
    console.error("Erro ao registrar pedido", error);
    return {
      status: "error",
      message:
        "Não foi possível registrar o pedido agora. Tente novamente em instantes.",
    };
  }

  try {
    const result = await createPreferenceForOrder(order.orderId);
    return {
      status: "success",
      message: "Pedido registrado. Redirecionando para o Mercado Pago.",
      redirectUrl: result.preference.initPoint,
      token: order.publicToken,
    };
  } catch (error) {
    await updateOrderStatus(order.orderId, "canceled");
    if (error instanceof MercadoPagoError) {
      return { status: "error", message: error.message };
    }
    console.error("Erro ao criar preferência Mercado Pago", error);
    return {
      status: "error",
      message:
        "Não foi possível iniciar o pagamento no Mercado Pago. O pedido foi cancelado e o estoque reservado foi devolvido.",
    };
  }
}
