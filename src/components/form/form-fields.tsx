"use client";

import {
  type FormEvent,
  type ReactNode,
  startTransition,
  useActionState,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import { FillButton } from "@/components/fill-button";
import {
  ELAPSED,
  fieldErrors,
  type FormState,
  formValues,
  type SchemaField,
  TRAP,
  valuesSchema,
} from "@/lib/form-schema";

type Field = SchemaField & {
  /** L'etichetta, anche con un link come quello del consenso */
  label: ReactNode;
  /** Le scelte di una selezione, col loro testo */
  choices: { value: string; label: string }[];
};

type Props = {
  fields: Field[];
  /** `sendForm`, legato a modulo e lingua */
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  texts: Record<"submit" | "sent" | "sending" | "failed" | "optional" | "choose" | "trap", string>;
};

// Il fondo della pagina e non trasparente: in scuro, su Windows, l'elenco di un `<select>` resterebbe chiaro su chiaro
const control = "w-full rounded border border-current/60 bg-background px-3 py-2 aria-invalid:border-accent";

/**
 * Il modulo nel browser, come i form di shadcn (D8): senza i fumetti del browser (`noValidate`), con lo schema del
 * server all'invio e poi a ogni modifica, l'errore sotto il suo campo e il focus sul primo. Senza JavaScript il form
 * va al server, che rimanda errori e valori nello stesso posto. Dopo l'invio la conferma prende il posto del form
 */
export function FormFields(props: Props) {
  // Tornando alla pagina dopo un invio il modulo riparte vuoto: Next la tiene nascosta (Activity, D5), e una chiave
  // nuova lo rimonta
  const [round, setRound] = useState(0);
  const reset = useCallback(() => setRound((round) => round + 1), []);
  return <Form key={round} {...props} reset={reset} />;
}

function Form({ fields, action, texts, reset }: Props & { reset: () => void }) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" });
  // Gli errori trovati nel browser: `null` finché il visitatore non prova a inviare, e dopo un invio che li passa
  const [errors, setErrors] = useState<Record<string, string> | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const sent = useRef<HTMLParagraphElement>(null);
  // Quando il modulo è comparso: anche quando Activity rimostra la pagina, che rifà gli effetti
  const shown = useRef(0);
  const id = useId();
  const schema = useMemo(() => valuesSchema(fields), [fields]);

  function validate(element: HTMLFormElement): Record<string, string> {
    const result = schema.safeParse(formValues(fields, new FormData(element)));
    return result.success ? {} : fieldErrors(result.error);
  }

  function focusError() {
    form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }

  useEffect(() => {
    shown.current = Date.now();
  }, []);

  // Dopo la risposta del server: il primo campo da correggere, o la conferma
  useEffect(() => {
    if (state.status === "invalid") focusError();
    if (state.status === "sent") sent.current?.focus();
  }, [state]);

  // La conferma è di passaggio: quando Next nasconde la pagina, il modulo riparte (D5)
  useLayoutEffect(() => {
    if (state.status === "sent") return reset;
  }, [state.status, reset]);

  function submit(event: FormEvent<HTMLFormElement>) {
    // Il form parte da qui e non dall'`action` di React, che dopo l'invio lo svuoterebbe: se le email non partono, ciò
    // che il visitatore ha scritto resta
    event.preventDefault();
    if (pending) return;
    const found = validate(event.currentTarget);
    if (Object.keys(found).length) {
      flushSync(() => setErrors(found));
      focusError();
      return;
    }
    setErrors(null);
    const formData = new FormData(event.currentTarget);
    formData.set(ELAPSED, String(Date.now() - shown.current));
    startTransition(() => formAction(formData));
  }

  if (state.status === "sent") {
    return (
      <p ref={sent} tabIndex={-1} role="status" className="text-lg outline-none">
        {texts.sent}
      </p>
    );
  }

  const visible = errors ?? (state.status === "invalid" ? state.errors : {});
  // Senza JavaScript la pagina torna dal server, e i valori con lei
  const values = state.status === "invalid" || state.status === "failed" ? state.values : {};

  return (
    <form
      ref={form}
      action={formAction}
      noValidate
      onSubmit={submit}
      onChange={(event) => {
        // Dopo il primo invio, ogni modifica ricalcola gli errori
        if (errors !== null || state.status === "invalid") setErrors(validate(event.currentTarget));
      }}
      className="grid gap-6"
    >
      {fields.map((field) => {
        const fieldId = `${id}-${field.name}`;
        const error = visible[field.name];
        const props = {
          id: fieldId,
          name: field.name,
          required: field.required,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": error ? `${fieldId}-error` : undefined,
        };
        const label = (
          <label htmlFor={fieldId}>
            {field.label}
            {!field.required && <span className="text-sm"> ({texts.optional})</span>}
          </label>
        );

        return (
          <div key={field.name} className="grid gap-2">
            {field.type === "checkbox" ? (
              <div className="flex items-start gap-3">
                <input
                  {...props}
                  type="checkbox"
                  defaultChecked={values[field.name] === "on"}
                  className="mt-1 size-4 shrink-0 accent-accent"
                />
                {label}
              </div>
            ) : (
              <>
                {label}
                {field.type === "textarea" ? (
                  <textarea
                    {...props}
                    rows={6}
                    maxLength={field.maxLength}
                    defaultValue={values[field.name]}
                    className={control}
                  />
                ) : field.type === "select" ? (
                  <select {...props} defaultValue={values[field.name] ?? ""} className={control}>
                    <option value="">{texts.choose}</option>
                    {field.choices.map(({ value, label }) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    {...props}
                    type={field.type}
                    maxLength={"maxLength" in field ? field.maxLength : undefined}
                    autoComplete={field.autocomplete}
                    defaultValue={values[field.name]}
                    className={control}
                  />
                )}
              </>
            )}
            {error && (
              <p id={`${fieldId}-error`} className="text-sm text-accent">
                {error}
              </p>
            )}
          </div>
        );
      })}

      {/* Il campo trappola: fuori dalla vista, dalla tastiera e dai lettori di schermo, lo compila solo un bot */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor={`${id}-${TRAP}`}>{texts.trap}</label>
        <input id={`${id}-${TRAP}`} name={TRAP} tabIndex={-1} autoComplete="off" />
      </div>
      {/* Il tempo di compilazione, che il browser scrive all'invio: senza JavaScript resta vuoto, e il server lo accetta */}
      <input type="hidden" name={ELAPSED} defaultValue="" />

      {state.status === "failed" && (
        <p role="alert" className="text-accent">
          {texts.failed}
        </p>
      )}
      <FillButton type="submit" aria-disabled={pending} className="justify-self-start px-6 py-3">
        {pending ? texts.sending : texts.submit}
      </FillButton>
    </form>
  );
}
