"use server";

import { hasLocale } from "next-intl";
import { z } from "zod";

import { routing } from "@/i18n/routing";

import { isFormSlug } from "./config";
import { usesCms } from "./env";
import { ELAPSED, fieldErrors, type FormState, formValues, MIN_ELAPSED, TRAP, valuesSchema } from "./form-schema";
import { schemaFields, sendEmails, submissionFields } from "./forms";
import { afConsoleMutation } from "./af-console";
import { SUBMIT_FORM, type SubmitFormMutation } from "./query";

/** Di un errore dell'SMTP, ciò che si può scrivere nei log: il codice e il comando, mai gli indirizzi né i valori */
const smtpError = z.object({ code: z.string(), command: z.string(), responseCode: z.number() }).partial();

/**
 * L'invio di ogni modulo (D8), che `SiteForm` lega a modulo e lingua. Tutto arriva dal browser, e si controlla in
 * quest'ordine: modulo e lingua; il campo trappola e il tempo di compilazione; i valori, con gli errori accanto ai campi;
 * poi le email, e solo se sono partite tutte il messaggio va al CMS. Senza CMS il messaggio sono le email. Nei log va
 * solo ciò che non dice chi ha scritto
 */
export async function sendForm(form: string, locale: string, _state: FormState, formData: FormData): Promise<FormState> {
  if (!isFormSlug(form) || !hasLocale(routing.locales, locale)) throw new Error(`Modulo «${form}» in «${locale}»`);

  // Un bot: risponde come a un invio riuscito, e non manda niente. Lo è chi compila il campo trappola, chi invia senza
  // il campo del tempo, o prima di `MIN_ELAPSED` (un bot che esegue il JavaScript); vuoto è un browser senza JavaScript
  const elapsed = formData.get(ELAPSED);
  if (formData.get(TRAP) || elapsed === null || (elapsed !== "" && !(Number(elapsed) >= MIN_ELAPSED))) {
    return { status: "sent" };
  }

  const fields = await schemaFields(form, locale);
  const values = formValues(fields, formData);
  const result = valuesSchema(fields).safeParse(values);
  if (!result.success) return { status: "invalid", errors: fieldErrors(result.error), values };

  const submission = await submissionFields(form, result.data);
  try {
    await sendEmails(form, locale, result.data, submission);
  } catch (error) {
    // L'errore intero dell'SMTP ha gli indirizzi del visitatore, che nei log non vanno
    console.error(`Le email del modulo «${form}» non sono partite`, smtpError.safeParse(error).data ?? {});
    return { status: "failed", values };
  }

  if (usesCms()) {
    try {
      await afConsoleMutation<SubmitFormMutation>(SUBMIT_FORM, { form, locale, fields: submission });
    } catch (error) {
      // Il messaggio è già arrivato a chi lo legge, con l'avviso: il visitatore vede la conferma
      const reason = error instanceof Error ? error.message : "";
      console.error(`Il messaggio del modulo «${form}» non è arrivato al CMS`, reason);
    }
  }
  return { status: "sent" };
}
