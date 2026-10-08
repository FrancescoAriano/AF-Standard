"use client";

import { type ComponentProps, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { ItemGrid } from "./item-grid";

type Item = ComponentProps<typeof ItemGrid>["items"][number];

type Props = {
  items: Item[];
  /** Il cursore della pagina dopo: `null` se non ce n'è */
  cursor: string | null;
  /** Una server action: la pagina dopo il cursore, e l'annuncio di cosa è arrivato per i lettori di schermo */
  loadAction: (cursor: string) => Promise<{ items: Item[]; cursor: string | null; status: string }>;
  /** Il bottone, e l'errore se la pagina dopo non arriva */
  labels: { more: string; error: string };
};

/**
 * Le schede con «Mostra altri»: la pagina dopo si aggiunge in fondo, il focus va alla prima scheda nuova e un lettore
 * di schermo sente quante ne sono arrivate. Senza JavaScript restano le prime, e il bottone non c'è
 */
export function ItemList({ items: first, cursor: firstCursor, loadAction, labels }: Props) {
  const [items, setItems] = useState(first);
  const [cursor, setCursor] = useState(firstCursor);
  const [status, setStatus] = useState({ text: "", error: false });
  const [pending, setPending] = useState(false);
  const list = useRef<HTMLDivElement>(null);

  async function showMore() {
    if (!cursor || pending) return;
    setPending(true);
    try {
      const page = await loadAction(cursor);
      // Le schede nuove sono nel DOM prima del focus. Un contenuto pubblicato fra una pagina e l'altra sposta gli altri
      // di un posto, perché il cursore è una posizione: quello già in elenco non si ripete
      flushSync(() => {
        setItems([...items, ...page.items.filter((item) => !items.some(({ href }) => href === item.href))]);
        setCursor(page.cursor);
        setStatus({ text: page.status, error: false });
      });
      // Ogni scheda è un link solo: la prima nuova viene dopo quelle di prima
      list.current?.querySelectorAll<HTMLElement>("li a")[items.length]?.focus();
    } catch {
      setStatus({ text: labels.error, error: true });
    } finally {
      setPending(false);
    }
  }

  return (
    <div ref={list} className="grid gap-12">
      <ItemGrid items={items} />
      <p role="status" className={status.error ? "text-sm" : "sr-only"}>
        {status.text}
      </p>
      {cursor && (
        <button
          type="button"
          onClick={showMore}
          aria-disabled={pending}
          className="justify-self-start rounded-full border px-6 py-3 text-sm uppercase tracking-widest noscript:hidden"
        >
          {labels.more}
        </button>
      )}
    </div>
  );
}
