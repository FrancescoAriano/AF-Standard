import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";
import { z } from "zod";

import { routing } from "@/i18n/routing";

/** I messaggi come li legge next-intl, uno per lingua di `routing.ts` */
const messages = new Map(
  routing.locales.map((locale): [string, unknown] => [
    locale,
    JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")),
  ]),
);

/** Le chiavi di un oggetto di messaggi, foglie comprese: `site.error.title` */
function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key));
}

const linksSchema = z.record(z.string(), z.object({ label: z.string().min(1), href: z.string() }));
const hrefsSchema = z.object({
  navigation: z.record(z.string(), linksSchema),
  archive: z.object({ filters: linksSchema }),
});

/** Un percorso col prefisso della sua lingua e la barra finale, o un indirizzo `https://` intero (D2) */
function isHref(href: string, locale: string): boolean {
  if (href.startsWith("https://")) return URL.canParse(href);
  if (!href.startsWith("/") || href.startsWith("//") || !href.endsWith("/")) return false;
  const prefixed = routing.locales.find((other) => other !== routing.defaultLocale && href.startsWith(`/${other}/`));
  return locale === routing.defaultLocale ? !prefixed : prefixed === locale;
}

describe("messages/", () => {
  const defaults = keys(messages.get(routing.defaultLocale)).sort();

  it.each(routing.locales)("%s ha le stesse chiavi della lingua predefinita", (locale) => {
    expect(keys(messages.get(locale)).sort()).toEqual(defaults);
  });

  it.each(routing.locales)("gli href del menu e dei filtri di %s sono della sua lingua", (locale) => {
    const { navigation, archive } = hrefsSchema.parse(messages.get(locale));
    const hrefs = [...Object.values(navigation), archive.filters].flatMap((links) =>
      Object.values(links).map(({ href }) => href),
    );
    expect(hrefs.filter((href) => !isHref(href, locale))).toEqual([]);
  });

  it("riconosce un href sbagliato", () => {
    expect(isHref("/blog/", "it")).toBe(true);
    expect(isHref("https://example.com/", "en")).toBe(true);
    expect(isHref("/en/blog/", "it")).toBe(false);
    expect(isHref("/blog/", "en")).toBe(false);
    expect(isHref("/blog", "it")).toBe(false);
    expect(isHref("//example.com/", "it")).toBe(false);
    expect(isHref("http://example.com/", "it")).toBe(false);
  });
});
