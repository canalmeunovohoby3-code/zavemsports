import Link from "next/link";
import {
  LegalDataNotice,
  LegalPage,
  LegalSection,
} from "@/components/store/legal-page";
import { siteConfig } from "@/config/site";

export const metadata = {
  title: "Termos de Uso",
  description: `Termos de uso da loja virtual ${siteConfig.name}.`,
};

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Termos de Uso"
      intro={`Ao navegar e comprar na ${siteConfig.name}, você concorda com as condições abaixo. Leia com atenção antes de finalizar um pedido.`}
    >
      <LegalDataNotice />

      <LegalSection title="1. Uso do site">
        <p>
          O site apresenta produtos, preços, tamanhos e disponibilidade de
          estoque da {siteConfig.name}. As imagens são ilustrativas e podem
          variar conforme iluminação, tela e lote do produto.
        </p>
        <p>
          É proibido usar o site para fins ilícitos, tentar acessar áreas
          administrativas sem autorização ou interferir no funcionamento da
          loja.
        </p>
      </LegalSection>

      <LegalSection title="2. Cadastro e pedidos">
        <p>
          O cliente deve fornecer dados verdadeiros e atualizados no checkout,
          incluindo endereço de entrega e contato. O pedido somente é
          considerado confirmado após a aprovação do pagamento e a conferência
          de estoque.
        </p>
        <p>
          A loja pode cancelar pedidos com indícios de fraude, erro evidente de
          preço, indisponibilidade de estoque ou impossibilidade de entrega,
          com devolução do valor pago.
        </p>
      </LegalSection>

      <LegalSection title="3. Preços e pagamentos">
        <p>
          Os preços são exibidos em reais e podem ser alterados sem aviso
          prévio, respeitando o valor confirmado no momento da compra. O
          pagamento é processado pelo Mercado Pago, via Pix ou cartão de
          crédito, conforme as opções disponíveis no checkout.
        </p>
        <p>
          O pedido permanece aguardando pagamento enquanto a instituição
          financeira não confirmar a transação. Pedidos pendentes podem ser
          cancelados automaticamente após o prazo definido pela loja.
        </p>
      </LegalSection>

      <LegalSection title="4. Entrega e frete">
        <p>
          O frete é calculado no checkout conforme o CEP de destino, peso e
          dimensões dos produtos. As modalidades disponíveis podem variar por
          região e são informadas antes da finalização da compra.
        </p>
        <p>
          O prazo de entrega é estimado em dias úteis e pode sofrer atrasos por
          fatores externos à loja. Consulte também a{" "}
          <Link href="/trocas-e-devolucoes" className="underline">
            Política de Trocas e Devoluções
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="5. Privacidade e atendimento">
        <p>
          O tratamento de dados pessoais segue a{" "}
          <Link href="/privacidade" className="underline">
            Política de Privacidade
          </Link>
          . Para dúvidas, solicitações ou atendimento, acesse a página de{" "}
          <Link href="/contato" className="underline">
            Contato
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
