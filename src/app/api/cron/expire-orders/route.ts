import { NextResponse } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { expirePendingOrders } from "@/lib/orders";
import { isStoreDemoMode } from "@/lib/store-mode";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  if (isStoreDemoMode()) {
    return NextResponse.json({
      ok: true,
      demo: true,
      expired: 0,
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const expired = await expirePendingOrders(24);
    return NextResponse.json({
      ok: true,
      expired,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Expiração de pedidos pendentes falhou", error);
    return NextResponse.json(
      { ok: false, error: "Order expiration failed" },
      { status: 500 },
    );
  }
}
