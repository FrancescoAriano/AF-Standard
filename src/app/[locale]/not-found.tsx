import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";

import { DisperseLink } from "@/components/effects/disperse-link";
import { SplitText } from "@/components/split-text";
import { homePath } from "@/i18n/routing";

import { SiteHeader } from "./site-header";

/** Il titolo dice cosa è successo (WCAG 2.4.2), e il modello del layout ci aggiunge il nome del sito */
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("site"))("notFound") };
}

/**
 * Un indirizzo senza nodo: la testata, con le altre lingue verso la loro home, e il ritorno alla home, che si sparpaglia
 * sotto il mouse
 */
export default async function NotFound() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("site")]);
  return (
    <>
      <SiteHeader uri={null} translations={[]} />
      <main id="content" tabIndex={-1} className="flex-1 outline-none">
        <section className="mx-auto flex max-w-5xl flex-col items-start gap-8 px-6 py-24">
          <SplitText text={t("notFound")} className="text-4xl" />
          <DisperseLink href={homePath(locale)} className="text-2xl">
            {t("backHome")}
          </DisperseLink>
        </section>
      </main>
    </>
  );
}
