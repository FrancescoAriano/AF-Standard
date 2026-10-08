import { Analytics } from "@vercel/analytics/next";
import { ReactLenis } from "lenis/react";
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";

import { Cursor } from "@/components/cursor";
import { Footer } from "@/components/footer";
import { JsonLd } from "@/components/json-ld";
import { PageTransition } from "@/components/page-transition";
import { routing } from "@/i18n/routing";

import { loadLayout } from "./load";
import type { LayoutQuery } from "./query";

import "lenis/dist/lenis.css";
import "../globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Ogni pagina è statica per intero (D5): un dato fuori cache, un cookie o un header fermano la build
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/**
 * Ciò che vale per ogni pagina (D9): l'indirizzo del sito, che fa interi canonici e hreflang, il nome come titolo
 * della pagina senza titolo e nel modello degli altri, e la descrizione delle pagine che non ne hanno una. Senza
 * indirizzo, come in «Demo», canonici e hreflang restano percorsi
 */
export async function generateMetadata(): Promise<Metadata> {
  const [{ generalSettings }, t] = await Promise.all([loadLayout(), getTranslations("site")]);
  const name = generalSettings.title ?? "";
  return {
    metadataBase: generalSettings.url,
    title: { default: name, template: t("titleTemplate", { name }) },
    description: t("description"),
  };
}

const SOCIAL = [
  "facebook",
  "instagram",
  "linkedin",
  "x",
  "youtube",
  "telegram",
  "tiktok",
  "whatsapp",
] as const satisfies (keyof LayoutQuery["details"]["social"])[];

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const [locale, messages, t, { generalSettings, details }] = await Promise.all([
    getLocale(),
    getMessages(),
    getTranslations(),
    loadLayout(),
  ]);
  const name = generalSettings.title ?? "";
  // La sede da mostrare: l'operativa, se c'è (§10 di `../HelloCMS/docs/frontend.md`)
  const office = details.operatingOffice ?? details.registeredOffice;
  const city = office && [office.zip, office.city, office.province && `(${office.province})`].filter(Boolean).join(" ");
  const social = SOCIAL.flatMap((network) => {
    const href = details.social[network];
    return href ? [{ label: t(`footer.social.${network}`), href }] : [];
  });

  return (
    <html lang={locale} className={`${geist.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col bg-background font-sans text-foreground">
        {/*
          L'ancora la seguono il browser, che porta il focus al contenuto, e Lenis, che ci scorre; il velo la darebbe al
          router, che non sposta il focus
        */}
        <a
          href="#content"
          data-transition-ignore
          className="sr-only rounded-full border bg-background px-6 py-3 text-sm uppercase tracking-widest focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
        >
          {t("site.skipToContent")}
        </a>
        {/*
          Testata e <main id="content"> li rende la pagina, che ha le traduzioni del nodo (D6). Al browser vanno solo i
          testi dei componenti client: qui quelli della pagina d'errore (D7)
        */}
        <NextIntlClientProvider messages={{ site: { error: messages.site.error } }}>{children}</NextIntlClientProvider>
        <Footer
          name={details.legalName ?? name}
          vatNumber={details.vatNumber && t("footer.vatNumber", { vatNumber: details.vatNumber })}
          address={office && ([office.address, city].filter(Boolean).join(", ") || null)}
          email={details.email}
          phone={details.phone}
          social={social}
          links={Object.values(messages.navigation.footer)}
        />
        <JsonLd
          data={{
            "@type": "Organization",
            name,
            legalName: details.legalName,
            url: generalSettings.url,
            email: details.email,
            telephone: details.phone,
            vatID: details.vatNumber,
            address: office && {
              "@type": "PostalAddress",
              streetAddress: office.address,
              postalCode: office.zip,
              addressLocality: office.city,
              addressRegion: office.province,
            },
            sameAs: social.map(({ href }) => href),
          }}
        />
        {/* La tenda prima del cursore: nel top layer il cursore resta sopra (`src/lib/top-layer.ts`) */}
        <PageTransition />
        <Cursor labels={messages.cursor} />
        {/*
          Lo scorrimento morbido (D12), che segue anche le ancore. Con «riduci movimento» Lenis segue la rotella uno a
          uno, e dopo un clic su un link ferma lo slancio, così la pagina nuova parte dall'alto
        */}
        <ReactLenis root options={{ anchors: true, stopInertiaOnNavigate: true }} />
        {/* Le visite della dashboard del CMS, senza cookie: lo script c'è solo sulle deployment di Vercel */}
        <Analytics />
      </body>
    </html>
  );
}
