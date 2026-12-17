import Link from "next/link";
import {
  CompanyDetails,
  LegalPage,
  LegalSection,
} from "@/components/store/legal-page";
import { siteConfig } from "@/config/site";
import { getStoreSettings } from "@/lib/storefront";

export const metadata = {
  title: "Termos de Uso e Condições de Compra",
  description: `Termos de uso e condições de compra da loja virtual ${siteConfig.name}.`,
  alternates: { canonical: "/termos" },
};

export default async function TermsPage() {
  const settings = await getStoreSettings();
  const hasCompanyData = Boolean(
    settings.legalName ||
      settings.legalDocument ||
      settings.legalAddress ||
      settings.contactEmail ||
      settings.businessHours,
  );

  return (
    <LegalPage
      eyebrow="Legal"
      title="Termos de Uso e Condições de Compra"
      intro={`Ao navegar e comprar na ${siteConfig.name}, você concorda com as condições abaixo. Leia com atenção antes de finalizar um pedido.`}
    >
      {hasCompanyData ? (
        <LegalSection title="Identificação do fornecedor">
          <CompanyDetails settings={settings} />
        </LegalSection>
      ) : null}

      <LegalSection title="1. Uso do site e propriedade intelectual">
        <p>
          O site apresenta produtos, preços, tamanhos e disponibilidade de
          estoque da {siteConfig.name}. As imagens são ilustrativas e podem
          variar conforme iluminação, tela e lote do produto.
        </p>
        <p>
          A marca, o nome, as fotografias, os textos e os demais elementos
          visuais da {siteConfig.name} pertencem à loja e não podem ser
          copiados, reproduzidos ou utilizados sem autorização. É proibido usar
          o site para fins ilícitos, tentar acessar áreas administrativas sem
          autorização ou interferir no funcionamento da loja.
        </p>
      </LegalSection>

      <LegalSection title="2. Estoque, preços e pagamento">
        <p>
          A disponibilidade dos produtos está sujeita ao estoque existente.
          Cada tamanho possui controle próprio de estoque e pode se esgotar
          durante a compra. Os preços são exibidos em reais (R$) e podem ser
          atualizados sem aviso prévio, respeitando o valor confirmado no
          momento do pedido.
        </p>
        <p>
          O pagamento é processado pelo Checkout Pro do Mercado Pago, por Pix,
          cartão de crédito e demais meios disponibilizados na tela oficial do
          Mercado Pago. O pedido fica com o status{" "}
          <strong>Aguardando pagamento</strong> até a confirmação da instituição
          financeira.
        </p>
        <p>
          Pedidos sem confirmação de pagamento podem ser cancelados
          automaticamente após 24 horas pela rotina diária da loja, com
          devolução do estoque reservado.
        </p>
      </LegalSection>

      <LegalSection title="3. Entrega e frete">
        <p>
          O frete é calculado no checkout pelo Melhor Envio, com opções dos
          Correios (PAC e SEDEX), a partir do CEP de origem da loja. O prazo
          exibido é estimado em dias úteis após a confirmação do pagamento e a
          postagem do pedido, podendo sofrer atrasos por fatores externos à
          loja.
        </p>
        <p>
          O cliente é responsável por informar corretamente endereço, número,
          complemento, bairro, cidade, UF e CEP. Endereços incompletos ou
          incorretos podem impedir ou atrasar a entrega, e eventuais custos de
          nova tentativa de envio podem ser informados pelo atendimento.
        </p>
      </LegalSection>

      <LegalSection title="4. Trocas, devoluções e privacidade">
        <p>
          As regras de troca e devolução estão na{" "}
          <Link href="/trocas-e-devolucoes" className="underline">
            Política de Trocas e Devoluções
          </Link>
          . O tratamento de dados pessoais segue a{" "}
          <Link href="/privacidade" className="underline">
            Política de Privacidade
          </Link>
          . Para atendimento, acesse{" "}
          <Link href="/contato" className="underline">
            Contato
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="5. Alterações e legislação">
        <p>
          Estes termos podem ser atualizados para refletir mudanças na loja ou
          na legislação. A versão vigente é a publicada nesta página, com
          última atualização em dezembro de 2026.
        </p>
        <p>
          A relação entre a loja e o consumidor é regida pela legislação
          brasileira, incluindo o Código de Defesa do Consumidor (Lei
          8.078/1990), o Decreto 7.962/2013 e a Lei Geral de Proteção de Dados
          (Lei 13.709/2018). Fica eleito o foro do domicílio do consumidor nos
          casos em que a legislação assim determinar.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
