import type { Metadata } from "next";

import { localeOf, routing } from "@/i18n/routing";

type Image = { src: string; alt: string; width: number | null; height: number | null };

/** Ciò che ogni pagina condivide del sito: il nome e l'immagine di condivisione, `src/app/share-image.png` */
type Site = { name: string; image: Image };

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
  /** L'immagine da condividere; senza, quella del sito */
  image: Image | null;
  /** Di un articolo, pubblicazione e ultima modifica in UTC senza fuso, come le dà il CMS */
  article: { published: string; modified: string } | null;
};

/** La lingua come la vuole Open Graph, lingua e paese: `it_IT`, `en_US` */
function openGraphLocale(locale: string): string {
  const { language, region } = new Intl.Locale(locale).maximize();
  return region ? `${language}_${region}` : language;
}

function openGraphImage({ src, alt, width, height }: Image) {
  return { url: src, alt, width: width ?? undefined, height: height ?? undefined };
}

/**
 * Ciò che il layout dà a ogni pagina (D9): l'indirizzo del sito, che fa interi canonici e immagini, il nome come titolo
 * della pagina senza titolo e nel modello degli altri, la descrizione delle pagine che non ne hanno una, e la
 * condivisione del sito, che vale dove una pagina non scrive la sua, come la 404
 */
export function siteMetadata({
  url,
  titleTemplate,
  description,
  locale,
  site,
}: {
  url: string | null;
  titleTemplate: string;
  description: string;
  locale: string;
  site: Site;
}): Metadata {
  return {
    metadataBase: url,
    title: { default: site.name, template: titleTemplate },
    description,
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: openGraphLocale(locale),
      images: [openGraphImage(site.image)],
    },
  };
}

/**
 * Il `Metadata` di una pagina, come Yoast (D9): titolo e descrizione, il canonico, e un hreflang per lingua con
 * `x-default` sulla lingua predefinita o, se il contenuto non c'è in quella lingua, sulla pagina stessa. La condivisione
 * è intera, perché Next unisce `openGraph` solo al primo livello: indirizzo, lingua e traduzioni, l'immagine della
 * pagina o quella del sito, e per un articolo le sue date; titolo e descrizione Next li copia dai metadati, e la card di
 * X dalla condivisione. Gli indirizzi restano percorsi: li fa interi il `metadataBase` del layout
 */
export function pageMetadata(
  { uri, title, seoTitle, description, translations, image, article }: Page,
  site: Site,
): Metadata {
  const versions = [uri, ...translations];
  const languages: Record<string, string> = Object.fromEntries(versions.map((url) => [localeOf(url), url]));
  const shared = {
    url: uri,
    siteName: site.name,
    locale: openGraphLocale(localeOf(uri)),
    alternateLocale: translations.map((translation) => openGraphLocale(localeOf(translation))),
    images: [openGraphImage(image ?? site.image)],
  };
  return {
    title: seoTitle ? { absolute: seoTitle } : title,
    // Una chiave presente, anche vuota, toglierebbe la descrizione del layout
    ...(description && { description }),
    alternates: {
      canonical: uri,
      languages: { ...languages, "x-default": languages[routing.defaultLocale] ?? uri },
    },
    openGraph: article
      ? {
          ...shared,
          type: "article",
          publishedTime: new Date(`${article.published}Z`).toISOString(),
          modifiedTime: new Date(`${article.modified}Z`).toISOString(),
        }
      : { ...shared, type: "website" },
  };
}

/**
 * Gli `@id` dei dati strutturati: l'organizzazione e il sito, che una pagina cita invece di ripeterli (`publisher`,
 * `author`). Interi con l'indirizzo del sito, o percorsi
 */
export function structuredIds(url: string | null) {
  const home = url ? new URL("/", url).href : "/";
  return { organization: `${home}#organization`, website: `${home}#website` };
}
