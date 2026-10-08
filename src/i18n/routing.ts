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

/** La home di una lingua: `/` per la predefinita, `/{lingua}/` per le altre (§8 di `../HelloCMS/docs/frontend.md`) */
export function homePath(locale: Locale): string {
  return locale === routing.defaultLocale ? "/" : `/${locale}/`;
}
