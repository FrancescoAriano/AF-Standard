"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { type ReactNode, useRef } from "react";

/** Di quanto cresce il testo alla fine: abbastanza perché l'asta di una lettera copra lo schermo */
const ZOOM = 60;

type Props = {
  text: string;
  /** Ciò che si vede dentro le lettere, a tutto schermo: un'immagine con `fill` */
  children: ReactNode;
};

/**
 * Un'immagine che si vede solo dentro le lettere di una parola grande, e scorrendo la parola cresce dal centro, sempre
 * più in fretta, finché l'immagine copre lo schermo: la guida «Text Clip Mask On Scroll» di Olivier Larose. Al posto
 * della maschera SVG c'è un velo del colore della pagina con la parola, che si fonde con l'immagine sotto
 * (`mix-blend-mode`, nei due temi): così la parola è testo vero, nel carattere del sito, e la legge il lettore di
 * schermo. È alta quanto le maiuscole (`text-box`), quindi cresce dal centro delle lettere; alla fine il velo sparisce,
 * anche se al centro c'è il vuoto fra due lettere. La scena è alta tre schermi, e resta ferma (`sticky`) mentre la
 * parola cresce. Con «riduci movimento» e senza JavaScript la parola resta com'è, in una scena alta uno schermo
 */
export function TextClip({ text, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const scale = useTransform(scrollYProgress, (progress) => ZOOM ** progress);
  const opacity = useTransform(scrollYProgress, [0.85, 1], [1, 0]);

  return (
    <div ref={ref} className="relative h-[300vh] motion-reduce:h-auto noscript:h-auto">
      <div className="sticky top-0 isolate h-screen overflow-hidden bg-current/5">
        {/* Un riquadro posizionato per l'immagine con `fill`: `next/image` non accetta un genitore `sticky` */}
        <div className="absolute inset-0">{children}</div>
        <motion.div
          style={{ opacity }}
          className="absolute inset-0 flex items-center justify-center bg-background mix-blend-screen motion-reduce:opacity-100! noscript:opacity-100! dark:mix-blend-multiply"
        >
          <motion.p
            style={{ scale }}
            className="text-[24vw] leading-none font-black tracking-tight text-black uppercase [text-box:trim-both_cap_alphabetic] motion-reduce:transform-none! noscript:transform-none! sm:text-[18vw] dark:text-white"
          >
            {text}
          </motion.p>
        </motion.div>
      </div>
    </div>
  );
}
