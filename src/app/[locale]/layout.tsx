import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ReactLenis } from "lenis/react";
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";

import { Cursor } from "@/components/cursor";
import { StickyFooter } from "@/components/effects/sticky-footer";
import { TextPath } from "@/components/effects/text-path";
import { Footer } from "@/components/footer";
import { JsonLd } from "@/components/json-ld";
import { ScrollRuler } from "@/components/lazy";
import { Marquee } from "@/components/marquee";
import { PageTransition } from "@/components/page-transition";
import { Popup } from "@/components/popup";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { routing } from "@/i18n/routing";
import { siteMetadata, structuredIds } from "@/lib/metadata";
import { today } from "@/lib/schedule";
import {
  addressLinkProps,
  hoursProps,
  hoursSchema,
  mapQuery,
  marqueeProps,
  officeOf,
  popupProps,
  socialProps,
} from "@/templates/props";

import shareImage from "../share-image.png";

import { loadLayout } from "./load";

import "lenis/dist/lenis.css";
import "../globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

/**
 * Il tipo di schema.org dell'azienda quando ha una sede con orari o posizione: un sito sceglie il sottotipo che la
 * descrive, come `Restaurant` o `HealthClub`. Senza orari né posizione è un'`Organization`
 */
const LOCAL_BUSINESS = "LocalBusiness";

// Ogni pagina è statica per intero (D5): un dato fuori cache, un cookie o un header fermano la build
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/**
 * Ciò che vale per ogni pagina (D9): indirizzo del sito, titolo, descrizione e condivisione (`siteMetadata()`). Senza
 * indirizzo, come «Demo» fuori da Vercel, canonici e hreflang restano percorsi
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const [{ generalSettings }, t] = await Promise.all([loadLayout(locale), getTranslations("site")]);
  const name = generalSettings.title ?? "";
  return siteMetadata({
    url: generalSettings.url,
    titleTemplate: t("titleTemplate", { name }),
    description: t("description"),
    locale,
    site: { name, image: { ...shareImage, alt: name } },
  });
}

/** Il colore della barra del browser sui telefoni: lo sfondo della pagina, chiaro o scuro (`--background` di D10) */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const [messages, t, { generalSettings, details, popups, marquees }] = await Promise.all([
    getMessages(),
    getTranslations(),
    loadLayout(locale),
  ]);
  const name = generalSettings.title ?? "";
  const office = officeOf(details);
  const social = socialProps(details.social, messages.footer.social);
  const ids = structuredIds(generalSettings.url);
  const geo = office?.latitude != null && office.longitude != null ? office : null;
  const local = details.openingHours.length > 0 || geo !== null;
  // Il popup e il marquee del giorno (D13), scelti qui e già nell'HTML
  const [popup, marquee] = await Promise.all([
    today(popups.nodes.map(popupProps)),
    today(marquees.nodes.flatMap(marqueeProps)),
  ]);

  return (
    // L'altezza del marquee, se c'è: menu mobile e ancore stanno sotto di lui (`globals.css`)
    <html lang={locale} className={`${geist.variable} antialiased ${marquee ? "[--marquee-height:--spacing(10)]" : ""}`}>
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
        {marquee && <Marquee label={t("marquee.label")} text={marquee.text} link={marquee.link} />}
        {/* La pagina sta sopra il piede, che si scopre da sotto di lei (`StickyFooter`): è opaca e sta più in alto */}
        <div className="relative z-10 flex flex-1 flex-col bg-background">
          {/*
            Testata e <main id="content"> li rende la pagina, che ha le traduzioni del nodo (D6). Al browser vanno solo
            i testi dei componenti client: qui quelli della pagina d'errore (D7)
          */}
          <NextIntlClientProvider messages={{ site: { error: messages.site.error } }}>{children}</NextIntlClientProvider>
          {/* L'invito a scrivere, fuori dal piede fermo: la sua curva segue lo scroll */}
          <aside aria-label={t("footer.invite.label")}>
            <Link
              href={messages.footer.invite.href}
              className="block py-16 font-semibold transition-colors duration-300 ease-out-quint hover:text-accent focus-visible:text-accent"
            >
              <TextPath text={t("footer.invite.label")} />
            </Link>
          </aside>
          {details.social.whatsapp && (
            <WhatsAppButton
              href={details.social.whatsapp}
              text={t("whatsapp.text")}
              label={t("whatsapp.label")}
              newTab={t("form.newTab")}
            />
          )}
        </div>
        <StickyFooter>
          <Footer
            name={name}
            legalName={details.legalName ?? name}
            vatNumber={details.vatNumber && t("footer.vatNumber", { vatNumber: details.vatNumber })}
            address={addressLinkProps(office, t("site.map"), t("form.newTab"))}
            hours={hoursProps(details.openingHours, locale)}
            email={details.email}
            phone={details.phone}
            social={social}
            links={Object.values(messages.navigation.footer)}
            top={t("footer.top")}
          />
        </StickyFooter>
        <JsonLd
          data={{
            "@type": local ? LOCAL_BUSINESS : "Organization",
            "@id": ids.organization,
            name,
            legalName: details.legalName,
            url: generalSettings.url,
            // Un quadrato di almeno 112 px, come lo vuole Google: l'icona del sito
            logo: generalSettings.url ? new URL("/icon.png", generalSettings.url).href : "/icon.png",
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
            geo: geo && { "@type": "GeoCoordinates", latitude: geo.latitude, longitude: geo.longitude },
            hasMap: geo && `https://www.google.com/maps/search/?api=1&query=${mapQuery(geo)}`,
            openingHoursSpecification: details.openingHours.length > 0 ? hoursSchema(details.openingHours) : null,
            sameAs: social.map(({ href }) => href),
          }}
        />
        {popup && (
          <Popup
            id={popup.id}
            title={popup.title}
            text={popup.text}
            image={popup.image}
            link={popup.link}
            closeLabel={t("popup.close")}
          />
        )}
        {/* Al posto della barra di scorrimento, da `xl` col mouse */}
        <ScrollRuler />
        {/* La tenda prima del cursore: nel top layer il cursore resta sopra (`src/lib/top-layer.ts`) */}
        <PageTransition />
        <Cursor labels={messages.cursor} />
        {/*
          Lo scorrimento morbido (D12), che segue anche le ancore. Con «riduci movimento» Lenis segue la rotella uno a
          uno, e dopo un clic su un link ferma lo slancio, così la pagina nuova parte dall'alto. Sotto un `<dialog>`
          modale, che toglie lo scorrimento a `<html>` (`globals.css`), si ferma da sé
        */}
        <ReactLenis root options={{ anchors: true, stopInertiaOnNavigate: true, autoToggle: true }} />
        {/*
          Le visite della dashboard del CMS e i Core Web Vitals di chi visita, senza cookie: gli script ci sono solo
          sulle deployment di Vercel
        */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
