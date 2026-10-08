import { getTranslations } from "next-intl/server";

import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import type { LayoutQuery } from "@/app/[locale]/query";
import { Hero } from "@/components/hero";

import { imageProps, linkProps } from "./props";

type Props = { page: PageNode; details: LayoutQuery["details"] };

/** Il template Contatti: l'apertura e i recapiti dell'anagrafica. I moduli arrivano in S4 */
export async function ContactTemplate({ page, details }: Props) {
  const t = await getTranslations("contact");
  return (
    <article className="mx-auto grid max-w-5xl gap-16 px-6 py-16">
      <Hero
        title={page.hero?.titolo ?? page.title}
        subtitle={page.hero?.sottotitolo ?? null}
        image={imageProps(page.hero?.immagine ?? null)}
        cta={linkProps(page.hero?.cta ?? null)}
      />
      {(details.email || details.phone) && (
        <section className="grid gap-6">
          <h2 className="text-2xl">{t("title")}</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            {details.email && (
              <div className="grid gap-1">
                <dt className="text-sm uppercase tracking-widest">{t("email")}</dt>
                <dd className="text-lg">
                  <a href={`mailto:${details.email}`}>{details.email}</a>
                </dd>
              </div>
            )}
            {details.phone && (
              <div className="grid gap-1">
                <dt className="text-sm uppercase tracking-widest">{t("phone")}</dt>
                <dd className="text-lg">
                  <a href={`tel:${details.phone.replaceAll(" ", "")}`}>{details.phone}</a>
                </dd>
              </div>
            )}
          </dl>
        </section>
      )}
    </article>
  );
}
