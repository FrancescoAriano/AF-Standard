import type { Metadata } from "next";

import { localeOf, routing } from "@/i18n/routing";

type Page = {
  /** L'indirizzo del CMS: il canonico */
  uri: string;
  /** Il titolo del contenuto, a cui il modello del layout aggiunge il nome del sito */
  title: string;
  /** Il titolo della sezione `seo`, già intero come in Yoast: senza il modello */
  seoTitle: string | null;
  /** Senza, resta quella del layout, `site.description` dei messaggi */
  description: string | null;
  /** Gli indirizzi delle traduzioni pubblicate */
  translations: string[];
  /** L'immagine da condividere; senza, quella del sito, `src/app/[locale]/opengraph-image.png` */
  image: { src: string; alt: string; width: number | null; height: number | null } | null;
};

/**
 * Il `Metadata` di una pagina, come Yoast (D9): titolo e descrizione, il canonico, e un hreflang per lingua con
 * `x-default` sulla lingua predefinita o, se il contenuto non c'è in quella lingua, sulla pagina stessa. Gli indirizzi
 * restano percorsi: li fa interi il `metadataBase` del layout
 */
export function pageMetadata({ uri, title, seoTitle, description, translations, image }: Page): Metadata {
  const versions = [uri, ...translations];
  const languages: Record<string, string> = Object.fromEntries(versions.map((url) => [localeOf(url), url]));
  return {
    title: seoTitle ? { absolute: seoTitle } : title,
    // Una chiave presente, anche vuota, toglierebbe la descrizione del layout
    ...(description && { description }),
    alternates: {
      canonical: uri,
      languages: { ...languages, "x-default": languages[routing.defaultLocale] ?? uri },
    },
    // `openGraph` prende il posto di quello sopra, immagine del file compresa; titolo e descrizione li copia Next
    ...(image && {
      openGraph: {
        images: [
          { url: image.src, alt: image.alt, width: image.width ?? undefined, height: image.height ?? undefined },
        ],
      },
    }),
  };
}
