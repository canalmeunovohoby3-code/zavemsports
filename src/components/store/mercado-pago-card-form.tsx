"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CreditCard, Loader2, TriangleAlert } from "lucide-react";

export type CardBrickData = {
  token: string;
  paymentMethodId: string;
  issuerId?: string;
  installments: number;
  identificationType?: string;
  identificationNumber?: string;
};

type CardPaymentBrick = {
  unmount?: () => void;
};

type MercadoPagoInstance = {
  bricks: () => {
    create: (
      brick: string,
      containerId: string,
      settings: Record<string, unknown>,
    ) => Promise<CardPaymentBrick>;
  };
};

declare global {
  interface Window {
    MercadoPago?: new (
      publicKey: string,
      options?: Record<string, unknown>,
    ) => MercadoPagoInstance;
  }
}

type MercadoPagoCardFormProps = {
  publicKey: string;
  amountCents: number;
  payerEmail: string;
  payerName: string;
  onToken: (data: CardBrickData) => void;
  disabled?: boolean;
};

function loadSdk() {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.MercadoPago) return Promise.resolve();

  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-mercadopago-sdk="true"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("SDK")), {
        once: true,
      });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://sdk.mercadopago.com/js/v2";
    script.async = true;
    script.dataset.mercadopagoSdk = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("SDK"));
    document.head.appendChild(script);
  });
}

export function MercadoPagoCardForm({
  publicKey,
  amountCents,
  payerEmail,
  payerName,
  onToken,
  disabled = false,
}: MercadoPagoCardFormProps) {
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const containerId = `cardPaymentBrick_${rawId}`;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const controllerRef = useRef<CardPaymentBrick | null>(null);

  useEffect(() => {
    if (!publicKey || amountCents <= 0 || disabled) return;

    let cancelled = false;

    loadSdk()
      .then(async () => {
        if (cancelled || !window.MercadoPago) return;
        const mp = new window.MercadoPago(publicKey, { locale: "pt-BR" });
        const bricks = mp.bricks();
        const controller = await bricks.create("cardPayment", containerId, {
          initialization: {
            amount: Number((amountCents / 100).toFixed(2)),
            payer: {
              email: payerEmail,
              firstName: payerName.split(" ")[0] ?? payerName,
            },
          },
          customization: {
            visual: { style: { theme: "default" } },
            paymentMethods: { maxInstallments: 12 },
          },
          callbacks: {
            onReady: () => {
              if (!cancelled) setLoading(false);
            },
            onSubmit: (formData: Record<string, unknown>) => {
              const payer =
                formData.payer && typeof formData.payer === "object"
                  ? (formData.payer as Record<string, unknown>)
                  : {};
              const identification =
                payer.identification &&
                typeof payer.identification === "object"
                  ? (payer.identification as Record<string, unknown>)
                  : {};
              onToken({
                token: String(formData.token ?? ""),
                paymentMethodId: String(formData.payment_method_id ?? ""),
                issuerId: formData.issuer_id
                  ? String(formData.issuer_id)
                  : undefined,
                installments: Number(formData.installments ?? 1),
                identificationType: identification.type
                  ? String(identification.type)
                  : undefined,
                identificationNumber: identification.number
                  ? String(identification.number)
                  : undefined,
              });
            },
            onError: () => {
              if (!cancelled) {
                setError(
                  "Não foi possível carregar o formulário de cartão do Mercado Pago.",
                );
                setLoading(false);
              }
            },
          },
        });
        if (cancelled) {
          controller.unmount?.();
        } else {
          controllerRef.current = controller;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            "Não foi possível carregar o SDK do Mercado Pago. Verifique a conexão e a chave pública.",
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      controllerRef.current?.unmount?.();
      controllerRef.current = null;
    };
  }, [publicKey, amountCents, payerEmail, payerName, containerId, disabled, onToken]);

  if (!publicKey) {
    return (
      <div className="flex items-start gap-3 border border-warning/30 bg-warning/5 px-4 py-3.5">
        <TriangleAlert size={15} className="mt-0.5 shrink-0 text-warning" />
        <p className="text-[11px] leading-relaxed text-[#6b5200]">
          O pagamento com cartão está indisponível. Configure
          NEXT_PUBLIC_MERCADO_PAGO_PUBLIC_KEY no ambiente.
        </p>
      </div>
    );
  }

  if (disabled || amountCents <= 0 || !payerEmail) {
    return (
      <div className="flex items-start gap-3 border border-line bg-[#f7f7f5] px-4 py-3.5">
        <CreditCard size={15} className="mt-0.5 shrink-0" />
        <p className="text-[11px] leading-relaxed text-muted">
          Preencha nome, e-mail, frete e selecione uma opção para liberar o
          pagamento com cartão.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div id={containerId} />
      {loading ? (
        <p className="flex items-center gap-2 text-[11px] text-muted">
          <Loader2 size={13} className="animate-spin" />
          Carregando pagamento seguro…
        </p>
      ) : null}
      {error ? (
        <p className="mt-2 text-[11px] leading-relaxed text-[#a53227]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
