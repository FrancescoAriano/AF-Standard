import { getTranslations } from "next-intl/server";

// ponytail: home provvisoria, col solo testo dei messaggi; la query Home arriva in S2
export default async function HomePage() {
  const t = await getTranslations("site");
  return (
    <section className="mx-auto max-w-5xl px-6 py-24">
      <h1 className="max-w-3xl text-4xl">{t("description")}</h1>
    </section>
  );
}
