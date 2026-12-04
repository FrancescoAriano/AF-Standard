import { z } from "zod";

import formsJson from "../../config/forms.json";
import redirectsJson from "../../config/redirects.json";

// I JSON di `config/`: la struttura del sito, senza testi (D2). Ognuno ha il suo schema ed è letto all'import, quindi un
// file sbagliato ferma build e test, mai una pagina in produzione

/** I tetti di `submitForm` (§14 di `../AF-Console/docs/frontend.md`): campi per messaggio, caratteri per valore */
const MAX_FIELDS = 50;
const MAX_LENGTH = 5000;

/**
 * Il nome di un campo, di una scelta o di un'email: è una chiave dei testi e il `name` dell'input, quindi camelCase
 * senza `_`, e non incontra mai il campo trappola (`TRAP` di `form-schema.ts`)
 */
const name = z.string().regex(/^[a-z][a-zA-Z0-9]*$/, "camelCase, senza spazi né _");

const base = {
  name,
  required: z.boolean().default(false),
  // `autocomplete` dell'input, per tastiere e gestori di password: `name`, `email`, `tel`…
  autocomplete: z
    .string()
    .regex(/^[a-z0-9 -]+$/)
    .optional(),
};

/** Un campo, coi tipi dell'input HTML che il modulo sa rendere: ogni tipo ha solo le sue chiavi */
const field = z.discriminatedUnion("type", [
  z.strictObject({
    ...base,
    type: z.enum(["text", "email", "tel", "url", "textarea"]),
    maxLength: z.int().min(1).max(MAX_LENGTH).default(MAX_LENGTH),
  }),
  z.strictObject({ ...base, type: z.enum(["number", "date"]) }),
  z.strictObject({
    ...base,
    type: z.literal("select"),
    options: z
      .array(name)
      .min(1)
      .refine((options) => new Set(options).size === options.length, "le scelte si ripetono"),
  }),
  z.strictObject({ name, required: base.required, type: z.literal("checkbox") }),
]);

/** Un'email del modulo: un avviso a indirizzi fissi, o una conferma all'indirizzo che il visitatore scrive in un campo */
const email = z.union([
  z.strictObject({ to: z.array(z.email()).min(1) }),
  z.strictObject({ toField: name }),
]);

const form = z
  .strictObject({
    fields: z.array(field).min(1).max(MAX_FIELDS),
    emails: z.record(name, email).default({}),
  })
  .check(({ value, issues }) => {
    const names = value.fields.map((field) => field.name);
    names.forEach((name, index) => {
      if (names.indexOf(name) !== index) {
        issues.push({ code: "custom", message: `il campo «${name}» si ripete`, input: name, path: ["fields", index] });
      }
    });
    for (const [key, email] of Object.entries(value.emails)) {
      if (!("toField" in email)) continue;
      // Una conferma parte sempre, quindi il suo indirizzo è un campo email obbligatorio
      const target = value.fields.find((field) => field.name === email.toField);
      if (target?.type !== "email" || !target.required) {
        const message = `«${email.toField}» non è un campo email obbligatorio del modulo`;
        issues.push({ code: "custom", message, input: email, path: ["emails", key] });
      }
    }
  });

/** `config/forms.json`: i moduli per slug, quello di Moduli → Gestione del CMS (D2) */
export const formsSchema = z.record(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), form);

/** Un indirizzo del sito: inizia con una sola barra, perché `//host` per il browser è un altro sito */
const sitePath = z.string().regex(/^\/(?!\/)/, "un percorso che inizia con una sola /");

/**
 * `config/redirects.json`: il formato di `redirects()` di Next, 308 se `permanent` e 307 se no (D2). Le partenze
 * finiscono con la barra, come ogni indirizzo del sito: Next le confronta per intero, e quella senza barra il proxy la
 * aggiunge. Una partenza vale una volta sola, maiuscole comprese, e seguire le destinazioni non riporta mai a una
 * partenza già vista
 */
export const redirectsSchema = z
  .array(
    z.strictObject({
      source: sitePath.endsWith("/"),
      destination: z.union([sitePath, z.url({ protocol: /^https$/ })]),
      permanent: z.boolean(),
    }),
  )
  .max(1024)
  .check(({ value, issues }) => {
    // ponytail: i giri si cercano solo fra indirizzi scritti uguali, senza espandere i parametri come `:slug`
    const next = new Map(value.map(({ source, destination }) => [source.toLowerCase(), destination.toLowerCase()]));
    value.forEach(({ source }, index) => {
      const key = source.toLowerCase();
      if (value.findIndex((other) => other.source.toLowerCase() === key) !== index) {
        issues.push({ code: "custom", message: `la partenza «${source}» si ripete`, input: source, path: [index] });
        return;
      }
      const seen = new Set([key]);
      for (let to = next.get(key); to !== undefined && next.has(to); to = next.get(to)) {
        if (seen.has(to)) {
          const message = `da «${source}» i redirect girano in tondo`;
          issues.push({ code: "custom", message, input: source, path: [index] });
          break;
        }
        seen.add(to);
      }
    });
  });

function parse<Schema extends z.ZodType>(file: string, schema: Schema, data: unknown): z.output<Schema> {
  const result = schema.safeParse(data);
  if (!result.success) throw new Error(`config/${file} non è valido:\n${z.prettifyError(result.error)}`);
  return result.data;
}

export const forms = parse("forms.json", formsSchema, formsJson);

/** Letti da `redirects()` in `next.config.ts`: un file sbagliato ferma anche la build */
export const redirects = parse("redirects.json", redirectsSchema, redirectsJson);

/** Lo slug di un modulo: `<SiteForm form="contatti" />` non compila con un modulo che `forms.json` non ha */
export type FormSlug = keyof typeof formsJson;

export type FormField = z.output<typeof field>;

/** Un modulo arrivato dal browser */
export function isFormSlug(slug: string): slug is FormSlug {
  return Object.hasOwn(forms, slug);
}
