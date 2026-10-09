"use client";

import { useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useEffect, useId, useRef } from "react";

/** La curva, in un riquadro di 250 × 90: parte in basso, sale in una gobba e riscende */
const CURVE = "M0 85C70 85 70 15 125 15S180 85 250 85";

/** Le copie del testo, e quanta curva c'è dall'inizio di una all'inizio dell'altra, in % */
const COPIES = 3;
const GAP = 40;

/** Dove comincia ogni copia: a 0 la prima è ancora prima della curva, a 1 tutte hanno avanzato di un intervallo */
function place(element: HTMLElement | null, progress: number) {
  element?.querySelectorAll("textPath").forEach((path, index) => {
    path.setAttribute("startOffset", `${(index - 1 + progress) * GAP}%`);
  });
}

/**
 * Un testo che corre lungo una curva mentre arriva sullo schermo: la guida «Text Along Path» di Olivier Larose. Il testo
 * si ripete tre volte, a due quinti di curva l'una dall'altra, e mentre il blocco sale dal fondo dello schermo ogni
 * copia avanza di due quinti, quindi la curva resta piena: ci sta un testo di una trentina di lettere. La curva è larga
 * quanto il blocco, e non meno di 48rem perché le lettere si leggano: su un telefono se ne vede il mezzo. Il testo ha il
 * colore e il peso del blocco, e il lettore di schermo lo legge una volta. Senza JavaScript e con «riduci movimento» le
 * copie stanno dove arrivano alla fine
 */
export function TextPath({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });

  useEffect(() => place(ref.current, reduced ? 1 : scrollYProgress.get()), [reduced, scrollYProgress]);
  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    if (!reduced) place(ref.current, progress);
  });

  return (
    <div ref={ref} className={`overflow-x-clip ${className}`}>
      <span className="sr-only">{text}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 250 90"
        className="relative left-1/2 w-[max(100%,48rem)] max-w-none -translate-x-1/2"
      >
        <path id={id} d={CURVE} fill="none" />
        <text className="fill-current text-[6px] uppercase">
          {Array.from({ length: COPIES }, (_, index) => (
            // Le copie sono uguali: la posizione è la loro identità
            <textPath key={index} href={`#${id}`} startOffset={`${index * GAP}%`}>
              {text}
            </textPath>
          ))}
        </text>
      </svg>
    </div>
  );
}
