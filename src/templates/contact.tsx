import { getTranslations } from "next-intl/server";

import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import type { LayoutQuery } from "@/app/[locale]/query";
import { DisperseLink } from "@/components/effects/disperse-link";
import { SiteForm } from "@/components/form/site-form";
import { Hero } from "@/components/hero";

import { imageProps, linkProps } from "./props";

type Props = { page: PageNode; details: LayoutQuery["details"] };

/**
 * Il template Contatti: l'apertura, con la foto che uscendo dallo schermo scende più piano della pagina, i moduli
 * «contatti» e «preventivo», e accanto i recapiti dell'anagrafica e la sede, che da `lg` stanno fermi nella loro corsia
 * mentre i moduli scorrono
 */
export async function ContactTemplate({ page, details }: Props) {
  const t = await getTranslations("contact");
  const office = page.sede;

  return (
    <article className="grid gap-16 pb-16">
      <div className="mx-auto grid w-full max-w-5xl gap-16 px-6 pt-16">
        <Hero
          title={page.hero?.titolo ?? page.title}
          subtitle={page.hero?.sottotitolo ?? null}
          image={imageProps(page.hero?.immagine ?? null)}
          cta={linkProps(page.hero?.cta ?? null)}
          parallax
        />
        <div className="grid gap-16 lg:grid-cols-3">
          <div className="grid gap-16 lg:col-span-2">
            <SiteForm form="contatti" />
            <SiteForm form="preventivo" />
          </div>
          {(details.email || details.phone || office?.titolo || office?.testo) && (
            // Ferma sotto la testata, con un po' d'aria
            <section className="grid content-start gap-6 lg:sticky lg:top-[calc(var(--header-bottom)+3.75rem)] lg:self-start">
              <h2 className="text-2xl">{t("title")}</h2>
              <dl className="grid gap-4">
                {details.email && (
                  <div className="grid gap-1">
                    <dt className="text-sm uppercase tracking-widest">{t("email")}</dt>
                    <dd className="text-lg">
                      <DisperseLink href={`mailto:${details.email}`}>{details.email}</DisperseLink>
                    </dd>
                  </div>
                )}
                {details.phone && (
                  <div className="grid gap-1">
                    <dt className="text-sm uppercase tracking-widest">{t("phone")}</dt>
                    <dd className="text-lg">
                      <DisperseLink href={`tel:${details.phone.replaceAll(" ", "")}`}>{details.phone}</DisperseLink>
                    </dd>
                  </div>
                )}
              </dl>
              {(office?.titolo || office?.testo) && (
                <div className="grid gap-1">
                  {office.titolo && <h3 className="text-sm uppercase tracking-widest">{office.titolo}</h3>}
                  {office.testo && <p className="text-lg text-pretty">{office.testo}</p>}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </article>
  );
}
