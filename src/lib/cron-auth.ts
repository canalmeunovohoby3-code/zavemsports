import { timingSafeEqual } from "node:crypto";

export function isCronAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.error(
        "CRON_SECRET ausente em produção; rota de cron rejeitada.",
      );
      return false;
    }
    return true;
  }

  const authorization = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`, "utf8");
  const received = Buffer.from(authorization, "utf8");

  return (
    expected.length === received.length &&
    timingSafeEqual(expected, received)
  );
}
