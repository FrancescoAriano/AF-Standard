import { getTranslations } from "next-intl/server";

import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import type { LayoutQuery } from "@/app/[locale]/query";
import { DisperseLink } from "@/components/effects/disperse-link";
import { ScrollMask } from "@/components/effects/scroll-mask";
import { FadeImage } from "@/components/fade-image";
import { SiteForm } from "@/components/form/site-form";
import { Hero } from "@/components/hero";

import { imageProps, linkProps } from "./props";

type Props = { page: PageNode; details: LayoutQuery["details"] };

/**
 * Il template Contatti: l'apertura, i moduli «contatti» e «preventivo» accanto ai recapiti dell'anagrafica, e la sede,
 * col suo indirizzo e la sua foto, che si apre da un arco mentre la pagina scende
 */
export async function ContactTemplate({ page, details }: Props) {
  const t = await getTranslations("contact");
  const office = page.sede;
  const officeImage = imageProps(office?.immagine ?? null);

  return (
    <article className="grid gap-16 pb-16">
      <div className="mx-auto grid w-full max-w-5xl gap-16 px-6 pt-16">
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
            </section>
          )}
        </div>
      </div>
      {(office?.titolo || office?.testo || officeImage) && (
        <section className="grid gap-12">
          <div className="mx-auto grid w-full max-w-5xl gap-4 px-6">
            {office?.titolo && <h2 className="text-2xl text-balance">{office.titolo}</h2>}
            {office?.testo && <p className="max-w-2xl text-lg text-pretty">{office.testo}</p>}
          </div>
          {officeImage && (
            <ScrollMask>
              <FadeImage src={officeImage.src} alt={officeImage.alt} fill sizes="100vw" className="object-cover" />
            </ScrollMask>
          )}
        </section>
      )}
    </article>
  );
}
