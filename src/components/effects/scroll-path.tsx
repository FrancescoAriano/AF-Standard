"use client";

import { motion, useScroll } from "motion/react";
import { type ReactNode, useId, useRef } from "react";

/** La linea della guida, in sette curve su una tela di 200 per 100: entra da sinistra ed esce in basso a destra */
const PATH =
  "M -12 4 C 14 14, 34 23.5, 56 18 C 67.2 15, 76 9, 76 11 C 80 15.2, 40 47, 45.5 54 C 50 62, 118 23.64, 129.5 38 " +
  "C 136 46.84, 116 68, 124.5 78 C 130 85, 146 75, 168 79 C 185 81, 196 90, 205 97";

/**
 * Una linea spessa che si disegna scorrendo, dietro il contenuto: la guida «SVG Path On Scroll» di Olivier Larose, con
 * un `<path>` e `pathLength` di Motion al posto del canvas. La linea sta ferma sullo schermo (`sticky`) per tutta la
 * scena, che può essere alta più schermi, sotto la testata come le schede di `StackedCards`, così si fermano insieme; si
 * disegna da quando la scena entra dal basso a quando il suo fondo arriva in fondo allo schermo. Copre lo schermo senza
 * deformarsi (`slice`), quindi su uno schermo stretto se ne vede la parte in mezzo; va dal colore del testo
 * all'accento. È decorativa; con «riduci movimento» e senza JavaScript è disegnata tutta
 */
export function ScrollPath({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const gradient = useId();

  return (
    <div ref={ref} className="relative">
      <div aria-hidden="true" className="absolute inset-0">
        <svg
          viewBox="0 0 200 100"
          preserveAspectRatio="xMidYMid slice"
          className="sticky top-(--header-bottom) h-[calc(100vh-var(--header-bottom))] max-h-full w-full"
        >
          <defs>
            <linearGradient id={gradient}>
              <stop offset="0" style={{ stopColor: "var(--foreground)" }} />
              <stop offset="0.5" style={{ stopColor: "var(--foreground)", stopOpacity: 0.4 }} />
              <stop offset="1" style={{ stopColor: "var(--accent)" }} />
            </linearGradient>
          </defs>
          <motion.path
            d={PATH}
            fill="none"
            stroke={`url(#${gradient})`}
            strokeWidth={4}
            strokeLinecap="round"
            style={{ pathLength: scrollYProgress }}
            className="motion-reduce:[stroke-dasharray:none] noscript:[stroke-dasharray:none]"
          />
        </svg>
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}
