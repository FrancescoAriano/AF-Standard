import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import type { FormSlug } from "@/lib/config";
import { sendForm } from "@/lib/form-action";
import { formTexts, schemaFields } from "@/lib/forms";

import { FormFields } from "./form-fields";

/**
 * Un modulo di `config/forms.json`, nella lingua della pagina (D8): `<SiteForm form="contatti" />`. Prepara sul server
 * campi, etichette ed errori, e lega modulo e lingua a `sendForm`: al browser non arrivano le email del modulo
 */
export async function SiteForm({ form }: { form: FormSlug }) {
  const locale = await getLocale();
  const [t, fields, navigation] = await Promise.all([
    formTexts(form, locale),
    schemaFields(form, locale),
    getTranslations("navigation.footer"),
  ]);

  return (
    <section className="grid content-start gap-8">
      <h2 className="text-2xl">{t.form("title")}</h2>
      <FormFields
        action={sendForm.bind(null, form, locale)}
        fields={fields.map((field) => ({
          ...field,
          label: t.labels.rich(field.name, {
            // L'informativa si apre in una scheda nuova, così il modulo tiene ciò che il visitatore ha scritto
            privacy: (chunks) => (
              <Link href={navigation("privacy.href")} target="_blank" className="underline underline-offset-4">
                {chunks}
                <span className="sr-only"> ({t.common("newTab")})</span>
              </Link>
            ),
          }),
          choices:
            field.type === "select"
              ? field.options.map((value) => ({ value, label: t.options(field.name)(value) }))
              : [],
        }))}
        texts={{
          submit: t.form("submit"),
          sent: t.form("sent"),
          sending: t.common("sending"),
          failed: t.common("failed"),
          optional: t.common("optional"),
          choose: t.common("choose"),
          trap: t.common("trap"),
        }}
      />
    </section>
  );
}
