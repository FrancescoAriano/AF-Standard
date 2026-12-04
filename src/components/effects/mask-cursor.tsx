"use client";

import { animate, motion, useMotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import { type PointerEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

import { dot } from "@/lib/pointer";

/** Il raggio del cerchio sopra un figlio, in pixel */
const LARGE = 200;
/** Come cambia misura: la curva della guida, che supera la misura e torna */
const RESIZE = { duration: 0.5, ease: "backOut" } as const;
/** Quanto lo strato del cerchio esce dal riquadro, sopra e sotto: il cerchio grande, anche quando supera la misura */
const REACH = LARGE * 1.2;

type Props = {
  /** Ciò che si vede */
  children: ReactNode;
  /** Ciò che il cerchio scopre, negli stessi punti: decorativo, perché ciò che conta sta in `children` */
  hidden: ReactNode;
  /** Il riquadro, col suo padding: lo spazio intorno ai figli */
  className?: string;
};

/**
 * Un cerchio d'accento che segue il mouse e, dentro di sé, mostra un'altra versione del contenuto: la guida «Mask
 * Cursor Effect» di Olivier Larose. Il cerchio nasce dal punto del cursore, col centro sul punto (`src/lib/pointer.ts`):
 * sopra un figlio cresce in 0,5 s, e quando la freccia esce si richiude su di lui. Il punto non sparisce mai: dentro il
 * cerchio, dello stesso colore, non si vede, e uscendo non deve ricomparire. Il cerchio ritaglia (`clip-path`) uno
 * strato d'accento che esce dal riquadro sopra e sotto quanto il cerchio grande, così non si taglia ai bordi del
 * riquadro e passa sopra ciò che gli sta intorno, ma sotto ciò che è posizionato dopo di lui. Dentro lo strato il
 * contenuto nascosto sta nel riquadro, col suo stesso padding: con gli stessi stili i due contenuti stanno negli stessi
 * punti. Si aggiorna anche scorrendo, col mouse fermo. Col tocco e senza JavaScript non c'è; con «riduci movimento»
 * cambia misura subito
 */
export function MaskCursor({ children, hidden, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // Il raggio che il cerchio raggiunge: 0 fuori dai figli
  const [size, setSize] = useState(0);
  const radius = useMotionValue(0);
  const { scrollY } = useScroll();
  const reduced = useReducedMotion();
  const clipPath = useTransform(() => {
    // Prima si leggono tutti i valori, così Motion ricalcola quando uno cambia, anche lo scroll
    // La curva supera la misura anche tornando a 0: un raggio negativo non vale, e il cerchio resterebbe dov'era
    const [x, y, r] = [dot.x.get(), dot.y.get(), Math.max(radius.get(), 0), scrollY.get()];
    // Il riquadro si misura solo col cerchio aperto: chiuso, lo scroll non deve leggere il layout a ogni fotogramma
    const box = r > 0 ? ref.current?.getBoundingClientRect() : undefined;
    return box ? `circle(${r}px at ${x - box.left}px ${y - box.top + REACH}px)` : "circle(0px)";
  });

  useEffect(() => {
    const animation = animate(radius, size, reduced ? { duration: 0 } : RESIZE);
    return () => animation.stop();
  }, [size, reduced, radius]);

  // Quando Activity nasconde la pagina il mouse non esce dal riquadro: il cerchio si chiude qui
  useLayoutEffect(() => () => setSize(0), []);

  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    // Il riquadro è lo spazio intorno; ogni elemento dentro, un figlio. Senza niente da scoprire il cerchio non si apre
    setSize(!hidden || event.target === event.currentTarget ? 0 : LARGE);
  }

  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={() => setSize(0)}
      className={`relative ${className}`}
    >
      {children}
      <motion.div
        aria-hidden="true"
        data-mask
        style={{ clipPath, top: -REACH, bottom: -REACH }}
        className="pointer-events-none absolute inset-x-0 bg-accent p-[inherit] text-background"
      >
        <div style={{ top: REACH, bottom: REACH }} className="absolute inset-x-0 p-[inherit]">
          {hidden}
        </div>
      </motion.div>
    </div>
  );
}
