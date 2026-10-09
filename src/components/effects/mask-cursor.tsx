"use client";

import { animate, motion, useMotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import { type PointerEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

import { dot } from "@/lib/pointer";

/** Il raggio del cerchio, in pixel: sullo spazio intorno ai figli, e sopra di loro */
const SMALL = 20;
const LARGE = 200;
/** Come cambia misura: la curva della guida, che supera la misura e torna */
const RESIZE = { duration: 0.5, ease: "backOut" } as const;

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
 * Cursor Effect» di Olivier Larose. Sopra il riquadro il punto del cursore sparisce e il cerchio prende il suo posto,
 * col centro sul punto (`src/lib/pointer.ts`): piccolo sullo spazio intorno, grande sopra un figlio, in 0,5 s. Il
 * cerchio ritaglia (`clip-path`) uno strato d'accento grande quanto il riquadro, col suo stesso padding, quindi con gli
 * stessi stili i due contenuti stanno negli stessi punti; si aggiorna anche scorrendo, col mouse fermo. Col tocco e
 * senza JavaScript non c'è; con «riduci movimento» cambia misura subito
 */
export function MaskCursor({ children, hidden, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // Il raggio che il cerchio raggiunge: 0 fuori dal riquadro
  const [size, setSize] = useState(0);
  const radius = useMotionValue(0);
  const { scrollY } = useScroll();
  const reduced = useReducedMotion();
  const clipPath = useTransform(() => {
    // Prima si leggono tutti i valori, così Motion ricalcola quando uno cambia, anche lo scroll
    const [x, y, r] = [dot.x.get(), dot.y.get(), radius.get(), scrollY.get()];
    // Il riquadro si misura solo col cerchio aperto: chiuso, lo scroll non deve leggere il layout a ogni fotogramma
    const box = r > 0 ? ref.current?.getBoundingClientRect() : undefined;
    return box ? `circle(${r}px at ${x - box.left}px ${y - box.top}px)` : "circle(0px)";
  });

  useEffect(() => {
    const animation = animate(radius, size, reduced ? { duration: 0 } : RESIZE);
    return () => animation.stop();
  }, [size, reduced, radius]);

  // Quando Activity nasconde la pagina il mouse non esce dal riquadro: il cerchio si chiude qui
  useLayoutEffect(() => () => setSize(0), []);

  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    // Il riquadro è lo spazio intorno; ogni elemento dentro, un figlio
    setSize(event.target === event.currentTarget ? SMALL : LARGE);
  }

  return (
    <div
      ref={ref}
      // Il punto del cursore sparisce: è il cerchio a seguire il mouse
      data-cursor=""
      onPointerMove={move}
      onPointerLeave={() => setSize(0)}
      className={`relative overflow-hidden ${className}`}
    >
      {children}
      <motion.div
        aria-hidden="true"
        data-mask
        style={{ clipPath }}
        className="pointer-events-none absolute inset-0 bg-accent p-[inherit] text-background"
      >
        {hidden}
      </motion.div>
    </div>
  );
}
