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

type Email = { to: string | string[]; replyTo?: string; subject: string; text: string; html: string };

/** I colori di D10 (`globals.css`): un'email non legge il CSS del sito, e i client tengono solo gli stili in linea */
const INK = "#171717";
const MUTED = "#525252";
const ACCENT = "#b45309";
const PAPER = "#f5f5f4";
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

/** Un testo del visitatore o dei messaggi dentro l'HTML: niente tag, e gli a capo restano */
function escape(text: string): string {
  return text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`).replace(/\r?\n/g, "<br>");
}

/**
 * Il corpo HTML di un'email, accanto a quello di testo, che resta per i client senza HTML: l'oggetto come titolo sotto
 * una riga d'accento, il testo dei messaggi e, in un avviso, i campi del modulo con etichetta e valore. Tabelle e stili
 * in linea, come li legge ogni client di posta
 */
export function emailHtml(lang: string, subject: string, text: string, rows: { label: string; value: string }[] = []) {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((paragraph) => `<p style="margin:0 0 16px">${escape(paragraph)}</p>`)
    .join("");
  const table = rows
    .map(
      ({ label, value }) =>
        `<tr><td style="padding:12px 0;border-top:1px solid #e7e5e4">` +
        `<div style="font-size:12px;letter-spacing:0.1em;text-transform:uppercase;color:${MUTED}">${escape(label)}</div>` +
        `<div style="margin-top:4px">${escape(value)}</div></td></tr>`,
    )
    .join("");
  return (
    `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light">` +
    `<title>${escape(subject)}</title></head>` +
    `<body style="margin:0;padding:32px 16px;background:${PAPER}">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;` +
    `background:#ffffff;border-top:4px solid ${ACCENT}">` +
    `<tr><td style="padding:32px;font-family:${FONT};font-size:16px;line-height:1.5;color:${INK}">` +
    `<h1 style="margin:0 0 24px;font-size:22px;line-height:1.3;font-weight:600">${escape(subject)}</h1>` +
    paragraphs +
    (table && `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${table}</table>`) +
    `</td></tr></table></body></html>`
  );
}

/**
 * Le email del modulo, tutte insieme: se una non parte, lancia (D8). Un avviso va agli indirizzi fissi, nella lingua
 * predefinita, con etichette e valori e il `Reply-To` del visitatore; una conferma va all'indirizzo che il visitatore
 * ha scritto, nella sua lingua e col solo suo testo, così il modulo non manda un testo qualunque a un indirizzo
 * qualunque. Ognuna in testo e in HTML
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
  const rows = fields.flatMap(({ label, value }) => (value === null ? [] : [{ label, value }]));
  const lines = rows.map(({ label, value }) => `${label}: ${value}`);

  const emails = Object.entries(forms[form].emails).flatMap(([name, email]): Email[] => {
    if ("to" in email) {
      const t = site.email(name);
      const [subject, text] = [t("subject"), t("text")];
      return [
        {
          to: email.to,
          replyTo,
          subject,
          text: `${text}\n\n${lines.join("\n")}`,
          html: emailHtml(routing.defaultLocale, subject, text, rows),
        },
      ];
    }
    const t = own.email(name);
    const to = address(email.toField);
    const [subject, text] = [t("subject"), t("text")];
    return to ? [{ to, subject, text, html: emailHtml(locale, subject, text) }] : [];
  });
  await Promise.all(emails.map(send));
}

/**
 * Quanto si aspetta l'SMTP, in millisecondi: la connessione, il suo saluto e il silenzio a metà invio. Senza, nodemailer
 * aspetterebbe minuti, e il visitatore il modulo
 */
const SMTP_TIMEOUTS = { connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000 };

async function send(email: Email): Promise<void> {
  const mail = mailEnv();
  if (mail) {
    await createTransport({ url: mail.SMTP_URL, ...SMTP_TIMEOUTS }).sendMail({ from: mail.MAIL_FROM, ...email });
    return;
  }
  // Fuori produzione, senza SMTP_URL, l'email resta in console: in produzione `validateEnv()` vuole l'SMTP
  const { to, replyTo, subject, text } = email;
  const head = [`A: ${[to].flat().join(", ")}`, replyTo && `Rispondi a: ${replyTo}`, `Oggetto: ${subject}`];
  console.info(`${head.filter(Boolean).join("\n")}\n\n${text}`);
}
