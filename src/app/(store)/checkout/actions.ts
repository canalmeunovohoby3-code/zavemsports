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
import { createPaymentForOrder } from "@/lib/payment-orders";
import { updateOrderStatus } from "@/lib/orders";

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
    paymentMethod: String(formData.get("paymentMethod") ?? ""),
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

  let quotes;
  try {
    quotes = await calculateShipping({
      destinationCep: parsed.data.addressCep,
      items,
    });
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

  const selectedServiceId = String(
    formData.get("shippingServiceId") ?? "",
  ).trim();
  const selected = quotes.find((quote) => quote.id === selectedServiceId);
  if (!selected) {
    return {
      status: "error",
      message: "Selecione uma opção de frete válida antes de finalizar.",
      fieldErrors: {
        shippingServiceId: ["Selecione uma opção de frete."],
      },
    };
  }

  const cardToken = String(formData.get("cardToken") ?? "").trim();
  const cardPaymentMethodId = String(
    formData.get("cardPaymentMethodId") ?? "",
  ).trim();
  const cardIssuerId = String(formData.get("cardIssuerId") ?? "").trim();
  const cardInstallments = Number(formData.get("cardInstallments") ?? 1);
  const cardIdentificationType = String(
    formData.get("cardIdentificationType") ?? "",
  ).trim();
  const cardIdentificationNumber = String(
    formData.get("cardIdentificationNumber") ?? "",
  ).trim();

  if (parsed.data.paymentMethod === "credit_card") {
    if (!cardToken || !cardPaymentMethodId) {
      return {
        status: "error",
        message:
          "Os dados do cartão não foram tokenizados. Revise o pagamento.",
        fieldErrors: {
          paymentMethod: ["Preencha os dados do cartão novamente."],
        },
      };
    }
    if (
      !Number.isInteger(cardInstallments) ||
      cardInstallments < 1 ||
      cardInstallments > 24
    ) {
      return {
        status: "error",
        message: "Selecione um número válido de parcelas.",
        fieldErrors: { paymentMethod: ["Parcelamento inválido."] },
      };
    }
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
    const result = await createPaymentForOrder({
      orderId: order.orderId,
      paymentMethod: parsed.data.paymentMethod,
      card:
        parsed.data.paymentMethod === "credit_card"
          ? {
              token: cardToken,
              paymentMethodId: cardPaymentMethodId,
              issuerId: cardIssuerId || undefined,
              installments: cardInstallments,
              identificationType: cardIdentificationType || undefined,
              identificationNumber: cardIdentificationNumber || undefined,
            }
          : undefined,
    });

    if (["rejected", "cancelled", "refunded", "charged_back"].includes(result.payment.status)) {
      return {
        status: "error",
        message:
          result.payment.statusDetail ||
          "O pagamento foi recusado. Revise os dados e tente novamente.",
      };
    }

    return {
      status: "success",
      message: "Pedido registrado.",
      token: order.publicToken,
    };
  } catch (error) {
    await updateOrderStatus(order.orderId, "canceled");
    if (error instanceof MercadoPagoError) {
      return { status: "error", message: error.message };
    }
    console.error("Erro ao criar pagamento Mercado Pago", error);
    return {
      status: "error",
      message:
        "Não foi possível iniciar o pagamento. O pedido foi cancelado e o estoque reservado foi devolvido.",
    };
  }
}
