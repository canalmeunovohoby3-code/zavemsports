import { onlyDigits } from "@/lib/format";
import { getShippingItemByVariant } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import type { ShippingQuote } from "@/lib/shipping";

export type ShippingItemInput = {
  variantId: number;
  quantity: number;
};

export class ShippingError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status = 400) {
    super(message);
    this.name = "ShippingError";
    this.code = code;
    this.status = status;
  }
}

type MelhorEnvioService = {
  id?: number | string;
  name?: string;
  price?: string | number;
  custom_price?: string | number;
  delivery_time?: number;
  custom_delivery_time?: number;
  error?: string;
  company?: { name?: string } | string;
};

function getBaseUrl() {
  return process.env.MELHOR_ENVIO_SANDBOX === "true"
    ? "https://sandbox.melhorenvio.com.br"
    : "https://melhorenvio.com.br";
}

function extractApiMessage(payload: unknown) {
  if (!payload || typeof payload !== "object") return "";
  const record = payload as Record<string, unknown>;
  if (typeof record.message === "string") return record.message;
  if (typeof record.error === "string") return record.error;
  if (record.errors && typeof record.errors === "object") {
    return Object.values(record.errors as Record<string, unknown>)
      .flat()
      .filter((value) => typeof value === "string")
      .join(" ");
  }
  return "";
}

export async function calculateShipping(input: {
  destinationCep: string;
  items: ShippingItemInput[];
}): Promise<ShippingQuote[]> {
  const destinationCep = onlyDigits(input.destinationCep);
  if (destinationCep.length !== 8) {
    throw new ShippingError(
      "Informe um CEP de destino válido com 8 dígitos.",
      "INVALID_CEP",
      400,
    );
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new ShippingError(
      "Adicione produtos à sacola para calcular o frete.",
      "EMPTY_CART",
      400,
    );
  }

  const token = process.env.MELHOR_ENVIO_TOKEN?.trim();
  if (!token) {
    throw new ShippingError(
      "A cotação de frete está indisponível: configure MELHOR_ENVIO_TOKEN no ambiente.",
      "TOKEN_MISSING",
      503,
    );
  }

  const settings = await getSettings();
  const originCep = onlyDigits(
    settings.originCep || process.env.MELHOR_ENVIO_ORIGIN_CEP || "",
  );

  if (originCep.length !== 8) {
    throw new ShippingError(
      "Configure o CEP de origem em Configurações ou MELHOR_ENVIO_ORIGIN_CEP para calcular o frete.",
      "ORIGIN_CEP_MISSING",
      503,
    );
  }

  const products = [];
  for (const item of input.items) {
    const row = await getShippingItemByVariant(item.variantId);
    if (!row || !row.productActive || !row.categoryActive) {
      throw new ShippingError(
        "Um dos produtos da sacola não está mais disponível.",
        "ITEM_UNAVAILABLE",
        400,
      );
    }
    if (item.quantity > row.variantStock) {
      throw new ShippingError(
        `O estoque de "${row.productName}" (${row.size}) foi alterado. Revise a sacola.`,
        "STOCK_CHANGED",
        400,
      );
    }

    products.push({
      id: String(row.productId),
      width: Math.max(1, Math.round(row.widthCm)),
      height: Math.max(1, Math.round(row.heightCm)),
      length: Math.max(1, Math.round(row.lengthCm)),
      weight: Math.max(0.01, Number(row.weightKg)),
      insurance_value: Number((row.priceCents / 100).toFixed(2)),
      quantity: item.quantity,
    });
  }

  let response: Response;
  try {
    response = await fetch(`${getBaseUrl()}/api/v2/me/shipment/calculate`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "ZEVEN SPORTS (admin@zevensports.com.br)",
      },
      body: JSON.stringify({
        from: { postal_code: originCep },
        to: { postal_code: destinationCep },
        products,
        options: {
          receipt: false,
          own_hand: false,
          collect: false,
        },
      }),
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
  } catch {
    throw new ShippingError(
      "Não foi possível consultar o Melhor Envio agora. Tente novamente em instantes.",
      "NETWORK_ERROR",
      502,
    );
  }

  const rawBody = await response.text();
  let payload: unknown = null;
  try {
    payload = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const detail = extractApiMessage(payload);
    throw new ShippingError(
      detail
        ? `Melhor Envio recusou a cotação: ${detail}`
        : "Melhor Envio recusou a cotação. Verifique token, sandbox e CEP de origem.",
      "MELHOR_ENVIO_ERROR",
      502,
    );
  }

  if (!Array.isArray(payload)) {
    throw new ShippingError(
      extractApiMessage(payload) ||
        "Resposta inválida do Melhor Envio para a cotação.",
      "INVALID_RESPONSE",
      502,
    );
  }

  const quotes: ShippingQuote[] = [];
  for (const service of payload as MelhorEnvioService[]) {
    if (service.error) continue;
    const price = Number(service.custom_price ?? service.price);
    if (!Number.isFinite(price) || price <= 0) continue;

    const company =
      typeof service.company === "string"
        ? service.company
        : service.company?.name ?? "Transportadora";
    const serviceName = service.name ?? "Serviço";
    const allowedCorreiosService =
      company.toLowerCase().includes("correios") &&
      ["PAC", "SEDEX"].includes(serviceName.trim().toUpperCase());

    if (!allowedCorreiosService) continue;

    const deliveryDays = Number(
      service.custom_delivery_time ?? service.delivery_time ?? 0,
    );
    const id = String(service.id ?? serviceName);

    quotes.push({
      id,
      serviceId: id,
      label: `${company} · ${serviceName}`,
      company,
      priceCents: Math.round(price * 100),
      deliveryDays: Number.isFinite(deliveryDays) ? deliveryDays : 0,
      estimatedDaysMin: Number.isFinite(deliveryDays) ? deliveryDays : 0,
      estimatedDaysMax: Number.isFinite(deliveryDays) ? deliveryDays : 0,
    });
  }

  if (quotes.length === 0) {
    throw new ShippingError(
      "Nenhuma transportadora atende este CEP com os itens da sacola. Confira o endereço ou fale com a loja.",
      "NO_SERVICES",
      422,
    );
  }

  return quotes.sort((a, b) => a.priceCents - b.priceCents);
}
