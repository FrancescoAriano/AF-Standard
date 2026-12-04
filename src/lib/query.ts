// La mutation dei moduli (§14 di `../AF-Console/docs/frontend.md`). Non ha una rotta: la manda `sendForm`, da
// `form-action.ts`, e sta qui accanto, con le regole di ogni `query.ts` (D3)

/** Un messaggio di un modulo: i campi nell'ordine del form, con etichette e scelte nella lingua predefinita (D8) */
export const SUBMIT_FORM = `
  mutation SubmitForm($form: String!, $locale: String, $fields: [FormFieldInput!]!) {
    submitForm(form: $form, locale: $locale, fields: $fields) {
      databaseId
    }
  }
`;

export type SubmitFormMutation = { submitForm: { databaseId: string } };
