"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Check,
  Clipboard,
  ExternalLink,
  Loader2,
  QrCode,
  TriangleAlert,
} from "lucide-react";
import { cn } from "@/lib/cn";

const pendingStatuses = new Set(["pending", "in_process", "authorized", ""]);
const finalStatuses = new Set([
  "approved",
  "rejected",
  "cancelled",
  "refunded",
  "charged_back",
]);

const statusLabels: Record<string, string> = {
  pending: "Aguardando pagamento",
  in_process: "Pagamento em análise",
  authorized: "Pagamento autorizado",
  approved: "Pagamento aprovado",
  rejected: "Pagamento recusado",
  cancelled: "Pagamento cancelado",
  refunded: "Pagamento estornado",
  charged_back: "Pagamento contestado",
};

const statusDetailLabels: Record<string, string> = {
  accredited: "Pagamento confirmado pela operadora.",
  pending_waiting_payment: "Aguardando o pagamento ser concluído.",
  pending_waiting_transfer: "Aguardando a transferência bancária.",
  pending_review_manual: "Pagamento em análise manual.",
  cc_rejected_insufficient_amount: "Cartão sem limite suficiente.",
  cc_rejected_bad_filled_card_number: "Número do cartão inválido.",
  cc_rejected_bad_filled_date: "Validade do cartão inválida.",
  cc_rejected_bad_filled_security_code: "Código de segurança inválido.",
  cc_rejected_bad_filled_other: "Dados do cartão inválidos.",
  cc_rejected_other_reason: "Pagamento recusado pela operadora.",
};

type PaymentPanelProps = {
  token: string;
  paymentMethod: string;
  initialPaymentStatus: string;
  initialPaymentStatusDetail: string;
  initialOrderStatus: string;
  pixQrCode: string;
  pixQrCodeBase64: string;
  pixTicketUrl: string;
};

export function PaymentPanel({
  token,
  paymentMethod,
  initialPaymentStatus,
  initialPaymentStatusDetail,
  initialOrderStatus,
  pixQrCode,
  pixQrCodeBase64,
  pixTicketUrl,
}: PaymentPanelProps) {
  const router = useRouter();
  const [paymentStatus, setPaymentStatus] = useState(
    initialPaymentStatus || "pending",
  );
  const [statusDetail, setStatusDetail] = useState(
    initialPaymentStatusDetail,
  );
  const [orderStatus, setOrderStatus] = useState(initialOrderStatus);
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (finalStatuses.has(paymentStatus)) return;

    let cancelled = false;
    const check = async () => {
      setChecking(true);
      try {
        const response = await fetch(
          `/api/orders/${encodeURIComponent(token)}/payment`,
          { cache: "no-store" },
        );
        if (!response.ok) return;
        const data = (await response.json()) as {
          paymentStatus?: string;
          paymentStatusDetail?: string;
          orderStatus?: string;
        };
        if (cancelled) return;
        const nextStatus = data.paymentStatus ?? paymentStatus;
        const nextOrder = data.orderStatus ?? orderStatus;
        setStatusDetail(data.paymentStatusDetail ?? statusDetail);
        if (nextStatus !== paymentStatus || nextOrder !== orderStatus) {
          setPaymentStatus(nextStatus);
          setOrderStatus(nextOrder);
          router.refresh();
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    };

    const timeout = window.setTimeout(check, 1500);
    const interval = window.setInterval(check, 5000);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [
    orderStatus,
    paymentStatus,
    router,
    statusDetail,
    token,
  ]);

  const approved = paymentStatus === "approved";
  const failed = ["rejected", "cancelled", "refunded", "charged_back"].includes(
    paymentStatus,
  );
  const label = statusLabels[paymentStatus] ?? "Aguardando pagamento";
  const qrSrc = pixQrCodeBase64
    ? pixQrCodeBase64.startsWith("data:")
      ? pixQrCodeBase64
      : `data:image/png;base64,${pixQrCodeBase64}`
    : "";

  const copyPix = async () => {
    if (!pixQrCode) return;
    try {
      await navigator.clipboard.writeText(pixQrCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      className={cn(
        "mt-6 border p-5",
        approved
          ? "border-success/30 bg-success/5"
          : failed
            ? "border-danger/30 bg-danger/5"
            : "border-line bg-white",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          {approved ? (
            <Check size={17} className="text-success" />
          ) : failed ? (
            <TriangleAlert size={17} className="text-danger" />
          ) : (
            <QrCode size={17} className="text-warning" />
          )}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
              Pagamento
            </p>
            <p
              className={cn(
                "mt-1 text-sm font-semibold",
                approved
                  ? "text-success"
                  : failed
                    ? "text-danger"
                    : "text-ink",
              )}
            >
              {label}
            </p>
            {statusDetail &&
            !(paymentStatus === "approved" && statusDetail === "accredited") ? (
              <p className="mt-1 text-[10px] text-muted">
                {statusDetailLabels[statusDetail] ?? statusDetail}
              </p>
            ) : null}
          </div>
        </div>
        {checking && pendingStatuses.has(paymentStatus) ? (
          <span className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.1em] text-muted">
            <Loader2 size={11} className="animate-spin" />
            Atualizando
          </span>
        ) : null}
      </div>

      {paymentMethod === "pix" && !approved && !failed ? (
        <div className="mt-5 grid gap-5 sm:grid-cols-[150px_1fr]">
          {qrSrc ? (
            <Image
              src={qrSrc}
              alt="QR Code Pix do pedido"
              width={150}
              height={150}
              unoptimized
              className="h-[150px] w-[150px] border border-line bg-white object-contain p-2"
            />
          ) : null}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              Pix Copia e Cola
            </p>
            <p className="mt-2 break-all border border-line bg-[#f7f7f5] p-3 text-[10px] leading-relaxed text-[#555]">
              {pixQrCode || "O código Pix ainda está sendo gerado."}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copyPix}
                disabled={!pixQrCode}
                className="btn btn-lime btn-sm"
              >
                {copied ? <Check size={14} /> : <Clipboard size={14} />}
                {copied ? "Copiado" : "Copiar código Pix"}
              </button>
              {pixTicketUrl ? (
                <a
                  href={pixTicketUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  Abrir no Mercado Pago
                  <ExternalLink size={13} />
                </a>
              ) : null}
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-muted">
              Escaneie o QR Code ou copie o código no aplicativo do seu banco.
              O status é atualizado automaticamente.
            </p>
          </div>
        </div>
      ) : null}

      {paymentMethod !== "pix" && pendingStatuses.has(paymentStatus) ? (
        <p className="mt-4 text-[11px] leading-relaxed text-muted">
          O pagamento foi encaminhado ao Mercado Pago. Aguardando a confirmação
          da instituição financeira; esta página atualiza automaticamente.
        </p>
      ) : null}

      {approved ? (
        <p className="mt-3 text-[11px] leading-relaxed text-success">
          Pagamento confirmado. O pedido foi atualizado para pagamento
          confirmado.
        </p>
      ) : null}
    </section>
  );
}
