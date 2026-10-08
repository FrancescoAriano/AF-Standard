import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { homePath } from "@/i18n/routing";

export default async function NotFound() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("site")]);
  return (
    <section className="mx-auto flex max-w-5xl flex-col items-start gap-8 px-6 py-24">
      <h1 className="text-4xl">{t("notFound")}</h1>
      <Link href={homePath(locale)} className="text-sm uppercase tracking-widest underline underline-offset-4">
        {t("backHome")}
      </Link>
    </section>
  );
}
