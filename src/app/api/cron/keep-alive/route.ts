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
    const row = await getDb()
      .prepare("SELECT 1 AS ok")
      .get<{ ok: number }>();

    if (row?.ok !== 1) {
      return NextResponse.json(
        { ok: false, error: "Unexpected database response" },
        { status: 500 },
      );
    }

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
