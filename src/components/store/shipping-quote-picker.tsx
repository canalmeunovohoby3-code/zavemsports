"use client";

import { useState } from "react";
import { Loader2, Truck } from "lucide-react";
import { onlyDigits, formatPrice } from "@/lib/format";
import {
  formatDeliveryDays,
  type ShippingQuote,
} from "@/lib/shipping";
import { cn } from "@/lib/cn";

type ShippingQuotePickerProps = {
  items: Array<{ variantId: number; quantity: number }>;
  destinationCep: string;
  onDestinationCepChange?: (value: string) => void;
  hideCepInput?: boolean;
  selectedServiceId: string;
  onSelect: (quote: ShippingQuote | null) => void;
  disabled?: boolean;
};

export function ShippingQuotePicker({
  items,
  destinationCep,
  onDestinationCepChange,
  hideCepInput = false,
  selectedServiceId,
  onSelect,
  disabled = false,
}: ShippingQuotePickerProps) {
  const [quotes, setQuotes] = useState<ShippingQuote[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const calculate = async () => {
    const digits = onlyDigits(destinationCep);
    if (digits.length !== 8) {
      setError("Informe um CEP válido com 8 dígitos.");
      return;
    }

    setLoading(true);
    setError("");
    setQuotes([]);
    onSelect(null);

    try {
      const response = await fetch("/api/shipping/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationCep: digits,
          items: items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        quotes?: ShippingQuote[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Não foi possível calcular o frete.");
      }
      setQuotes(data.quotes ?? []);
      if (!data.quotes?.length) {
        setError("Nenhuma opção de frete disponível para este CEP.");
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível calcular o frete.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {!hideCepInput ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={destinationCep}
            onChange={(event) => {
              const digits = onlyDigits(event.target.value).slice(0, 8);
              setQuotes([]);
              setError("");
              onSelect(null);
              onDestinationCepChange?.(digits);
            }}
            inputMode="numeric"
            maxLength={8}
            className="input"
            placeholder="CEP de entrega"
            aria-label="CEP para calcular o frete"
          />
          <button
            type="button"
            onClick={calculate}
            disabled={disabled || loading || items.length === 0}
            className="btn btn-outline shrink-0"
          >
            {loading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Truck size={14} />
            )}
            {loading ? "Calculando…" : "Calcular frete"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={calculate}
          disabled={disabled || loading || items.length === 0}
          className="btn btn-outline w-full"
        >
          {loading ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Truck size={14} />
          )}
          {loading ? "Calculando frete…" : "Calcular frete para este CEP"}
        </button>
      )}

      {error ? (
        <p className="mt-3 text-[11px] leading-relaxed text-[#a53227]">
          {error}
        </p>
      ) : null}

      {quotes.length > 0 ? (
        <div className="mt-3 space-y-2">
          {quotes.map((quote) => {
            const checked = quote.id === selectedServiceId;
            return (
              <label
                key={quote.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 border p-3 transition",
                  checked
                    ? "border-ink bg-[#f7f7f5]"
                    : "border-line bg-white hover:border-[#aaa]",
                )}
              >
                <input
                  type="radio"
                  name="shippingQuote"
                  value={quote.id}
                  checked={checked}
                  onChange={() => onSelect(quote)}
                  className="mt-0.5 h-4 w-4 accent-lime"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      {quote.label}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-ink">
                      {formatPrice(quote.priceCents)}
                    </span>
                  </span>
                  <span className="mt-1 block text-[10px] text-muted">
                    {formatDeliveryDays(quote)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
