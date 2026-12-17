"use client";

import { useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { deleteOrderAction } from "@/app/admin/(painel)/pedidos/actions";

export function DeleteOrderButton({
  orderId,
  canDelete,
  compact = false,
}: {
  orderId: number;
  canDelete: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);

  if (!canDelete) {
    if (compact) {
      return (
        <button
          type="button"
          disabled
          className="btn btn-outline btn-sm border-danger/20 text-danger opacity-50"
          title="Cancele o pedido antes de excluir."
          aria-label="Cancele o pedido antes de excluir."
        >
          <Trash2 size={13} />
          Excluir pedido
        </button>
      );
    }

    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled
          className="btn btn-outline btn-sm border-danger/20 text-danger opacity-50"
          title="Cancele o pedido antes de excluir."
        >
          <Trash2 size={13} />
          Excluir pedido
        </button>
        <span className="max-w-[150px] text-[9px] leading-snug text-muted">
          Cancele o pedido antes de excluir.
        </span>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-outline btn-sm border-danger/30 text-danger hover:border-danger hover:text-danger"
      >
        <Trash2 size={13} />
        Excluir pedido
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-order-title"
            className="w-full max-w-[440px] border border-line bg-white p-6 text-ink shadow-[0_24px_80px_rgba(0,0,0,0.22)]"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-danger/25 bg-danger/5 text-danger">
                <AlertTriangle size={18} />
              </div>
              <div>
                <h2
                  id="delete-order-title"
                  className="font-display text-xl font-semibold tracking-[-0.02em]"
                >
                  Excluir pedido
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Esta ação é permanente e não pode ser desfeita. O pedido e
                  todos os seus itens serão removidos do banco da loja.
                </p>
                {orderId ? (
                  <p className="mt-2 text-[11px] text-muted">
                    Pedido #{orderId}. Nenhuma ação será feita no Mercado Pago.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn btn-outline btn-sm"
              >
                Cancelar
              </button>
              <form action={deleteOrderAction}>
                <input type="hidden" name="orderId" value={orderId} />
                <button
                  type="submit"
                  className="btn btn-sm border-danger bg-danger text-white hover:border-danger"
                >
                  Confirmar exclusão
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
