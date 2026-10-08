import type { Locale } from "next-intl";
import { z } from "zod";

import { routing } from "@/i18n/routing";
import { image, link, readContent, text } from "@/lib/content";

import type { LayoutQuery } from "./query";

// `content/site.json`: nome, indirizzo e anagrafica del sito. Ciò che manca vale `null`, come nel CMS
const webUrl = z.url().nullable().default(null);
const office = z.strictObject({ address: text, zip: text, city: text, province: text }).nullable().default(null);

const siteSchema = z.strictObject({
  name: z.string().min(1),
  url: webUrl,
  details: z.strictObject({
    legalName: text,
    vatNumber: text,
    email: z.email().nullable().default(null),
    phone: text,
    registeredOffice: office,
    operatingOffice: office,
    social: z
      .strictObject({
        facebook: webUrl,
        instagram: webUrl,
        linkedin: webUrl,
        x: webUrl,
        youtube: webUrl,
        telegram: webUrl,
        tiktok: webUrl,
        whatsapp: webUrl,
      })
      .prefault({}),
  }),
});

// `content/popups.json` e `content/marquees.json` (D13): un elenco per tipo, con la lingua su ogni voce e le date come
// giorni; senza il file, nessuno. Il gruppo del template c'è sempre, anche vuoto
const language = z.enum(routing.locales);
const day = z.iso.date().nullable().default(null);

const popupsSchema = z
  .array(
    z.strictObject({
      /** Lo stesso in ogni traduzione, come `databaseId`: il browser ricorda il popup chiuso con lui */
      id: z.string().min(1),
      language,
      title: z.string().min(1),
      datiPopup: z
        .strictObject({
          testo: text,
          immagine: image.nullable().default(null),
          link: link.nullable().default(null),
          inizio: day,
          fine: day,
        })
        .prefault({}),
    }),
  )
  .default([]);

const marqueesSchema = z
  .array(
    z.strictObject({
      language,
      datiMarquee: z
        .strictObject({ testo: text, link: link.nullable().default(null), inizio: day, fine: day })
        .prefault({}),
    }),
  )
  .default([]);

export function readLayout(locale: Locale): LayoutQuery {
  const { name, url, details } = readContent("site.json", siteSchema);
  const popups = readContent("popups.json", popupsSchema).filter((popup) => popup.language === locale);
  const marquees = readContent("marquees.json", marqueesSchema).filter((marquee) => marquee.language === locale);
  return {
    generalSettings: { title: name, url },
    details,
    popups: { nodes: popups.map(({ id, title, datiPopup }) => ({ databaseId: id, title, datiPopup })) },
    marquees: { nodes: marquees.map(({ datiMarquee }) => ({ datiMarquee })) },
  };
}
