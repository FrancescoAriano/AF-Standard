"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef } from "react";

/** A quanti pixel dalla linea la freccia la prende, e fin dove la tiene: anche quanto spazio ha la curva */
const CATCH = 20;
const HOLD = 80;

/** Lasciata, vibra e torna dritta: mezzo secondo a oscillazione, ferma in un secondo e mezzo, come nella guida */
const RELEASE = { type: "spring", stiffness: 150, damping: 3 } as const;

/**
 * Una linea che la freccia del mouse piega come una corda, e che lasciata vibra e torna dritta: la guida «SVG Bezier
 * Curve» di Olivier Larose. È una curva quadratica fra i due capi, col punto di controllo sotto la freccia in larghezza;
 * in altezza la curva si sposta quanto la freccia da quando l'ha presa (il punto di controllo il doppio), senza scatti.
 * La prende a 20 pixel e la tiene fino a 80; ascolta la finestra, non un riquadro sopra la linea, che coprirebbe i link
 * vicini. Separa due blocchi come un `<hr>`, ma il lettore di schermo non la legge. Il colore è quello del testo, e lo
 * spessore 1 px a ogni larghezza. Col tocco, con «riduci movimento» e senza JavaScript resta dritta
 */
export function ElasticLine({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // In larghezza da 0 a 100, perché la curva si stira con la linea; in altezza in pixel, con la linea a `HOLD`
  const x = useMotionValue(50);
  const bend = useMotionValue(0);
  const d = useTransform(() => `M0 ${HOLD} Q${x.get()} ${HOLD + bend.get()} 100 ${HOLD}`);

  useEffect(() => {
    const line = ref.current;
    if (!line) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    // L'altezza della freccia rispetto alla linea quando l'ha presa; `null` se non la tiene
    let caught: number | null = null;

    function move(event: PointerEvent) {
      if (!line || event.pointerType !== "mouse" || reduced.matches) return;
      const box = line.getBoundingClientRect();
      const y = event.clientY - box.top;
      const over = event.clientX >= box.left && event.clientX <= box.right;
      if (caught === null) {
        if (!over || Math.abs(y) > CATCH) return;
        caught = y;
        bend.stop();
      } else if (!over || Math.abs(y) > HOLD) {
        caught = null;
        animate(bend, 0, RELEASE);
        return;
      }
      x.set(((event.clientX - box.left) / box.width) * 100);
      bend.set((y - caught) * 2);
    }

    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, [x, bend]);

  return (
    <div ref={ref} aria-hidden="true" className={`relative h-px ${className}`}>
      <svg
        viewBox={`0 0 100 ${HOLD * 2}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 top-0 h-40 w-full -translate-y-1/2 overflow-visible"
      >
        <motion.path d={d} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}
