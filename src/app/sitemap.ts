import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";

import { loadLayout } from "./[locale]/load";
import { loadUris } from "./load";

/**
 * La sitemap (D9): gli indirizzi di Q12 col CMS, ogni file di `content/` senza. Statica, e aggiornata dal webhook con
 * le aree delle sue query, come le pagine. Gli indirizzi sono interi con quello del sito; senza, come in «Demo»,
 * percorsi
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [uris, { generalSettings }] = await Promise.all([loadUris(), loadLayout(routing.defaultLocale)]);
  const { url } = generalSettings;
  return uris.map((uri) => ({ url: url ? new URL(uri, url).href : uri }));
}
