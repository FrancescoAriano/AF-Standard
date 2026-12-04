"use client";

import { motion, useSpring } from "motion/react";
import { type PointerEvent, type ReactNode, useLayoutEffect } from "react";

/** Di quanto il contenuto segue la freccia: una parte della distanza dal suo centro da fermo */
const PULL = 0.35;
/** La molla: segue morbida e, lasciata, torna al suo posto con un rimbalzo appena accennato */
const SPRING = { stiffness: 220, damping: 14, mass: 0.6 };

type Props = {
  children: ReactNode;
  /** La forma di ciò che contiene (`rounded-full`): la freccia si sente lì dentro, non negli angoli del riquadro */
  className?: string;
};

/**
 * Il magnete: ciò che contiene segue la freccia finché lei gli sta sopra, così la trattiene per un tratto anche mentre
 * se ne va, e quando la perde torna al suo posto. Sente la freccia su di sé, e non in un'area ferma attorno: sopra e
 * attratto sono la stessa cosa, anche per un bottone che dentro si colora. Solo col mouse; con «riduci movimento» e col
 * tocco niente si muove
 */
export function Magnet({ children, className = "" }: Props) {
  const x = useSpring(0, SPRING);
  const y = useSpring(0, SPRING);

  // Quando Activity nasconde la pagina il mouse non esce dal riquadro: il contenuto torna al suo posto qui
  useLayoutEffect(
    () => () => {
      x.jump(0);
      y.jump(0);
    },
    [x, y],
  );

  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Il centro da fermo: dov'è adesso, meno lo spostamento che ha già
    const box = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - (box.left - x.get()) - box.width / 2) * PULL);
    y.set((event.clientY - (box.top - y.get()) - box.height / 2) * PULL);
  }

  function release() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.div style={{ x, y }} onPointerMove={move} onPointerLeave={release} className={className}>
      {children}
    </motion.div>
  );
}
