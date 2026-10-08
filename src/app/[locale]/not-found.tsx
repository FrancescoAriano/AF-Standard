import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { homePath } from "@/i18n/routing";

import { SiteHeader } from "./site-header";

/** Un indirizzo senza nodo: la testata, con le altre lingue verso la loro home, e il ritorno alla home */
export default async function NotFound() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("site")]);
  return (
    <>
      <SiteHeader uri={null} translations={[]} />
      <main id="content" tabIndex={-1} className="flex-1 outline-none">
        <section className="mx-auto flex max-w-5xl flex-col items-start gap-8 px-6 py-24">
          <h1 className="text-4xl">{t("notFound")}</h1>
          <Link href={homePath(locale)} className="text-sm uppercase tracking-widest underline underline-offset-4">
            {t("backHome")}
          </Link>
        </section>
      </main>
    </>
  );
}
