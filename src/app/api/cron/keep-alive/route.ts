import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isStoreDemoMode } from "@/lib/store-mode";

export const dynamic = "force-dynamic";

function isValidSecret(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return true;

  const authorization = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`, "utf8");
  const received = Buffer.from(authorization, "utf8");

  return (
    expected.length === received.length &&
    timingSafeEqual(expected, received)
  );
}

export async function GET(request: Request) {
  if (!isValidSecret(request)) {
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
