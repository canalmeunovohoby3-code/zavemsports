import { createHmac, timingSafeEqual } from "node:crypto";
import { siteConfig } from "@/config/site";

export type MercadoPagoPayment = {
  id: string;
  status: string;
  statusDetail: string;
  externalReference: string | null;
  pixQrCode: string;
  pixQrCodeBase64: string;
  pixTicketUrl: string;
};

export type MercadoPagoCardData = {
  token: string;
  paymentMethodId: string;
  issuerId?: string;
  installments: number;
  identificationType?: string;
  identificationNumber?: string;
};

export class MercadoPagoError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "MercadoPagoError";
    this.status = status;
  }
}

export function isMercadoPagoConfigured() {
  return Boolean(process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim());
}

export function isMercadoPagoSandbox() {
  return process.env.MERCADO_PAGO_SANDBOX === "true";
}

function getAccessToken() {
  const token = process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim();
  if (!token) {
    throw new MercadoPagoError(
      "O pagamento está indisponível: configure MERCADO_PAGO_ACCESS_TOKEN no ambiente.",
      503,
    );
  }
  return token;
}

function getNotificationUrl() {
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? siteConfig.url;
  return /^https:\/\//.test(url)
    ? `${url.replace(/\/$/, "")}/api/webhooks/mercadopago`
    : undefined;
}

function extractError(payload: unknown) {
  if (!payload || typeof payload !== "object") return "";
  const record = payload as Record<string, unknown>;
  if (typeof record.message === "string") return record.message;
  if (Array.isArray(record.cause)) {
    return record.cause
      .map((cause) => {
        if (cause && typeof cause === "object") {
          const item = cause as Record<string, unknown>;
          return typeof item.description === "string"
            ? item.description
            : typeof item.message === "string"
              ? item.message
              : "";
        }
        return "";
      })
      .filter(Boolean)
      .join(" ");
  }
  return "";
}

function mapPayment(payload: unknown): MercadoPagoPayment {
  const record = (payload ?? {}) as Record<string, unknown>;
  const transaction = (
    (record.point_of_interaction as Record<string, unknown> | undefined)
      ?.transaction_data ?? {}
  ) as Record<string, unknown>;

  return {
    id: String(record.id ?? ""),
    status: String(record.status ?? "pending"),
    statusDetail: String(record.status_detail ?? ""),
    externalReference: record.external_reference
      ? String(record.external_reference)
      : null,
    pixQrCode: String(transaction.qr_code ?? ""),
    pixQrCodeBase64: String(transaction.qr_code_base64 ?? ""),
    pixTicketUrl: String(transaction.ticket_url ?? ""),
  };
}

async function requestPayment(
  body: Record<string, unknown>,
  idempotencyKey: string,
) {
  const accessToken = getAccessToken();
  const response = await fetch("https://api.mercadopago.com/v1/payments", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": idempotencyKey,
      "User-Agent": "ZEVEN-SPORTS/1.0",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });

  const text = await response.text();
  let payload: unknown = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new MercadoPagoError(
      extractError(payload) ||
        "O Mercado Pago recusou a criação do pagamento.",
      response.status >= 500 ? 502 : 400,
    );
  }

  return mapPayment(payload);
}

export async function createPixPayment(input: {
  orderId: number;
  orderNumber: string;
  amountCents: number;
  payerEmail: string;
  payerName: string;
}) {
  return requestPayment(
    {
      transaction_amount: Number((input.amountCents / 100).toFixed(2)),
      description: `Pedido ${input.orderNumber} · ZEVEN SPORTS`,
      external_reference: input.orderNumber,
      notification_url: getNotificationUrl(),
      statement_descriptor: "ZEVEN SPORTS",
      payment_method_id: "pix",
      payer: {
        email: input.payerEmail,
        first_name: input.payerName,
      },
      metadata: {
        order_id: String(input.orderId),
        order_number: input.orderNumber,
      },
    },
    `${input.orderNumber}-pix`,
  );
}

export async function createCardPayment(input: {
  orderId: number;
  orderNumber: string;
  amountCents: number;
  payerEmail: string;
  payerName: string;
  card: MercadoPagoCardData;
}) {
  const identification =
    input.card.identificationType && input.card.identificationNumber
      ? {
          type: input.card.identificationType,
          number: input.card.identificationNumber,
        }
      : undefined;

  return requestPayment(
    {
      transaction_amount: Number((input.amountCents / 100).toFixed(2)),
      description: `Pedido ${input.orderNumber} · ZEVEN SPORTS`,
      external_reference: input.orderNumber,
      notification_url: getNotificationUrl(),
      statement_descriptor: "ZEVEN SPORTS",
      token: input.card.token,
      payment_method_id: input.card.paymentMethodId,
      issuer_id: input.card.issuerId,
      installments: input.card.installments,
      payer: {
        email: input.payerEmail,
        first_name: input.payerName,
        ...(identification ? { identification } : {}),
      },
      metadata: {
        order_id: String(input.orderId),
        order_number: input.orderNumber,
      },
    },
    `${input.orderNumber}-card`,
  );
}

export async function getMercadoPagoPayment(paymentId: string) {
  const accessToken = getAccessToken();
  const response = await fetch(
    `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "User-Agent": "ZEVEN-SPORTS/1.0",
      },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    },
  );
  const text = await response.text();
  let payload: unknown = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }
  if (!response.ok) {
    throw new MercadoPagoError(
      extractError(payload) || "Não foi possível consultar o pagamento.",
      response.status === 404 ? 404 : 502,
    );
  }
  return mapPayment(payload);
}

export function verifyMercadoPagoSignature(input: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string;
}) {
  const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.error(
        "MERCADO_PAGO_WEBHOOK_SECRET ausente em produção; webhook rejeitado.",
      );
      return false;
    }
    return true;
  }
  if (!input.xSignature) return false;

  const parts = Object.fromEntries(
    input.xSignature.split(",").map((part) => {
      const [key, ...rest] = part.trim().split("=");
      return [key, rest.join("=")];
    }),
  );
  const ts = parts.ts;
  const signature = parts.v1;
  if (!ts || !signature) return false;

  const manifest = `id:${input.dataId};request-id:${
    input.xRequestId ?? ""
  };ts:${ts};`;
  const expected = createHmac("sha256", secret)
    .update(manifest)
    .digest("hex");

  const expectedBuffer = Buffer.from(expected, "utf8");
  const receivedBuffer = Buffer.from(signature, "utf8");
  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}
