import Link from "next/link";
import {
  LegalPage,
  LegalSection,
} from "@/components/store/legal-page";
import { siteConfig } from "@/config/site";
import { getStoreSettings } from "@/lib/storefront";
import { getExchangeShippingLabel } from "@/lib/store-settings";

export const metadata = {
  title: "Trocas e Devoluções",
  description: `Política de trocas e devoluções da ${siteConfig.name}, conforme o Código de Defesa do Consumidor.`,
  alternates: { canonical: "/trocas-e-devolucoes" },
};

export default async function ReturnsPage() {
  const settings = await getStoreSettings();
  const exchangeRule = getExchangeShippingLabel(
    settings.exchangeShippingRule,
  );
  const exchangeDays = settings.exchangeDays.trim();

  return (
    <LegalPage
      eyebrow="Atendimento"
      title="Trocas e Devoluções"
      intro={`Esta política descreve as condições de troca, devolução e arrependimento para compras realizadas na ${siteConfig.name}, conforme o Código de Defesa do Consumidor (CDC).`}
    >
      <LegalSection title="1. Direito de arrependimento">
        <p>
          Conforme o art. 49 do Código de Defesa do Consumidor, o cliente pode
          desistir da compra em até 7 dias corridos a partir do recebimento do
          pedido, sem precisar justificar e sem ônus, desde que o produto esteja
          sem uso e com etiqueta e embalagem originais.
        </p>
        <p>
          A solicitação deve ser feita pelos canais oficiais de atendimento em{" "}
          <Link href="/contato" className="underline">
            Contato
          </Link>
          , informando o número do pedido. A loja confirmará o recebimento da
          manifestação e orientará a devolução. Após a conferência do produto,
          será devolvido integralmente o valor pago, incluindo produto e frete,
          pelo mesmo meio de pagamento utilizado na compra.
        </p>
      </LegalSection>

      <LegalSection title="2. Troca por tamanho, cor ou preferência">
        <p>
          {exchangeDays
            ? `O prazo de cortesia para troca por tamanho, cor ou preferência é de ${exchangeDays} dias corridos após o recebimento do pedido, desde que o produto esteja sem uso, sem lavagem, sem odores e com etiquetas e embalagem originais.`
            : "O prazo de cortesia para troca por tamanho, cor ou preferência deve ser consultado pelo canal oficial de atendimento antes do envio, desde que o produto esteja sem uso, sem lavagem, sem odores e com etiquetas e embalagem originais."}
        </p>
        <p>
          {exchangeRule
            ? `Frete da troca: ${exchangeRule}.`
            : "O frete da troca será informado pelo atendimento no momento da solicitação."}
        </p>
      </LegalSection>

      <LegalSection title="3. Produto com defeito, avaria ou divergência">
        <p>
          Em caso de defeito de fabricação, avaria no transporte ou divergência
          entre o produto recebido e o pedido, o cliente tem direito à garantia
          legal prevista no CDC. Envie fotos ou vídeo do produto e o número do
          pedido pelo canal oficial para análise e orientação.
        </p>
      </LegalSection>

      <LegalSection title="4. Como solicitar">
        <p>
          1. Entre em contato pelos canais oficiais informando o número do
          pedido (ZV-...), o motivo da solicitação e, se for o caso, fotos ou
          vídeo. 2. A loja confirmará o recebimento e informará o endereço de
          devolução ou a forma de coleta. 3. Após o recebimento e a análise do
          produto, a troca será enviada ou o estorno será processado pelo
          Mercado Pago, conforme o meio de pagamento utilizado na compra e os
          prazos da instituição financeira.
        </p>
        <p>
          Consulte também os{" "}
          <Link href="/termos" className="underline">
            Termos de Uso
          </Link>{" "}
          e a{" "}
          <Link href="/privacidade" className="underline">
            Política de Privacidade
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
