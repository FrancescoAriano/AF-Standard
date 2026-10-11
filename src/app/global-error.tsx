"use client";

import type { Messages } from "next-intl";
import { useEffect, useState } from "react";

import { FillButton } from "@/components/fill-button";
import { localeOf, routing } from "@/i18n/routing";

import "./globals.css";

/**
 * Al posto del layout radice (`[locale]/layout.tsx`) quando si rompe lui: il documento intero, con gli stili del sito e
 * i testi di `site.error` nella lingua dell'indirizzo, come `error.tsx`. Senza layout non c'è next-intl, e i messaggi
 * si scaricano adesso, in un file loro: nei file di ogni pagina andrebbero tutti, anche le email dei moduli (D7)
 */
export default function GlobalError({ retry }: { retry: () => void }) {
  const [locale] = useState(() => (typeof location === "undefined" ? routing.defaultLocale : localeOf(location.pathname)));
  const [texts, setTexts] = useState<Messages["site"]["error"] | null>(null);

  useEffect(() => {
    import(`../../messages/${locale}.json`).then((module: { default: Messages }) => setTexts(module.default.site.error));
  }, [locale]);

  return (
    <html lang={locale}>
      <body className="bg-background font-sans text-foreground antialiased">
        <main className="mx-auto flex max-w-5xl flex-col items-start gap-8 px-6 py-24">
          {texts && (
            <>
              <title>{texts.title}</title>
              <h1 className="text-4xl">{texts.title}</h1>
              <FillButton onClick={() => retry()} className="px-6 py-3">
                {texts.retry}
              </FillButton>
            </>
          )}
        </main>
      </body>
    </html>
  );
}
