"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";

/** Quanto scorre di lato la riga, da una parte e dall'altra, mentre attraversa lo schermo */
const TRAVEL = "10vw";
/** Quante volte si ripete il testo: con quattro, anche una parola di sei lettere riempie la riga */
const COPIES = [0, 1, 2, 3];

type Props = {
  text: string;
  /** Dopo ogni ripetizione, in una pillola: è decorativa, la riga ha già il testo */
  image: string | null;
  /** Verso destra invece che verso sinistra, per righe che si incrociano */
  reverse?: boolean;
  /** Dove comincia la riga, come `-left-[40%]`, così righe vicine non partono insieme */
  className?: string;
};

/**
 * Una riga di testo grande, ripetuta quattro volte con un'immagine dopo ogni ripetizione, che scorre di lato mentre
 * attraversa lo schermo: la guida «Text Parallax» di Olivier Larose. Il carattere è di chi la contiene. La riga è larga
 * quanto lui, anche in una griglia, e il resto si taglia. Il lettore di schermo legge il testo una volta. Con «riduci
 * movimento» e senza JavaScript sta ferma, dall'inizio, così la prima ripetizione si legge intera
 */
export function TextParallax({ text, image, reverse = false, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], reverse ? [`-${TRAVEL}`, TRAVEL] : [TRAVEL, `-${TRAVEL}`]);

  return (
    // `min-w-0`: in una griglia o in un flex la riga sarebbe larga quanto le ripetizioni, perché `clip` non scorre
    <div ref={ref} className="min-w-0 overflow-x-clip">
      <span className="sr-only">{text}</span>
      <motion.div
        aria-hidden="true"
        style={{ x }}
        className={`relative flex w-max whitespace-nowrap motion-reduce:left-0 motion-reduce:transform-none! noscript:left-0 noscript:transform-none! ${className}`}
      >
        {COPIES.map((copy) => (
          <span key={copy} className="flex items-center gap-[0.25em] px-[0.125em]">
            {text}
            {image && (
              <span className="relative aspect-2/1 h-[0.8em] overflow-hidden rounded-full bg-current/5">
                <Image src={image} alt="" fill sizes="25vw" className="object-cover" />
              </span>
            )}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
