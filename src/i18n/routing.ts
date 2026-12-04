import type { Locale } from "next-intl";
import { defineRouting } from "next-intl/routing";

// Gli indirizzi sono quelli del CMS (D7): la lingua predefinita senza prefisso, nessun cookie, e la lingua è sempre
// quella dell'indirizzo. Gli hreflang vengono dalle traduzioni del nodo, non dall'header `Link` di next-intl
export const routing = defineRouting({
  locales: ["it", "en"],
  defaultLocale: "it",
  localePrefix: "as-needed",
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
});

/** La home di una lingua: `/` per la predefinita, `/{lingua}/` per le altre (§8 di `../AF-Console/docs/frontend.md`) */
export function homePath(locale: Locale): string {
  return locale === routing.defaultLocale ? "/" : `/${locale}/`;
}

/** L'indirizzo del CMS dai segmenti della rotta: `uriOf("en", ["blog", "new-office"])` è `/en/blog/new-office/` */
export function uriOf(locale: Locale, segments: string[] = []): string {
  return homePath(locale) + segments.map((segment) => `${segment}/`).join("");
}

/** La lingua di un indirizzo del CMS: quella del prefisso, o la predefinita */
export function localeOf(uri: string): Locale {
  return (
    routing.locales.find((locale) => locale !== routing.defaultLocale && uri.startsWith(`/${locale}/`)) ??
    routing.defaultLocale
  );
}

/** L'indirizzo padre, senza l'ultimo segmento e mai sopra la home: `/en/blog/` per `/en/blog/new-office/` */
export function parentOf(uri: string): string {
  const home = homePath(localeOf(uri));
  return uri === home ? home : uri.slice(0, uri.slice(0, -1).lastIndexOf("/") + 1);
}
