export type ShippingQuote = {
  id: string;
  serviceId: string;
  label: string;
  company: string;
  priceCents: number;
  deliveryDays: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
};

export type ShippingResult = {
  available: boolean;
  quotes: ShippingQuote[];
  notice: string;
};

export const SHIPPING_PENDING_LABEL = "Informe o CEP";
export const SHIPPING_NOTICE =
  "Informe o CEP de entrega para calcular as opções de envio.";

export function formatDeliveryDays(quote: ShippingQuote) {
  return quote.deliveryDays === 1
    ? "1 dia útil"
    : `${quote.deliveryDays} dias úteis`;
}
