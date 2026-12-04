"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { dot, GROW } from "@/lib/pointer";

/** Il cerchio col testo è grande 80 px (`size-20`), il punto un ottavo: 10 px */
const DOT = 1 / 8;

/**
 * I toni del punto, per nome: una sezione ne sceglie uno con `data-cursor-color`, e il punto lo prende quando la
 * freccia ci entra; senza, o con un nome che qui non c'è, è d'accento. Dove lo sfondo è d'accento il punto ha il
 * colore della pagina (`page`). Un sito con sezioni dei suoi colori aggiunge qui i loro toni
 */
const TONES: Partial<Record<string, string>> = { page: "bg-background text-accent" };

type Props = {
  /** Il testo del cerchio per ogni valore di `data-cursor`, come `{ open: "Apri" }` */
  labels: Partial<Record<string, string>>;
};

/**
 * Il cursore (D12): un punto d'accento che segue la freccia, che resta. Sopra un elemento con `data-cursor` cambia: se
 * il valore ha un testo in `labels` diventa un cerchio con quel testo; con un valore vuoto sparisce, come sopra un
 * `FillButton`, che si riempie al suo posto. Il colore lo decide la sezione con `data-cursor-color`. Mentre il velo si
 * muove resta un punto. Si vede solo col puntatore fine e senza «riduci movimento», nel top layer sopra tenda e dialog
 * (`src/lib/top-layer.ts`); la sua posizione sta in `src/lib/pointer.ts`, che la tiene aggiornata anche quando il punto
 * non si vede
 */
export function Cursor({ labels }: Props) {
  const element = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  // Il valore di `data-cursor` sotto la freccia, e il tono
  const [target, setTarget] = useState<string | null>(null);
  const [tone, setTone] = useState<string | null>(null);

  useEffect(() => {
    const popover = element.current;
    popover?.showPopover();
    const html = document.documentElement;
    let shown = false;

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const under = event.target instanceof Element && html.dataset.transition === undefined ? event.target : null;
      // Quando compare il punto parte dalla freccia; con «riduci movimento» la segue senza molla
      const method = shown && !still ? "set" : "jump";
      dot.x[method](event.clientX);
      dot.y[method](event.clientY);
      shown = true;
      setVisible(true);
      setTarget(under?.closest("[data-cursor]")?.getAttribute("data-cursor") ?? null);
      setTone(under?.closest("[data-cursor-color]")?.getAttribute("data-cursor-color") ?? null);
    }

    // La freccia esce dalla finestra
    function leave(event: PointerEvent) {
      if (event.relatedTarget) return;
      shown = false;
      setVisible(false);
    }

    addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", leave);
    // Il velo parte o finisce anche sotto la freccia ferma: il punto torna un punto d'accento
    const observer = new MutationObserver(() => {
      setTarget(null);
      setTone(null);
    });
    observer.observe(html, { attributeFilter: ["data-transition"] });
    return () => {
      removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", leave);
      observer.disconnect();
      popover?.hidePopover();
    };
  }, []);

  const label = target === null ? undefined : labels[target];
  const scale = label ? 1 : target === null ? DOT : 0;
  const look = (tone && TONES[tone]) || "bg-accent text-background";

  return (
    <motion.div
      ref={element}
      popover="manual"
      data-top-layer
      aria-hidden="true"
      style={{ x: dot.x, y: dot.y }}
      className="pointer-events-none fixed inset-auto top-0 left-0 m-0 hidden overflow-visible border-0 bg-transparent p-0 pointer-fine:motion-safe:block"
    >
      <motion.div
        data-cursor-dot
        initial={false}
        // Cambia in scala, non in misura: il testo cresce col cerchio
        animate={{ scale, opacity: visible ? 1 : 0 }}
        transition={GROW}
        className={`flex size-20 -translate-1/2 items-center justify-center rounded-full text-xs font-medium uppercase transition-colors duration-400 ease-out-quint ${look}`}
      >
        {label}
      </motion.div>
    </motion.div>
  );
}
