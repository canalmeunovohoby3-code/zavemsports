import Link from "next/link";
import {
  LegalDataNotice,
  LegalPage,
  LegalSection,
} from "@/components/store/legal-page";
import { siteConfig } from "@/config/site";

export const metadata = {
  title: "Política de Privacidade",
  description: `Política de privacidade e proteção de dados da ${siteConfig.name}.`,
};

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacidade e LGPD"
      title="Política de Privacidade"
      intro={`Esta política explica como a ${siteConfig.name} trata os dados pessoais de clientes e visitantes, em conformidade com a Lei Geral de Proteção de Dados (LGPD).`}
    >
      <LegalDataNotice />

      <LegalSection title="1. Dados coletados">
        <p>
          Podemos coletar nome, e-mail, telefone, endereço de entrega, dados do
          pedido e informações necessárias para o processamento de pagamentos.
          Os dados de cartão são tokenizados diretamente pelo Mercado Pago e não
          são armazenados pelo servidor da loja.
        </p>
      </LegalSection>

      <LegalSection title="2. Finalidade do tratamento">
        <p>
          Os dados são utilizados para processar pedidos, calcular e organizar
          entregas, confirmar pagamentos, prestar atendimento, cumprir
          obrigações legais e prevenir fraudes.
        </p>
      </LegalSection>

      <LegalSection title="3. Compartilhamento">
        <p>
          Os dados podem ser compartilhados com operadores necessários à
          prestação do serviço, como Mercado Pago, transportadoras e provedores
          de infraestrutura, sempre limitados à finalidade da compra e ao
          cumprimento de obrigações legais.
        </p>
      </LegalSection>

      <LegalSection title="4. Direitos do titular">
        <p>
          O titular pode solicitar confirmação de tratamento, acesso,
          correção, anonimização, portabilidade, eliminação de dados tratados
          com consentimento e informações sobre compartilhamentos, nos termos
          da LGPD.
        </p>
        <p>
          As solicitações devem ser feitas pelos canais oficiais em{" "}
          <Link href="/contato" className="underline">
            Contato
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="5. Segurança e retenção">
        <p>
          Adotamos medidas técnicas e administrativas para proteger os dados
          contra acesso não autorizado. As informações são mantidas pelo prazo
          necessário às finalidades da compra e às obrigações legais,
          regulatórias ou de defesa de direitos.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
