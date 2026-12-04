import { Plus } from "lucide-react";

import { Accordion } from "./accordion";

type Props = {
  title: string | null;
  items: { question: string; answer: string }[];
};

/**
 * Le domande frequenti: `<details>` nativi con lo stesso `name`, quindi una risposta aperta alla volta, senza
 * JavaScript, con la tastiera e col «trova» del browser, che apre la risposta dove trova il testo. La risposta si apre
 * scendendo (`accordion` di `globals.css`) e si chiude risalendo, anche in Safari (`Accordion`); di colpo con «riduci
 * movimento»
 */
export function Faq({ title, items }: Props) {
  return (
    <section className="grid gap-8 lg:grid-cols-[1fr_2fr]">
      {title && <h2 className="text-2xl text-balance">{title}</h2>}
      <Accordion className="border-t border-current/20 lg:col-start-2">
        {items.map(({ question, answer }) => (
          <details key={question} name="faq" className="group accordion border-b border-current/20">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg [&::-webkit-details-marker]:hidden">
              {question}
              <Plus
                aria-hidden="true"
                className="size-5 shrink-0 text-accent transition-transform duration-400 ease-out-quint group-[[open]:not([data-closing])]:rotate-45 motion-reduce:transition-none"
              />
            </summary>
            {/* La riga che scende (`accordion`): l'involucro, senza margini, si stringe fino a zero */}
            <div className="min-h-0">
              <p className="max-w-2xl pb-6 text-pretty">{answer}</p>
            </div>
          </details>
        ))}
      </Accordion>
    </section>
  );
}
