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

function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? siteConfig.url).replace(
    /\/$/,
    "",
  );
}

function getNotificationUrl() {
  const url = getSiteUrl();
  return /^https:\/\//.test(url)
    ? `${url}/api/webhooks/mercadopago`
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

export type MercadoPagoPreference = {
  id: string;
  initPoint: string;
};

export async function createMercadoPagoPreference(input: {
  orderId: number;
  orderNumber: string;
  publicToken: string;
  items: Array<{
    productId: number | null;
    title: string;
    quantity: number;
    unitPriceCents: number;
    imageUrl?: string | null;
  }>;
  shippingCents: number;
  shippingLabel: string;
  payerEmail: string;
  payerName: string;
}): Promise<MercadoPagoPreference> {
  const accessToken = getAccessToken();
  const siteUrl = getSiteUrl();
  const isHttps = /^https:\/\//.test(siteUrl);
  const orderUrl = `${siteUrl}/pedido/${input.publicToken}`;

  const items = input.items.map((item, index) => {
    const pictureUrl = item.imageUrl
      ? /^https?:\/\//.test(item.imageUrl)
        ? item.imageUrl
        : `${siteUrl}${item.imageUrl}`
      : undefined;

    return {
      id: String(item.productId ?? `item-${index + 1}`),
      title: item.title,
      quantity: item.quantity,
      unit_price: Number((item.unitPriceCents / 100).toFixed(2)),
      currency_id: "BRL",
      ...(pictureUrl ? { picture_url: pictureUrl } : {}),
    };
  });

  const shippingCents = Math.max(0, Math.round(input.shippingCents));
  if (shippingCents > 0) {
    items.push({
      id: "shipping",
      title: `Frete — ${input.shippingLabel}`,
      quantity: 1,
      unit_price: Number((shippingCents / 100).toFixed(2)),
      currency_id: "BRL",
    });
  }

  if (items.length === 0) {
    throw new MercadoPagoError("Pedido sem itens para pagamento.", 400);
  }

  const body: Record<string, unknown> = {
    items,
    payer: {
      email: input.payerEmail,
      name: input.payerName,
    },
    external_reference: input.orderNumber,
    notification_url: getNotificationUrl(),
    statement_descriptor: "ZEVEN SPORTS",
    back_urls: {
      success: `${orderUrl}?status=approved`,
      pending: `${orderUrl}?status=pending`,
      failure: `${siteUrl}/checkout?status=failure`,
    },
    metadata: {
      order_id: String(input.orderId),
      order_number: input.orderNumber,
      shipping_cents: shippingCents,
    },
  };

  if (isHttps) {
    body.auto_return = "approved";
  }

  const response = await fetch(
    "https://api.mercadopago.com/checkout/preferences",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": `${input.orderNumber}-preference`,
        "User-Agent": "ZEVEN-SPORTS/1.0",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    },
  );

  const text = await response.text();
  let payload: Record<string, unknown> = {};
  try {
    payload = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    payload = {};
  }

  if (!response.ok) {
    throw new MercadoPagoError(
      extractError(payload) ||
        "O Mercado Pago recusou a criação da preferência de pagamento.",
      response.status >= 500 ? 502 : 400,
    );
  }

  const id = String(payload.id ?? "");
  const initPoint =
    (isMercadoPagoSandbox()
      ? payload.sandbox_init_point ?? payload.init_point
      : payload.init_point ?? payload.sandbox_init_point) ?? "";

  if (!id || !initPoint) {
    throw new MercadoPagoError(
      "O Mercado Pago não retornou o link de pagamento.",
      502,
    );
  }

  return { id, initPoint: String(initPoint) };
}

export async function findMercadoPagoPaymentByReference(
  externalReference: string,
) {
  const accessToken = getAccessToken();
  const response = await fetch(
    `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(
      externalReference,
    )}&sort=date_created&criteria=desc&limit=5`,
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
  let payload: Record<string, unknown> = {};
  try {
    payload = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    payload = {};
  }

  if (!response.ok) {
    throw new MercadoPagoError(
      extractError(payload) || "Não foi possível consultar os pagamentos.",
      response.status === 404 ? 404 : 502,
    );
  }

  const results = Array.isArray(payload.results)
    ? (payload.results as Array<Record<string, unknown>>)
    : [];
  if (results.length === 0) return null;
  const selected =
    results.find((result) => result.status === "approved") ?? results[0];
  return mapPayment(selected);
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
