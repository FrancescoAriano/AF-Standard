import type { Locale } from "next-intl";

import { productionUrl, usesCms } from "@/lib/env";
import { afConsole } from "@/lib/af-console";

import { readLayout } from "./content";
import { LAYOUT, type LayoutQuery } from "./query";

/**
 * La query `Layout` di una lingua dal CMS o da `content/`, con lo stesso tipo (D4). Senza l'indirizzo del sito vale
 * quello di produzione di Vercel, così canonici, hreflang, sitemap e JSON-LD sono interi anche se nessuno l'ha scritto
 */
export async function loadLayout(locale: Locale): Promise<LayoutQuery> {
  const layout = usesCms()
    ? await afConsole<LayoutQuery>(LAYOUT, { language: locale.toUpperCase() }, ["project", "details", "posts", "media"])
    : readLayout(locale);
  const url = layout.generalSettings.url ?? productionUrl();
  return { ...layout, generalSettings: { ...layout.generalSettings, url } };
}
