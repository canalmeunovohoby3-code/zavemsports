import type { ReactNode } from "react";
import { formatDocument } from "@/lib/format";
import type { StoreSettings } from "@/lib/store-settings";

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

export function CompanyDetails({
  settings,
  includeEmail = true,
  includeHours = true,
}: {
  settings: StoreSettings;
  includeEmail?: boolean;
  includeHours?: boolean;
}) {
  const rows: Array<[string, ReactNode]> = [];

  if (settings.legalName) {
    rows.push(["Razão social / responsável", settings.legalName]);
  }
  if (settings.legalDocument) {
    rows.push(["CNPJ / CPF", formatDocument(settings.legalDocument)]);
  }
  if (settings.legalAddress) {
    rows.push([
      "Endereço",
      <span key="address" className="whitespace-pre-line">
        {settings.legalAddress}
      </span>,
    ]);
  }
  if (includeEmail && settings.contactEmail) {
    rows.push([
      "E-mail",
      <a
        key="email"
        href={`mailto:${settings.contactEmail}`}
        className="underline"
      >
        {settings.contactEmail}
      </a>,
    ]);
  }
  if (includeHours && settings.businessHours) {
    rows.push(["Horário de atendimento", settings.businessHours]);
  }

  if (rows.length === 0) return null;

  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[180px_1fr]">
      {rows.map(([label, value]) => (
        <div key={String(label)} className="contents">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            {label}
          </dt>
          <dd className="text-sm leading-relaxed text-[#444]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
