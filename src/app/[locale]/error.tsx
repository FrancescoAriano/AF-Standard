"use client";

import { useTranslations } from "next-intl";

// I testi arrivano dal NextIntlClientProvider ristretto del layout. Senza testata: è un componente client, e la testata
// legge i dati del layout sul server
export default function ErrorPage({ retry }: { retry: () => void }) {
  const t = useTranslations("site.error");
  return (
    <main id="content" tabIndex={-1} className="flex-1 outline-none">
      <section className="mx-auto flex max-w-5xl flex-col items-start gap-8 px-6 py-24">
        <h1 className="text-4xl">{t("title")}</h1>
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-full border px-6 py-3 text-sm uppercase tracking-widest"
        >
          {t("retry")}
        </button>
      </section>
    </main>
  );
}
