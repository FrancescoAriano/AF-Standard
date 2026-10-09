"use client";

import { motion, useScroll } from "motion/react";

/**
 * Quanto della pagina si è letto: una barra d'accento in cima, sotto il marquee, che si riempie scorrendo, per un testo
 * lungo. Segue lo scroll, che Lenis fa già morbido, senza molle sue; con «riduci movimento» lo segue lo stesso, perché
 * dice dove si è, come la barra di scorrimento. Decorativa: il lettore di schermo sa già dove si trova. Senza JavaScript
 * non c'è
 */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();

  return (
    <motion.div
      aria-hidden="true"
      data-progress
      style={{ scaleX: scrollYProgress }}
      className="fixed inset-x-0 top-(--marquee-height) z-30 h-1 origin-left bg-accent noscript:hidden"
    />
  );
}
