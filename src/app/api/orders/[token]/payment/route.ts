import { NextResponse } from "next/server";
import { syncOrderPayment } from "@/lib/payment-orders";
import { getOrderByToken } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!/^[a-f0-9]{48}$/.test(token)) {
    return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  }

  const order = await getOrderByToken(token);
  if (!order) {
    return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  }

  try {
    const synced = await syncOrderPayment(order);
    return NextResponse.json({
      orderStatus: synced.status,
      paymentStatus: synced.paymentStatus,
      paymentStatusDetail: synced.paymentStatusDetail,
      paymentId: synced.paymentId,
    });
  } catch (error) {
    console.error("Erro ao sincronizar pagamento", error);
    return NextResponse.json({
      orderStatus: order.status,
      paymentStatus: order.paymentStatus,
      paymentStatusDetail: order.paymentStatusDetail,
      paymentId: order.paymentId,
    });
  }
}
