"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { type ReactNode, useRef } from "react";

type Props = { first: ReactNode; second: ReactNode };

/**
 * Due scene alte uno schermo: la seconda sale sopra la prima, che resta ferma (`sticky`) e si allontana inclinandosi,
 * mentre lei arriva inclinata e si raddrizza crescendo fino a riempire lo schermo. Viene da «Perspective Section
 * Transition» di Olivier Larose. Ogni scena ha lo sfondo che le dà chi la usa, e la seconda deve averne uno, perché
 * copre la prima. Con «riduci movimento» e senza JavaScript la seconda copre la prima lo stesso, perché è lo scroll, ma
 * niente si inclina né cambia misura
 */
export function PerspectiveSections({ first, second }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const firstScale = useTransform(scrollYProgress, [0, 1], [1, 0.8]);
  const firstRotate = useTransform(scrollYProgress, [0, 1], [0, -5]);
  const secondScale = useTransform(scrollYProgress, [0, 1], [0.8, 1]);
  const secondRotate = useTransform(scrollYProgress, [0, 1], [5, 0]);

  return (
    <div ref={ref} className="relative h-[200vh]">
      <motion.div
        style={{ scale: firstScale, rotate: firstRotate }}
        className="sticky top-0 h-screen motion-reduce:transform-none! noscript:transform-none!"
      >
        {first}
      </motion.div>
      <motion.div
        style={{ scale: secondScale, rotate: secondRotate }}
        className="relative h-screen motion-reduce:transform-none! noscript:transform-none!"
      >
        {second}
      </motion.div>
    </div>
  );
}
