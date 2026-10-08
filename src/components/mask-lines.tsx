"use client";

import { type ReactNode, useRef } from "react";

import { useWaiting } from "./reveal";

type Props = {
  /** Le righe, ognuna un blocco: le sceglie chi lo usa, perché un testo che va a capo da sé cambia righe con lo schermo */
  lines: ReactNode[];
  /** La disposizione delle righe, come una griglia */
  className?: string;
};

/**
 * Righe che salgono una dopo l'altra, ognuna da sotto una maschera (D12), quando il blocco arriva sullo schermo: come
 * `Reveal`, l'entrata è in CSS e aspetta solo se nasce sotto lo schermo. Le righe restano testo vero, che il lettore di
 * schermo legge com'è. Con «riduci movimento» sono ferme, e senza JavaScript entrano col primo disegno
 */
export function MaskLines({ lines, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useWaiting(ref);

  return (
    <div ref={ref} className={className}>
      {lines.map((line, index) => (
        // Le righe non cambiano: la posizione è la loro identità
        <div key={index} className="overflow-hidden">
          <div
            className="animate-rise motion-reduce:animate-none motion-safe:in-data-waiting:animate-none motion-safe:in-data-waiting:translate-y-[110%]"
            style={{ animationDelay: `${index * 0.075}s` }}
          >
            {line}
          </div>
        </div>
      ))}
    </div>
  );
}
