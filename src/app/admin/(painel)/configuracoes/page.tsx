import Link from "next/link";
import { KeyRound } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminNotice } from "@/components/admin/admin-notice";
import { SettingsForm } from "@/components/admin/settings-form";
import { getSettings, isWhatsAppPending } from "@/lib/settings";
import { getPaymentProviderStatus } from "@/lib/payments";

export const metadata = { title: "Configurações" };

export default async function AdminSettingsPage() {
  const settings = await getSettings();
  const payment = getPaymentProviderStatus();
  const whatsappPending = isWhatsAppPending(settings);
  const shippingConfigured = Boolean(process.env.MELHOR_ENVIO_TOKEN);
  const shippingSandbox = process.env.MELHOR_ENVIO_SANDBOX === "true";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Loja"
        title="Configurações"
        description="Identidade, banner, contato e redes sociais. O telefone e o Instagram ficam centralizados aqui e alimentam toda a loja."
        actions={
          <Link href="/admin/conta" className="btn btn-outline btn-sm">
            <KeyRound size={13} />
            Conta e segurança
          </Link>
        }
      />

      {whatsappPending ? (
        <AdminNotice tone="warning" title="WhatsApp pendente de confirmação">
          O número informado não é um celular válido com DDD. Nenhum link de
          WhatsApp é gerado enquanto o número não for confirmado. Atualize o
          campo somente com o número oficial.
        </AdminNotice>
      ) : null}

      <AdminNotice tone="info" title="Pagamento e frete">
        O gateway está como <strong className="text-soft">{payment.label}</strong>
        {payment.configured
          ? " e possui credenciais configuradas. Pix e cartão são processados pelo Mercado Pago e o status é atualizado por polling/webhook."
          : " e ainda não possui credenciais. O checkout fica bloqueado até configurar o access token e a public key."}{" "}
        {shippingConfigured
          ? `A cotação do Melhor Envio está configurada em ${
              shippingSandbox ? "sandbox" : "produção"
            }.`
          : "A cotação do Melhor Envio está indisponível: configure MELHOR_ENVIO_TOKEN no .env.local."}
      </AdminNotice>

      <SettingsForm
        settings={settings}
        paymentLabel={payment.label}
        paymentConfigured={payment.configured}
        shippingNote={
          shippingConfigured
            ? `Melhor Envio ${shippingSandbox ? "sandbox" : "produção"}`
            : "token do Melhor Envio pendente"
        }
      />
    </div>
  );
}
