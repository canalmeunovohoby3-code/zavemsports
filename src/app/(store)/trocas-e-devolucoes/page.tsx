import Link from "next/link";
import {
  LegalDataNotice,
  LegalPage,
  LegalSection,
} from "@/components/store/legal-page";
import { siteConfig } from "@/config/site";

export const metadata = {
  title: "Trocas e Devoluções",
  description: `Política de trocas e devoluções da ${siteConfig.name}, conforme o Código de Defesa do Consumidor.`,
};

export default function ReturnsPage() {
  return (
    <LegalPage
      eyebrow="Atendimento"
      title="Trocas e Devoluções"
      intro={`Esta política descreve as condições de troca, devolução e arrependimento para compras realizadas na ${siteConfig.name}, conforme o Código de Defesa do Consumidor (CDC).`}
    >
      <LegalDataNotice />

      <LegalSection title="1. Direito de arrependimento">
        <p>
          Nas compras realizadas fora do estabelecimento comercial, o cliente
          pode desistir da compra em até 7 dias corridos após o recebimento do
          produto, desde que a peça esteja sem uso, com etiqueta e embalagem
          originais.
        </p>
      </LegalSection>

      <LegalSection title="2. Troca por tamanho ou defeito">
        <p>
          Para troca de tamanho, o produto deve estar sem sinais de uso, lavagem
          ou alteração e acompanhado da embalagem original. Em caso de defeito
          de fabricação, o cliente deve entrar em contato com a loja para
          orientação e análise.
        </p>
      </LegalSection>

      <LegalSection title="3. Como solicitar">
        <p>
          A solicitação deve ser feita pelos canais oficiais disponíveis em{" "}
          <Link href="/contato" className="underline">
            Contato
          </Link>
          , informando o número do pedido, o motivo e, quando aplicável, fotos
          do produto.
        </p>
        <p>
          O reembolso, quando devido, será processado pelo mesmo meio de
          pagamento utilizado na compra, observados os prazos da instituição
          financeira.
        </p>
      </LegalSection>

      <LegalSection title="4. Produtos não elegíveis">
        <p>
          Peças usadas, lavadas, alteradas, danificadas por uso incorreto ou
          sem etiqueta e embalagem originais podem não ser elegíveis para
          troca, sem prejuízo dos direitos previstos no CDC.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
