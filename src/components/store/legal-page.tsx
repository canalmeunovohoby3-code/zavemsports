import type { ReactNode } from "react";

export function LegalPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <main className="bg-white">
      <section className="border-b border-line bg-[#f7f7f5]">
        <div className="shell py-12 md:py-16">
          <div className="max-w-[760px]">
            <span className="eyebrow">{eyebrow}</span>
            <h1 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,4rem)] font-semibold leading-[1.03] tracking-[-0.045em] text-ink">
              {title}
            </h1>
            <p className="mt-5 text-sm leading-relaxed text-[#555] md:text-[15px]">
              {intro}
            </p>
          </div>
        </div>
      </section>
      <section className="shell py-10 md:py-14">
        <div className="max-w-[820px] space-y-8">{children}</div>
      </section>
    </main>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-line pb-8 last:border-b-0 last:pb-0">
      <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-ink md:text-2xl">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#444]">
        {children}
      </div>
    </section>
  );
}

export function LegalDataNotice() {
  return (
    <div className="border border-line bg-[#f7f7f5] p-4 text-xs leading-relaxed text-[#555]">
      <strong className="font-semibold text-ink">
        Dados legais pendentes de cadastro:
      </strong>{" "}
      razão social, CNPJ/CPF e endereço da loja ainda não foram informados.
      Esses dados devem ser preenchidos pela proprietária antes da publicação
      definitiva e não foram inventados por este site.
    </div>
  );
}
