import Link from "next/link";
import { Clock, Mail, MessageCircle, ShieldCheck } from "lucide-react";
import {
  CompanyDetails,
  LegalPage,
  LegalSection,
} from "@/components/store/legal-page";
import { siteConfig } from "@/config/site";
import { getStoreSettings } from "@/lib/storefront";
import { getWhatsAppHref } from "@/lib/store-settings";

export const metadata = {
  title: "Contato",
  description: `Canais de atendimento da ${siteConfig.name}.`,
  alternates: { canonical: "/contato" },
};

export default async function ContactPage() {
  const settings = await getStoreSettings();
  const whatsappHref = getWhatsAppHref(settings);
  const whatsappText =
    settings.whatsappDisplay || settings.whatsappNumber || "";
  const hasCompanyData = Boolean(
    settings.legalName ||
      settings.legalDocument ||
      settings.legalAddress,
  );

  return (
    <LegalPage
      eyebrow="Atendimento"
      title="Fale com a ZEVEN"
      intro={`Atendimento da ${siteConfig.name} para dúvidas sobre produtos, pedidos, pagamentos, entregas, trocas e privacidade.`}
    >
      {hasCompanyData ? (
        <LegalSection title="Dados da empresa">
          <CompanyDetails
            settings={settings}
            includeEmail={false}
            includeHours={false}
          />
        </LegalSection>
      ) : null}

      <LegalSection title="Canais oficiais">
        <ul className="space-y-3">
          {whatsappText ? (
            <li className="flex items-start gap-3 border border-line bg-[#f7f7f5] p-4">
              <MessageCircle size={17} className="mt-0.5 shrink-0 text-ink" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  WhatsApp
                </p>
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-sm font-medium text-ink underline"
                  >
                    {whatsappText}
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-[#555]">{whatsappText}</p>
                )}
              </div>
            </li>
          ) : null}

          {settings.contactEmail ? (
            <li className="flex items-start gap-3 border border-line bg-[#f7f7f5] p-4">
              <Mail size={17} className="mt-0.5 shrink-0 text-ink" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  E-mail
                </p>
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="mt-1 inline-block text-sm font-medium text-ink underline"
                >
                  {settings.contactEmail}
                </a>
              </div>
            </li>
          ) : null}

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

          {settings.businessHours ? (
            <li className="flex items-start gap-3 border border-line bg-[#f7f7f5] p-4">
              <Clock size={17} className="mt-0.5 shrink-0 text-ink" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Horário de atendimento
                </p>
                <p className="mt-1 text-sm text-[#555]">
                  {settings.businessHours}
                </p>
              </div>
            </li>
          ) : null}
        </ul>

        {!whatsappText &&
        !settings.contactEmail &&
        !settings.instagramUrl &&
        !settings.businessHours ? (
          <p className="text-sm leading-relaxed text-[#555]">
            Os canais oficiais de atendimento são divulgados pela loja nesta
            página e no rodapé do site.
          </p>
        ) : null}
      </LegalSection>

      <LegalSection title="Como podemos ajudar">
        <p>
          Para agilizar o atendimento sobre um pedido, informe o número do
          pedido ZV-..., o nome usado na compra e o motivo do contato. Para
          trocas e devoluções, consulte a{" "}
          <Link href="/trocas-e-devolucoes" className="underline">
            Política de Trocas e Devoluções
          </Link>
          .
        </p>
        <p>
          Demandas formais recebidas pelos canais oficiais serão respondidas
          em até 5 dias corridos, conforme o Decreto 7.962/2013.
        </p>
        <p>
          Solicitações relacionadas a dados pessoais podem ser feitas pelo
          e-mail oficial de atendimento ou pelos demais canais acima, conforme
          a{" "}
          <Link href="/privacidade" className="underline">
            Política de Privacidade
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
