"use client";

import { motion, useAnimationFrame, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/** Quanti pixel al secondo scorre da sola */
const SPEED = 80;
/**
 * Quanto la accelera lo scroll: ogni 1000 px al secondo cinque volte la velocità da sola, fino a quindici, così un
 * salto della pagina (un'ancora, il ritorno in cima, lo scroll anchoring) non la fa schizzare
 */
const BOOST = 5 / 1000;
const MAX = 15;
/** In quanti millisecondi la spinta segue lo scroll: la ammorbidisce, come la molla dell'esempio di Motion */
const SMOOTH = 100;

type Props = {
  text: string;
  /** Verso destra invece che verso sinistra, per due righe che si incrociano */
  reverse?: boolean;
  /** Carattere e colore della riga */
  className?: string;
};

/**
 * Una riga di testo grande che scorre da sola e accelera con lo scroll, nel suo verso: scorrendo in su torna indietro.
 * Viene dall'esempio «Scroll velocity» di Motion: è il marquee che va con la pagina. Il testo si ripete quanto serve a
 * riempire la riga, più una copia, come in `marquee.tsx`, e il lettore di schermo lo legge una volta. La riga è larga
 * quanto chi la contiene, anche in una griglia, e le copie in più si tagliano. Con «riduci movimento» e senza
 * JavaScript sta ferma, e il testo va a capo per leggersi intero. Niente bottone di pausa, come il marquee: è una
 * deviazione da WCAG 2.2.2, in `docs/architecture.md`
 */
export function ScrollVelocity({ text, reverse = false, className = "" }: Props) {
  const row = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLSpanElement>(null);
  // La larghezza di una copia, e quante ne servono
  const width = useRef(0);
  const [copies, setCopies] = useState(1);
  const x = useMotionValue(0);
  // La spinta dello scroll, negativa scorrendo in su, e lo scroll del fotogramma prima
  const boost = useRef(0);
  const last = useRef<number | null>(null);
  // Il verso da sola, -1 verso sinistra, e quello di adesso, che lo scroll in su inverte
  const base = reverse ? 1 : -1;
  const direction = useRef(base);
  const reduced = useReducedMotion();

  useEffect(() => {
    const [outer, inner] = [row.current, first.current];
    if (!outer || !inner || reduced) return;
    const observer = new ResizeObserver(() => {
      // Nascosta da Activity la riga misura zero: tiene le copie che ha, e rimostrata l'effetto rimisura
      if (!inner.offsetWidth) return;
      width.current = inner.offsetWidth;
      setCopies(Math.ceil(outer.clientWidth / width.current) + 1);
    });
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [reduced]);

  // La spinta viene dallo scroll di ogni fotogramma: `useVelocity` di Motion vale 0 se fra due fotogrammi passano più
  // di 30 ms, e su un telefono lento lo scroll non la accelererebbe. Le copie sono uguali: quando una è uscita tutta,
  // tornare indietro di una copia non si vede
  useAnimationFrame((_, delta) => {
    if (reduced || !width.current) return;
    const scrolled = last.current === null ? 0 : scrollY - last.current;
    last.current = scrollY;
    const target = Math.max(-MAX, Math.min(MAX, ((scrolled * 1000) / delta) * BOOST));
    boost.current += (target - boost.current) * (1 - Math.exp(-delta / SMOOTH));
    if (Math.abs(boost.current) > 0.01) direction.current = boost.current < 0 ? -base : base;
    const next = x.get() + (direction.current * SPEED * (1 + Math.abs(boost.current)) * delta) / 1000;
    x.set(((next % width.current) - width.current) % width.current);
  });

  return (
    <div
      ref={row}
      // `min-w-0`: in una griglia o in un flex le copie allargherebbero la riga, e la riga aggiungerebbe copie
      className={`min-w-0 overflow-clip whitespace-nowrap motion-reduce:whitespace-normal noscript:whitespace-normal ${className}`}
    >
      <span className="sr-only">{text}</span>
      <motion.div aria-hidden="true" style={{ x }} className="flex w-max motion-reduce:w-auto noscript:w-auto">
        {Array.from({ length: copies }, (_, index) => (
          // Le copie sono tutte uguali: la posizione è la loro identità
          <span key={index} ref={index === 0 ? first : undefined} className="pr-[0.3em]">
            {text}
            <span className="pl-[0.3em] motion-reduce:hidden noscript:hidden">·</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}
