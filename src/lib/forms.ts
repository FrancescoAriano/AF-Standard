import "server-only";

import { createTranslator, type Locale } from "next-intl";
import { getMessages } from "next-intl/server";
import { createTransport } from "nodemailer";

import { routing } from "@/i18n/routing";

import { type FormField, forms, type FormSlug } from "./config";
import { mailEnv } from "./env";
import type { SchemaField, Values } from "./form-schema";

// I moduli sul server (D8): i loro testi, i campi per `submitForm` e le email. L'ordine dell'invio sta in `sendForm`

/** I testi di un modulo in `messages/` (`forms.{slug}`), con le chiavi che vengono da `forms.json` */
type FormTexts = {
  title: string;
  submit: string;
  sent: string;
  fields: Record<string, string>;
  options?: Record<string, Record<string, string>>;
  emails: Record<string, { subject: string; text: string }>;
};

/**
 * I testi di un modulo in una lingua: i suoi e quelli comuni di `form`. Campi, scelte ed email hanno nomi che vengono
 * da `forms.json`, quindi un traduttore a testa: i tipi di next-intl seguono una sola parte variabile per chiave. Un
 * testo che manca lo trova `test/unit/messages.test.ts`
 */
export async function formTexts(form: FormSlug, locale: Locale) {
  const messages = await getMessages({ locale });
  const texts: FormTexts = messages.forms[form];
  return {
    form: createTranslator({ locale, messages: texts }),
    common: createTranslator({ locale, messages, namespace: "form" }),
    /** Le etichette per nome del campo: quella del consenso ha il tag `<privacy>`, il link all'informativa */
    labels: createTranslator({ locale, messages: texts.fields }),
    options: (field: string) => createTranslator({ locale, messages: texts.options?.[field] ?? {} }),
    email: (name: string) => createTranslator({ locale, messages: texts.emails[name] }),
  };
}

type Texts = Awaited<ReturnType<typeof formTexts>>;

/** Un campo di un messaggio, come lo vuole `submitForm` */
type SubmissionField = { label: string; value: string | null; type: string };

/** I tipi con una forma da rispettare, ognuno col suo errore in `form.errors` */
const FORMATS = ["email", "tel", "url", "number", "date"] as const;

/** I campi del modulo con gli errori nella lingua del visitatore: lo schema dei valori di server e browser */
export async function schemaFields(form: FormSlug, locale: Locale): Promise<SchemaField[]> {
  const { common: t } = await formTexts(form, locale);
  return forms[form].fields.map((field) => {
    const format = FORMATS.find((type) => type === field.type);
    const required = field.type === "checkbox" || field.type === "select" ? field.type : "required";
    const errors = {
      required: t(`errors.${required}`),
      invalid: format && t(`errors.${format}`),
      tooLong: "maxLength" in field ? t("errors.tooLong", { max: field.maxLength }) : undefined,
    };
    return { ...field, errors };
  });
}

/** Il valore per il CMS e l'avviso: una scelta col suo testo, una spunta come «Sì», un campo vuoto come `null` */
function submissionValue(t: Texts, field: FormField, value: Values[string]): string | null {
  if (typeof value === "boolean") return value ? t.common("yes") : null;
  if (field.type === "select" && value) return t.options(field.name)(value);
  return value ?? null;
}

/**
 * I campi di un messaggio per `submitForm` e per l'avviso, nell'ordine del form, con etichette e scelte nella lingua
 * predefinita, perché li legge il cliente. L'etichetta è in testo semplice, senza il link del consenso
 */
export async function submissionFields(form: FormSlug, values: Values): Promise<SubmissionField[]> {
  const t = await formTexts(form, routing.defaultLocale);
  return forms[form].fields.map((field) => ({
    label: t.labels.markup(field.name, { privacy: (chunks) => chunks }),
    value: submissionValue(t, field, values[field.name]),
    type: field.type,
  }));
}

type Email = { to: string | string[]; replyTo?: string; subject: string; text: string };

/**
 * Le email del modulo, tutte insieme: se una non parte, lancia (D8). Un avviso va agli indirizzi fissi, nella lingua
 * predefinita, con etichette e valori e il `Reply-To` del visitatore; una conferma va all'indirizzo che il visitatore
 * ha scritto, nella sua lingua e col solo suo testo, così il modulo non manda un testo qualunque a un indirizzo qualunque
 */
export async function sendEmails(
  form: FormSlug,
  locale: Locale,
  values: Values,
  fields: SubmissionField[],
): Promise<void> {
  const [own, site] = await Promise.all([formTexts(form, locale), formTexts(form, routing.defaultLocale)]);
  const address = (name: string) => {
    const value = values[name];
    return typeof value === "string" ? value : undefined;
  };
  const replyTo = forms[form].fields
    .filter(({ type }) => type === "email")
    .map(({ name }) => address(name))
    .find(Boolean);
  const lines = fields.flatMap(({ label, value }) => (value === null ? [] : [`${label}: ${value}`]));

  const emails = Object.entries(forms[form].emails).flatMap(([name, email]): Email[] => {
    if ("to" in email) {
      const t = site.email(name);
      return [{ to: email.to, replyTo, subject: t("subject"), text: `${t("text")}\n\n${lines.join("\n")}` }];
    }
    const t = own.email(name);
    const to = address(email.toField);
    return to ? [{ to, subject: t("subject"), text: t("text") }] : [];
  });
  await Promise.all(emails.map(send));
}

async function send(email: Email): Promise<void> {
  const mail = mailEnv();
  if (mail) {
    await createTransport(mail.SMTP_URL).sendMail({ from: mail.MAIL_FROM, ...email });
    return;
  }
  // Fuori produzione, senza SMTP_URL, l'email resta in console: in produzione `validateEnv()` vuole l'SMTP
  const { to, replyTo, subject, text } = email;
  const head = [`A: ${[to].flat().join(", ")}`, replyTo && `Rispondi a: ${replyTo}`, `Oggetto: ${subject}`];
  console.info(`${head.filter(Boolean).join("\n")}\n\n${text}`);
}
