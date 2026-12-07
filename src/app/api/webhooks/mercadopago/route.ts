import { NextResponse } from "next/server";
import {
  getMercadoPagoPayment,
  MercadoPagoError,
  verifyMercadoPagoSignature,
} from "@/lib/mercadopago";
import { applyPaymentResult } from "@/lib/payment-orders";
import {
  getOrderByNumber,
  getOrderByPaymentId,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const url = new URL(request.url);
  let body: Record<string, unknown> = {};

  try {
    const parsed = (await request.json()) as unknown;
    if (parsed && typeof parsed === "object") {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    body = {};
  }

  const data =
    body.data && typeof body.data === "object"
      ? (body.data as Record<string, unknown>)
      : {};
  const dataId = String(data.id ?? url.searchParams.get("data.id") ?? "");
  const type = String(body.type ?? url.searchParams.get("type") ?? "");
  const action = String(body.action ?? "");

  if (!dataId || (type && type !== "payment") || (action && !action.startsWith("payment"))) {
    return NextResponse.json({ ignored: true });
  }

  const signatureValid = verifyMercadoPagoSignature({
    xSignature: request.headers.get("x-signature"),
    xRequestId: request.headers.get("x-request-id"),
    dataId,
  });

  if (!signatureValid) {
    return NextResponse.json(
      { error: "Assinatura do webhook inválida." },
      { status: 401 },
    );
  }

  try {
    const payment = await getMercadoPagoPayment(dataId);
    const order =
      (await getOrderByPaymentId(payment.id)) ??
      (payment.externalReference
        ? await getOrderByNumber(payment.externalReference)
        : null);

    if (!order) {
      return NextResponse.json({ ignored: true, reason: "order_not_found" });
    }

    await applyPaymentResult(order, payment);
    return NextResponse.json({
      received: true,
      status: payment.status,
      orderId: order.id,
    });
  } catch (error) {
    if (error instanceof MercadoPagoError && error.status === 404) {
      return NextResponse.json({ ignored: true, reason: "payment_not_found" });
    }
    console.error("Erro no webhook Mercado Pago", error);
    return NextResponse.json(
      { error: "Falha ao processar webhook." },
      { status: 502 },
    );
  }
}
