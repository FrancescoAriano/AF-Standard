import { getTranslations } from "next-intl/server";

import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import type { LayoutQuery } from "@/app/[locale]/query";
import { SiteForm } from "@/components/form/site-form";
import { Hero } from "@/components/hero";

import { imageProps, linkProps } from "./props";

type Props = { page: PageNode; details: LayoutQuery["details"] };

/** Il template Contatti: l'apertura, e i moduli «contatti» e «preventivo» accanto ai recapiti dell'anagrafica */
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
      <div className="grid gap-16 lg:grid-cols-3">
        <div className="grid gap-16 lg:col-span-2">
          <SiteForm form="contatti" />
          <SiteForm form="preventivo" />
        </div>
        {(details.email || details.phone) && (
          <section className="grid content-start gap-6">
            <h2 className="text-2xl">{t("title")}</h2>
            <dl className="grid gap-4">
              {details.email && (
                <div className="grid gap-1">
                  <dt className="text-sm uppercase tracking-widest">{t("email")}</dt>
                  <dd className="text-lg">
                    <a href={`mailto:${details.email}`} className="link">
                      {details.email}
                    </a>
                  </dd>
                </div>
              )}
              {details.phone && (
                <div className="grid gap-1">
                  <dt className="text-sm uppercase tracking-widest">{t("phone")}</dt>
                  <dd className="text-lg">
                    <a href={`tel:${details.phone.replaceAll(" ", "")}`} className="link">
                      {details.phone}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </section>
        )}
      </div>
    </article>
  );
}
