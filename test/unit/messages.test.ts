import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";
import { z } from "zod";

import { routing } from "@/i18n/routing";
import { forms } from "@/lib/config";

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

const linkSchema = z.object({ label: z.string().min(1), href: z.string() });
const linksSchema = z.record(z.string(), linkSchema);
const hrefsSchema = z.object({
  navigation: z.record(z.string(), linksSchema),
  archive: z.object({ filters: linksSchema }),
  footer: z.object({ invite: linkSchema }),
});

/** I testi dei moduli, con le chiavi che vengono da `config/forms.json` */
const formsTextsSchema = z.object({
  forms: z.record(
    z.string(),
    z.object({
      title: z.string().min(1),
      submit: z.string().min(1),
      sent: z.string().min(1),
      fields: z.record(z.string(), z.string().min(1)),
      options: z.record(z.string(), z.record(z.string(), z.string().min(1))).default({}),
      emails: z.record(z.string(), z.object({ subject: z.string().min(1), text: z.string().min(1) })),
    }),
  ),
});

const sorted = (values: string[]) => values.toSorted();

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

  it.each(routing.locales)("gli href del menu, dei filtri e dell'invito di %s sono della sua lingua", (locale) => {
    const { navigation, archive, footer } = hrefsSchema.parse(messages.get(locale));
    const hrefs = [...Object.values(navigation), archive.filters, { invite: footer.invite }].flatMap((links) =>
      Object.values(links).map(({ href }) => href),
    );
    expect(hrefs.filter((href) => !isHref(href, locale))).toEqual([]);
  });

  it.each(routing.locales)("%s ha un testo per ogni modulo, campo, scelta ed email di forms.json", (locale) => {
    const texts = formsTextsSchema.parse(messages.get(locale)).forms;
    expect(sorted(Object.keys(texts))).toEqual(sorted(Object.keys(forms)));
    for (const [slug, { fields, emails }] of Object.entries(forms)) {
      const own = texts[slug];
      expect(sorted(Object.keys(own.fields)), slug).toEqual(sorted(fields.map(({ name }) => name)));
      const options = fields.flatMap((field) => (field.type === "select" ? [[field.name, field.options] as const] : []));
      expect(sorted(Object.keys(own.options)), slug).toEqual(sorted(options.map(([name]) => name)));
      for (const [name, values] of options) expect(sorted(Object.keys(own.options[name])), name).toEqual(sorted(values));
      expect(sorted(Object.keys(own.emails)), slug).toEqual(sorted(Object.keys(emails)));
    }
  });

  it.each(routing.locales)("%s ha l'informativa del piede, se un'etichetta di un modulo la cita", (locale) => {
    const message = messages.get(locale);
    const labels = Object.values(formsTextsSchema.parse(message).forms).flatMap(({ fields }) => Object.values(fields));
    if (!labels.some((label) => label.includes("<privacy>"))) return;
    // `site-form.tsx` porta il tag `<privacy>` a `navigation.footer.privacy`
    expect(hrefsSchema.parse(message).navigation.footer?.privacy).toBeDefined();
  });

  it("nella lingua predefinita le etichette di un modulo non si ripetono, e stanno nei 200 caratteri di submitForm", () => {
    for (const [slug, { fields }] of Object.entries(formsTextsSchema.parse(messages.get(routing.defaultLocale)).forms)) {
      const labels = Object.values(fields).map((label) => label.replaceAll(/<\/?\w+>/g, ""));
      expect(new Set(labels).size, slug).toBe(labels.length);
      expect(labels.filter((label) => label.length > 200), slug).toEqual([]);
    }
  });

  it.each(routing.locales)("%s non ha un apostrofo dritto prima di un tag, che per l'ICU lo renderebbe testo", (locale) => {
    expect(readFileSync(`messages/${locale}.json`, "utf8")).not.toMatch(/'</);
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
