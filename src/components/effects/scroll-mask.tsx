"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { type ReactNode, useRef } from "react";

/** La forma: un arco, come una porta, largo 100 e alto 140, col suo corpo dritto da 50 in giù */
const ARCH = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><path d="M0 140V50a50 50 0 0 1 100 0v90z"/></svg>',
)}")`;

/**
 * L'altezza della forma all'inizio, e quante volte cresce: alla fine il suo corpo dritto copre lo schermo, anche su un
 * telefono, dove all'inizio la forma è larga sette decimi dello schermo
 */
const START = "min(60vh, 98vw)";
const ZOOM = 10;

/**
 * Un'immagine che si apre da una forma mentre la pagina scende, finché copre lo schermo: la guida «SVG Mask Scroll» di
 * Olivier Larose. La forma è un arco, come una porta, in un SVG usato come `mask-image`, e cresce dal centro sempre più
 * in fretta (`mask-size`); un sito che ne vuole un'altra cambia `ARCH`. `children` riempie lo schermo dietro di lei:
 * un'immagine con `fill`. La scena è alta due schermi e mezzo, e resta ferma (`sticky`) mentre l'arco si allarga. Con
 * «riduci movimento» e senza JavaScript l'immagine si vede intera, in una scena alta uno schermo
 */
export function ScrollMask({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const maskSize = useTransform(scrollYProgress, (progress) => `auto calc(${START} * ${ZOOM ** progress})`);

  return (
    <div ref={ref} className="relative h-[250vh] motion-reduce:h-auto noscript:h-auto">
      <motion.div
        data-mask-scene
        style={{ maskImage: ARCH, maskRepeat: "no-repeat", maskPosition: "center", maskSize }}
        className="sticky top-0 h-screen bg-current/5 motion-reduce:mask-none! noscript:mask-none!"
      >
        {/* Un riquadro posizionato per l'immagine con `fill`: `next/image` non accetta un genitore `sticky` */}
        <div className="absolute inset-0">{children}</div>
      </motion.div>
    </div>
  );
}
