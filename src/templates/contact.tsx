import { getLocale, getMessages, getTranslations } from "next-intl/server";

import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import type { LayoutQuery } from "@/app/[locale]/query";
import { DisperseLink } from "@/components/effects/disperse-link";
import { Faq } from "@/components/faq";
import { SiteForm } from "@/components/form/site-form";
import { Hero } from "@/components/hero";
import { Hours } from "@/components/hours";
import { OfficeMap } from "@/components/office-map";

import { hoursProps, imageProps, linkProps, mapQuery, officeOf } from "./props";

type Props = { page: PageNode; details: LayoutQuery["details"] };

/**
 * Il template Contatti: l'apertura, con la foto che uscendo dallo schermo scende più piano della pagina, i moduli
 * «contatti» e «preventivo», e accanto i recapiti dell'anagrafica e la sede coi suoi orari, che da `lg` stanno fermi
 * nella loro corsia mentre i moduli scorrono; sotto, la mappa a due clic e le domande frequenti
 */
export async function ContactTemplate({ page, details }: Props) {
  const [locale, t, { navigation }] = await Promise.all([getLocale(), getTranslations(), getMessages()]);
  const office = page.sede;
  const hours = hoursProps(details.openingHours, locale);
  const place = mapQuery(officeOf(details));
  // La cookie policy, che dice cosa fa la mappa: un sito senza può non averla, quindi la chiave non è nei tipi
  const pages: Record<string, { label: string; href: string } | undefined> = navigation.footer;
  const questions = page.domande?.elenco ?? [];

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
          {(details.email || details.phone || office?.titolo || office?.testo || hours.length > 0) && (
            // Ferma sotto la testata, con un po' d'aria
            <section className="grid content-start gap-6 lg:sticky lg:top-[calc(var(--header-bottom)+3.75rem)] lg:self-start">
              <h2 className="text-2xl">{t("contact.title")}</h2>
              <dl className="grid gap-4">
                {details.email && (
                  <div className="grid gap-1">
                    <dt className="text-sm uppercase tracking-widest">{t("contact.email")}</dt>
                    <dd className="text-lg">
                      <DisperseLink href={`mailto:${details.email}`}>{details.email}</DisperseLink>
                    </dd>
                  </div>
                )}
                {details.phone && (
                  <div className="grid gap-1">
                    <dt className="text-sm uppercase tracking-widest">{t("contact.phone")}</dt>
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
              {hours.length > 0 && (
                <div className="grid gap-1">
                  <h3 className="text-sm uppercase tracking-widest">{t("contact.hours")}</h3>
                  <Hours hours={hours} className="text-lg" />
                </div>
              )}
            </section>
          )}
        </div>
        {/* Sotto i moduli e non nella corsia, che con lei sarebbe più alta dello schermo */}
        {place && (
          <OfficeMap
            query={place}
            locale={locale}
            texts={{
              title: t("contact.map.title"),
              notice: t("contact.map.notice"),
              show: t("contact.map.show"),
              open: t("contact.map.open"),
              newTab: t("form.newTab"),
            }}
            policy={pages.cookies ?? null}
          />
        )}
        {questions.length > 0 && (
          <Faq
            title={page.domande?.titolo ?? null}
            items={questions.map(({ domanda, risposta }) => ({ question: domanda, answer: risposta }))}
          />
        )}
      </div>
    </article>
  );
}
