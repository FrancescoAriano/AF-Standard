import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";

import { loadLayout } from "./[locale]/load";
import { loadUris } from "./load";

/**
 * La sitemap (D9): col CMS i contenuti di Q12 con la loro ultima modifica, i termini e gli archivi dei menu; senza ogni
 * file di `content/`. Statica, e aggiornata dal webhook con le aree delle sue query, come le pagine. Gli indirizzi sono
 * interi con quello del sito, che su Vercel c'è sempre (`loadLayout()`); senza, in locale, percorsi
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [uris, { generalSettings }] = await Promise.all([loadUris(), loadLayout(routing.defaultLocale)]);
  const { url } = generalSettings;
  return uris.map(({ uri, modified }) => ({
    url: url ? new URL(uri, url).href : uri,
    // `modifiedGmt` è in UTC senza fuso
    ...(modified && { lastModified: new Date(`${modified}Z`) }),
  }));
}
