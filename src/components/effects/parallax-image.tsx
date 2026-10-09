"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { type CSSProperties, type ReactNode, useRef } from "react";

type Props = {
  /** L'immagine, con `fill` */
  children: ReactNode;
  /** La cornice: le sue proporzioni e lo sfondo che si vede prima dell'immagine */
  className?: string;
  style?: CSSProperties;
};

/**
 * Un'immagine in una cornice che, mentre esce dallo schermo in alto, scende più piano della pagina, come se stesse più
 * lontano: la parallasse della guida «Background Image Parallax» di Olivier Larose, per un'immagine in cima a una
 * pagina. L'immagine è più alta della cornice del 30%, divisa sopra e sotto, e mentre la cornice esce scende del 15%:
 * ferma è centrata, alla fine tocca la cima. Finché la cornice non arriva in cima allo schermo l'immagine sta ferma,
 * quindi l'HTML del server, che la rende ferma, è già giusto. Con «riduci movimento» e senza JavaScript resta centrata
 */
export function ParallaxImage({ children, className = "", style }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "15%"]);

  return (
    <div ref={ref} style={style} className={`relative overflow-hidden ${className}`}>
      <motion.div style={{ y }} className="absolute inset-0 motion-reduce:transform-none! noscript:transform-none!">
        <div className="absolute inset-x-0 -inset-y-[15%]">{children}</div>
      </motion.div>
    </div>
  );
}
