import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";

import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { homePath, routing } from "@/i18n/routing";

import { loadLayout } from "./load";
import type { LayoutQuery } from "./query";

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

export async function generateMetadata(): Promise<Metadata> {
  const [{ generalSettings }, t] = await Promise.all([loadLayout(), getTranslations("site")]);
  return { title: generalSettings.title, description: t("description") };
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

  return (
    <html lang={locale} className={`${geist.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col bg-background font-sans text-foreground">
        <a
          href="#content"
          className="sr-only rounded-full border bg-background px-6 py-3 text-sm uppercase tracking-widest focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
        >
          {t("site.skipToContent")}
        </a>
        <Header
          name={name}
          homeHref={homePath(locale)}
          menuLabel={t("site.menu")}
          items={Object.values(messages.navigation.header)}
        />
        <main id="content" tabIndex={-1} className="flex-1 outline-none">
          {/* Al browser vanno solo i testi dei componenti client: qui quelli della pagina d'errore (D7) */}
          <NextIntlClientProvider messages={{ site: { error: messages.site.error } }}>{children}</NextIntlClientProvider>
        </main>
        <Footer
          name={details.legalName ?? name}
          vatNumber={details.vatNumber && t("footer.vatNumber", { vatNumber: details.vatNumber })}
          address={office && ([office.address, city].filter(Boolean).join(", ") || null)}
          email={details.email}
          phone={details.phone}
          social={SOCIAL.flatMap((network) => {
            const href = details.social[network];
            return href ? [{ label: t(`footer.social.${network}`), href }] : [];
          })}
        />
      </body>
    </html>
  );
}
