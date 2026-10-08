"use server";

import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";

import { isFormSlug } from "./config";
import { usesCms } from "./env";
import { fieldErrors, type FormState, formValues, TRAP, valuesSchema } from "./form-schema";
import { schemaFields, sendEmails, submissionFields } from "./forms";
import { hellocmsMutation } from "./hellocms";
import { SUBMIT_FORM, type SubmitFormMutation } from "./query";

/**
 * L'invio di ogni modulo (D8), che `SiteForm` lega a modulo e lingua. Tutto arriva dal browser, e si controlla in
 * quest'ordine: modulo e lingua; il campo trappola; i valori, con gli errori accanto ai campi; poi le email, e solo se
 * sono partite tutte il messaggio va al CMS. Senza CMS il messaggio sono le email
 */
export async function sendForm(form: string, locale: string, _state: FormState, formData: FormData): Promise<FormState> {
  if (!isFormSlug(form) || !hasLocale(routing.locales, locale)) throw new Error(`Modulo «${form}» in «${locale}»`);

  // Un bot: risponde come a un invio riuscito, e non manda niente
  if (formData.get(TRAP)) return { status: "sent" };

  const fields = await schemaFields(form, locale);
  const values = formValues(fields, formData);
  const result = valuesSchema(fields).safeParse(values);
  if (!result.success) return { status: "invalid", errors: fieldErrors(result.error), values };

  const submission = await submissionFields(form, result.data);
  try {
    await sendEmails(form, locale, result.data, submission);
  } catch (error) {
    console.error(`Le email del modulo «${form}» non sono partite`, error);
    return { status: "failed", values };
  }

  if (usesCms()) {
    try {
      await hellocmsMutation<SubmitFormMutation>(SUBMIT_FORM, { form, locale, fields: submission });
    } catch (error) {
      // Il messaggio è già arrivato a chi lo legge, con l'avviso: il visitatore vede la conferma
      console.error(`Il messaggio del modulo «${form}» non è arrivato al CMS`, error);
    }
  }
  return { status: "sent" };
}
