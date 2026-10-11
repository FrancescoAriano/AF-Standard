import * as z from "zod/mini";

import type { FormField } from "./config";

// Lo schema dei valori di un modulo, lo stesso nel server e nel browser (D8). Va nel bundle del browser, quindi Zod mini
// importato a namespace, che pesa poco, e da `config.ts` solo tipi: `forms.json`, con le sue email, resta sul server

/** Il campo trappola: lo compila solo un bot. I nomi dei campi di `forms.json` non hanno `_`, quindi non lo incontrano */
export const TRAP = "website_url";

/**
 * Il campo del tempo di compilazione: i millisecondi fra la comparsa del modulo e l'invio, che scrive il browser. Vuoto
 * è un invio senza JavaScript; sotto `MIN_ELAPSED`, o senza il campo, è un bot
 */
export const ELAPSED = "form_elapsed";
export const MIN_ELAPSED = 1000;

/** Un campo per lo schema: la definizione di `forms.json`, con gli errori già scritti nella lingua del visitatore */
export type SchemaField = FormField & { errors: { required: string; invalid?: string; tooLong?: string } };

/** I valori validati: testi senza spazi intorno, una spunta come `true`, un campo vuoto come `undefined` */
export type Values = Record<string, string | boolean | undefined>;

/** Ciò che `sendForm` restituisce al form: gli errori e i valori tornano al form, anche senza JavaScript */
export type FormState =
  | { status: "idle" }
  | { status: "invalid"; errors: Record<string, string>; values: Record<string, string> }
  | { status: "failed"; values: Record<string, string> }
  | { status: "sent" };

/** I valori grezzi, uno per campo: ciò che il visitatore ha scritto, `"on"` per una spunta, `""` se manca */
export function formValues(fields: FormField[], formData: FormData): Record<string, string> {
  return Object.fromEntries(
    fields.map(({ name }) => {
      const value = formData.get(name);
      return [name, typeof value === "string" ? value : ""];
    }),
  );
}

const TEL = /^\+?[\d\s()./-]{6,}$/;
// Un numero come lo scrive `<input type="number">`, col punto
const NUMBER = /^-?\d+(\.\d+)?$/;

/** Lo schema di un campo pieno, coi controlli del suo tipo */
function filled(field: Exclude<SchemaField, { type: "checkbox" }>) {
  const { required, invalid = required, tooLong = invalid } = field.errors;
  // Un valore che manca, troppo lungo o che non ha la forma del tipo
  const error = (issue: { code?: string; input?: unknown }) =>
    issue.input === undefined ? required : issue.code === "too_big" ? tooLong : invalid;

  switch (field.type) {
    case "select":
      return z.enum(field.options, { error });
    case "number":
      return z.string({ error }).check(z.regex(NUMBER, { error }));
    case "date":
      return z.iso.date({ error });
    case "email":
      return z.email({ error }).check(z.maxLength(field.maxLength, { error }));
    case "url":
      return z.url({ protocol: /^https?$/, error }).check(z.maxLength(field.maxLength, { error }));
    case "tel":
      return z.string({ error }).check(z.regex(TEL, { error }), z.maxLength(field.maxLength, { error }));
    default:
      return z.string({ error }).check(z.maxLength(field.maxLength, { error }));
  }
}

function fieldSchema(field: SchemaField) {
  if (field.type === "checkbox") {
    const checked = z.pipe(z.string(), z.transform((value) => value === "on"));
    return field.required ? checked.check(z.refine((value) => value, { error: field.errors.required })) : checked;
  }
  // Senza spazi intorno e con gli a capo di Windows ridotti a `\n`, come li conta `maxlength`; vuoto vale come assente
  const text = z.pipe(z.string(), z.transform((value) => value.replaceAll("\r\n", "\n").trim() || undefined));
  return z.pipe(text, field.required ? filled(field) : z.optional(filled(field)));
}

/** Lo schema dei valori grezzi di `formValues()` */
export function valuesSchema(fields: SchemaField[]) {
  return z.object(Object.fromEntries(fields.map((field) => [field.name, fieldSchema(field)])));
}

/** Il primo errore di ogni campo, per nome */
export function fieldErrors({ issues }: { issues: { path: PropertyKey[]; message: string }[] }): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const { path, message } of issues) errors[String(path[0])] ??= message;
  return errors;
}
