import type { PaymentMethod } from "@/config/site";

export type PaymentProviderId = "none" | "mercadopago" | "stripe";

export type PaymentIntentInput = {
  orderNumber: string;
  amountCents: number;
  method: PaymentMethod;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
};

export type PaymentIntentResult =
  | {
      status: "pending";
      providerReference: string;
      redirectUrl?: string;
    }
  | {
      status: "not_configured";
    };

export type PaymentAdapter = {
  id: Exclude<PaymentProviderId, "none">;
  label: string;
  createPayment: (input: PaymentIntentInput) => Promise<PaymentIntentResult>;
};

export function getPaymentAdapter(): PaymentAdapter | null {
  return null;
}

export type PaymentProviderStatus = {
  id: PaymentProviderId;
  configured: boolean;
  label: string;
};

export const mercadoPagoPaymentStatusLabels: Record<string, string> = {
  pending: "Aguardando pagamento",
  in_process: "Pagamento em análise",
  authorized: "Pagamento autorizado",
  approved: "Pagamento aprovado",
  rejected: "Pagamento recusado",
  cancelled: "Pagamento cancelado",
  refunded: "Pagamento estornado",
  charged_back: "Pagamento contestado",
};

export const PAYMENT_PENDING_NOTICE =
  "Você será redirecionado ao Mercado Pago para pagar com Pix ou cartão. O pedido fica aguardando a confirmação do pagamento e o estoque é reservado durante o processo.";

export function getPaymentProviderStatus(): PaymentProviderStatus {
  if (process.env.MERCADO_PAGO_ACCESS_TOKEN) {
    return {
      id: "mercadopago",
      configured: true,
      label: "Mercado Pago",
    };
  }

  const provider = (process.env.PAYMENT_PROVIDER ?? "none") as PaymentProviderId;

  if (provider === "mercadopago") {
    return {
      id: provider,
      configured: false,
      label: "Mercado Pago",
    };
  }

  if (provider === "stripe") {
    return {
      id: provider,
      configured: Boolean(process.env.STRIPE_SECRET_KEY),
      label: "Stripe",
    };
  }

  return {
    id: "mercadopago",
    configured: false,
    label: "Mercado Pago",
  };
}
