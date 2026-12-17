import Link from "next/link";
import {
  CompanyDetails,
  LegalPage,
  LegalSection,
} from "@/components/store/legal-page";
import { siteConfig } from "@/config/site";
import { getStoreSettings } from "@/lib/storefront";

export const metadata = {
  title: "Política de Privacidade",
  description: `Política de privacidade e proteção de dados da ${siteConfig.name}, em conformidade com a LGPD.`,
  alternates: { canonical: "/privacidade" },
};

export default async function PrivacyPage() {
  const settings = await getStoreSettings();
  const hasControllerData = Boolean(
    settings.legalName ||
      settings.legalDocument ||
      settings.legalAddress ||
      settings.contactEmail ||
      settings.businessHours,
  );

  return (
    <LegalPage
      eyebrow="Privacidade e LGPD"
      title="Política de Privacidade"
      intro={`Esta política explica como a ${siteConfig.name} trata os dados pessoais de clientes e visitantes, em conformidade com a Lei Geral de Proteção de Dados (LGPD — Lei 13.709/2018).`}
    >
      {hasControllerData ? (
        <LegalSection title="Controlador dos dados">
          <CompanyDetails settings={settings} />
        </LegalSection>
      ) : null}

      <LegalSection title="1. Dados coletados">
        <p>
          No checkout podem ser coletados nome, e-mail, telefone, CPF ou CNPJ,
          endereço de entrega, itens do pedido e observações informadas pelo
          cliente. Também podem ser registrados dados técnicos necessários ao
          funcionamento e à segurança do site.
        </p>
        <p>
          Os dados completos do cartão de crédito não são armazenados pela
          loja. O pagamento ocorre diretamente no ambiente do Mercado Pago, que
          realiza a tokenização e o processamento da transação.
        </p>
      </LegalSection>

      <LegalSection title="2. Finalidade e base legal">
        <p>
          Os dados são utilizados para processar e entregar pedidos, calcular o
          frete, emitir etiqueta e documentação fiscal, confirmar pagamentos,
          prevenir fraudes, prestar atendimento e cumprir obrigações legais ou
          regulatórias. O tratamento ocorre conforme a execução de contrato,
          o cumprimento de obrigação legal, o legítimo interesse na segurança e
          prevenção a fraudes e, quando aplicável, o consentimento do titular.
        </p>
      </LegalSection>

      <LegalSection title="3. Compartilhamento">
        <p>
          Os dados são compartilhados somente com terceiros necessários à
          prestação do serviço: Mercado Pago (pagamentos), Melhor Envio e
          Correios (frete e entrega), além de provedores de hospedagem e banco
          de dados que adotam medidas de segurança. A loja não vende dados
          pessoais.
        </p>
      </LegalSection>

      <LegalSection title="4. Cookies essenciais">
        <p>
          São utilizados cookies e armazenamento local essenciais para manter
          a sacola de compras e a sessão administrativa. Eles são necessários
          ao funcionamento do site e não são usados para vender informações
          pessoais.
        </p>
      </LegalSection>

      <LegalSection title="5. Segurança e retenção">
        <p>
          A loja adota medidas técnicas e administrativas para proteger os
          dados contra acesso não autorizado, perda ou alteração. As
          informações são mantidas pelo período necessário ao atendimento,
          cumprimento de obrigações fiscais e legais e exercício regular de
          direitos.
        </p>
      </LegalSection>

      <LegalSection title="6. Direitos do titular">
        <p>
          Nos termos da LGPD, o titular pode solicitar confirmação de
          tratamento, acesso, correção, anonimização ou eliminação de dados
          quando aplicável, portabilidade, informação sobre compartilhamentos
          e revisão de decisões automatizadas.
        </p>
        <p>
          As solicitações podem ser feitas pelos canais oficiais em{" "}
          <Link href="/contato" className="underline">
            Contato
          </Link>
          {settings.contactEmail ? (
            <>
              {" "}
              ou pelo e-mail{" "}
              <a
                href={`mailto:${settings.contactEmail}`}
                className="underline"
              >
                {settings.contactEmail}
              </a>
            </>
          ) : null}
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
