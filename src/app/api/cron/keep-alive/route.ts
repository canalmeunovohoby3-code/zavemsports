import { NextResponse } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { getDb } from "@/lib/db";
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
      timestamp: new Date().toISOString(),
    });
  }

  try {
    await getDb()
      .prepare("SELECT key FROM settings LIMIT 1")
      .get<{ key: string }>();

    return NextResponse.json({
      ok: true,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Keep-alive Supabase falhou", error);
    return NextResponse.json(
      { ok: false, error: "Database unavailable" },
      { status: 500 },
    );
  }
}
