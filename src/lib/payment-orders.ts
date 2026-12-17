import type { OrderDetail } from "@/lib/types";
import {
  createCardPayment,
  createMercadoPagoPreference,
  createPixPayment,
  findMercadoPagoPaymentByReference,
  getMercadoPagoPayment,
  MercadoPagoError,
  type MercadoPagoCardData,
  type MercadoPagoPayment,
} from "@/lib/mercadopago";
import { getOrderById, updateOrderPayment } from "@/lib/queries";
import { updateOrderStatus } from "@/lib/orders";

const FAILED_STATUSES = new Set([
  "rejected",
  "cancelled",
  "refunded",
  "charged_back",
]);

export function isPaymentFinal(status: string) {
  return status === "approved" || FAILED_STATUSES.has(status);
}

export async function applyPaymentResult(
  order: OrderDetail,
  payment: MercadoPagoPayment,
) {
  await updateOrderPayment(order.id, {
    provider: "mercadopago",
    paymentId: payment.id || order.paymentId,
    status: payment.status,
    statusDetail: payment.statusDetail,
    pixQrCode: payment.pixQrCode,
    pixQrCodeBase64: payment.pixQrCodeBase64,
    pixTicketUrl: payment.pixTicketUrl,
  });

  if (payment.status === "approved") {
    await updateOrderStatus(order.id, "confirmed");
  } else if (FAILED_STATUSES.has(payment.status)) {
    await updateOrderStatus(order.id, "canceled");
  }

  return getOrderById(order.id);
}

export async function createPaymentForOrder(input: {
  orderId: number;
  paymentMethod: "pix" | "credit_card";
  card?: MercadoPagoCardData;
}) {
  const order = await getOrderById(input.orderId);
  if (!order) {
    throw new MercadoPagoError("Pedido não encontrado.", 404);
  }

  const payment =
    input.paymentMethod === "pix"
      ? await createPixPayment({
          orderId: order.id,
          orderNumber: order.orderNumber,
          amountCents: order.totalCents,
          payerEmail: order.customerEmail,
          payerName: order.customerName,
        })
      : await createCardPayment({
          orderId: order.id,
          orderNumber: order.orderNumber,
          amountCents: order.totalCents,
          payerEmail: order.customerEmail,
          payerName: order.customerName,
          card: input.card as MercadoPagoCardData,
        });

  const updatedOrder = await applyPaymentResult(order, payment);
  return { payment, order: updatedOrder ?? order };
}

export async function createPreferenceForOrder(orderId: number) {
  const order = await getOrderById(orderId);
  if (!order) {
    throw new MercadoPagoError("Pedido não encontrado.", 404);
  }

  const preference = await createMercadoPagoPreference({
    orderId: order.id,
    orderNumber: order.orderNumber,
    publicToken: order.publicToken,
    items: order.items.map((item) => ({
      productId: item.productId,
      title: item.productName,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      imageUrl: item.imageUrl,
    })),
    shippingCents: order.shippingCents ?? 0,
    shippingLabel: order.shippingMethod || "Entrega",
    payerEmail: order.customerEmail,
    payerName: order.customerName,
  });

  await updateOrderPayment(order.id, {
    provider: "mercadopago",
    paymentId: null,
    status: "pending",
    preferenceId: preference.id,
  });

  return { preference, order: (await getOrderById(order.id)) ?? order };
}

export async function syncOrderPayment(order: OrderDetail) {
  if (isPaymentFinal(order.paymentStatus)) return order;

  try {
    const payment = order.paymentId
      ? await getMercadoPagoPayment(order.paymentId)
      : order.paymentPreferenceId
        ? await findMercadoPagoPaymentByReference(order.orderNumber)
        : null;

    if (!payment) return order;
    const updated = await applyPaymentResult(order, payment);
    return updated ?? order;
  } catch (error) {
    if (error instanceof MercadoPagoError && error.status === 404) {
      return order;
    }
    throw error;
  }
}
