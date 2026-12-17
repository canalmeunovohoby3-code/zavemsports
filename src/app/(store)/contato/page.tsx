import Link from "next/link";
import { Mail, MessageCircle, ShieldCheck } from "lucide-react";
import {
  LegalDataNotice,
  LegalPage,
  LegalSection,
} from "@/components/store/legal-page";
import { siteConfig } from "@/config/site";
import { getStoreSettings } from "@/lib/storefront";
import {
  getWhatsAppHref,
  isWhatsAppPending,
} from "@/lib/store-settings";

export const metadata = {
  title: "Contato",
  description: `Canais de atendimento da ${siteConfig.name}.`,
};

export default async function ContactPage() {
  const settings = await getStoreSettings();
  const whatsappHref = getWhatsAppHref(settings);
  const whatsappPending = isWhatsAppPending(settings);

  return (
    <LegalPage
      eyebrow="Atendimento"
      title="Fale com a ZEVEN"
      intro={`Atendimento da ${siteConfig.name} para dúvidas sobre produtos, pedidos, trocas, pagamentos e entregas.`}
    >
      <LegalDataNotice />

      <LegalSection title="Canais oficiais">
        <ul className="space-y-3">
          <li className="flex items-start gap-3 border border-line bg-[#f7f7f5] p-4">
            <MessageCircle size={17} className="mt-0.5 shrink-0 text-ink" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                WhatsApp
              </p>
              {settings.whatsappNumber || settings.whatsappDisplay ? (
                whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-sm font-medium text-ink underline"
                  >
                    {settings.whatsappDisplay || settings.whatsappNumber}
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-[#555]">
                    {settings.whatsappDisplay || settings.whatsappNumber}
                    {whatsappPending ? (
                      <span className="ml-2 text-[10px] text-warning">
                        (número em confirmação)
                      </span>
                    ) : null}
                  </p>
                )
              ) : (
                <p className="mt-1 text-sm text-muted">
                  Canal ainda não configurado.
                </p>
              )}
            </div>
          </li>

          <li className="flex items-start gap-3 border border-line bg-[#f7f7f5] p-4">
            <Mail size={17} className="mt-0.5 shrink-0 text-ink" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                E-mail
              </p>
              {settings.contactEmail ? (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="mt-1 inline-block text-sm font-medium text-ink underline"
                >
                  {settings.contactEmail}
                </a>
              ) : (
                <p className="mt-1 text-sm text-muted">
                  E-mail ainda não configurado.
                </p>
              )}
            </div>
          </li>

          {settings.instagramUrl ? (
            <li className="flex items-start gap-3 border border-line bg-[#f7f7f5] p-4">
              <ShieldCheck size={17} className="mt-0.5 shrink-0 text-ink" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Instagram
                </p>
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-sm font-medium text-ink underline"
                >
                  Abrir Instagram
                </a>
              </div>
            </li>
          ) : null}
        </ul>
      </LegalSection>

      <LegalSection title="Pedidos e trocas">
        <p>
          Para acompanhar um pedido, use a página{" "}
          <Link href="/conta" className="underline">
            Meus pedidos
          </Link>
          . Para trocas e devoluções, consulte a{" "}
          <Link href="/trocas-e-devolucoes" className="underline">
            Política de Trocas e Devoluções
          </Link>
          .
        </p>
        <p>
          Os dados jurídicos da empresa (razão social, CNPJ/CPF e endereço)
          ainda precisam ser cadastrados pela proprietária antes da publicação
          definitiva.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
