import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";

import { loadLayout } from "./[locale]/load";

/** Tutto il sito ai motori di ricerca, e la sitemap, se c'è l'indirizzo del sito che la fa intera (D9) */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const { generalSettings } = await loadLayout(routing.defaultLocale);
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: generalSettings.url ? new URL("/sitemap.xml", generalSettings.url).href : undefined,
  };
}
