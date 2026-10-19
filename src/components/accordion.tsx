"use client";

import { type ReactNode, useEffect, useRef } from "react";

type Props = {
  /** I `<details>` con l'utilità `accordion` e lo stesso `name` */
  children: ReactNode;
  className?: string;
};

/**
 * Quanto dura la transizione della riga di un `<details>` (`accordion`), in millisecondi: dal suo stile, perché le
 * transizioni di `::details-content` non mandano `transitionend` e `getAnimations()` non le vede, in nessun browser.
 * Senza `::details-content` vale zero
 */
function rowDuration(details: HTMLDetailsElement) {
  const style = getComputedStyle(details, "::details-content");
  const index = style.transitionProperty.split(", ").indexOf("grid-template-rows");
  return index < 0 ? 0 : Number.parseFloat(style.transitionDuration.split(", ")[index] ?? "0") * 1000;
}

/**
 * Le risposte che si chiudono risalendo, anche in Safari (`accordion` di `globals.css`): WebKit nasconde il contenuto di
 * un `<details>` chiuso subito, senza aspettare la transizione, e la risposta spariva di colpo. Al clic su una domanda
 * aperta la risposta resta aperta e prende `data-closing`, che riporta la sua riga a zero; finita la transizione si
 * chiude. Mentre risale sta fuori dal gruppo, senza `name`: aprendo un'altra domanda il browser la chiuderebbe di colpo.
 * Aprendone un'altra, quella aperta risale allo stesso modo; un clic su una che risale la riapre, da dove è arrivata.
 * Senza JavaScript e con «riduci movimento» i `<details>` fanno da sé
 */
export function Accordion({ children, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = ref.current;
    if (!list || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Le risposte che risalgono, col loro `name` e il timer che le chiude
    const closing = new Map<HTMLDetailsElement, { name: string; timer: number }>();

    function close(details: HTMLDetailsElement) {
      const name = details.name;
      details.removeAttribute("name");
      details.dataset.closing = "";
      const timer = window.setTimeout(() => {
        closing.delete(details);
        details.open = false;
        delete details.dataset.closing;
        details.name = name;
      }, rowDuration(details));
      closing.set(details, { name, timer });
    }

    function click(event: MouseEvent) {
      const summary = event.target instanceof Element ? event.target.closest("summary") : null;
      const details = summary?.parentElement;
      if (!(details instanceof HTMLDetailsElement) || summary !== details.querySelector(":scope > summary")) return;
      const pending = closing.get(details);
      if (details.open && !pending) {
        event.preventDefault();
        close(details);
        return;
      }
      // Si apre, o si riapre mentre risale: le altre aperte dello stesso gruppo risalgono, poi torna nel gruppo
      if (pending) {
        event.preventDefault();
        clearTimeout(pending.timer);
        closing.delete(details);
        delete details.dataset.closing;
      }
      const name = pending?.name ?? details.name;
      if (!name) return;
      for (const other of list?.querySelectorAll<HTMLDetailsElement>("details[open]") ?? []) {
        if (other.name === name) close(other);
      }
      details.name = name;
    }

    list.addEventListener("click", click);
    return () => list.removeEventListener("click", click);
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
