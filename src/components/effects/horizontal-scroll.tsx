"use client";

import { motion, useMotionValue, useScroll, useTransform } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";

type Props = {
  /** I pannelli della striscia, larghi quanto vogliono */
  children: ReactNode;
  /** La disposizione della striscia, come `gap-12 px-6` */
  className?: string;
  /** Il nome della striscia ferma, che prende il focus: il titolo della sezione */
  label?: string | null;
};

/**
 * Una sezione che, scorrendo in giù, scorre di lato: la guida «Horizontal Scroll» di Olivier Larose, con `useScroll` di
 * Motion. La striscia resta ferma sullo schermo (`sticky`, sotto il marquee) e passa da destra a sinistra, un pixel di
 * lato per ogni pixel in giù, poi la pagina riprende. Quanto scorre lo misura il browser (`ResizeObserver`), e la
 * sezione è alta uno schermo più quella distanza. Prima del JavaScript, senza e con «riduci movimento» è una striscia
 * che si scorre di lato a mano, col mouse, col tocco e con la tastiera
 */
export function HorizontalScroll({ children, className = "", label }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  // Quanto la striscia scorre di lato, in pixel: `null` finché non la misura, e con «riduci movimento»
  const [distance, setDistance] = useState<number | null>(null);
  const travel = useMotionValue(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(() => -scrollYProgress.get() * travel.get());

  useEffect(() => {
    const [outer, strip] = [frame.current, track.current];
    if (!outer || !strip || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // La striscia meno la sua cornice, larga quanto la sezione: cambiano con i pannelli e con lo schermo
    const observer = new ResizeObserver(() => {
      const width = Math.max(strip.offsetWidth - outer.clientWidth, 0);
      travel.set(width);
      setDistance(width);
    });
    observer.observe(outer);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [travel]);

  const moving = distance !== null;
  // ponytail: i pannelli non hanno link, e un link fuori dallo schermo col focus resterebbe nascosto (`overflow-clip`);
  // la via d'uscita è, all'evento `focus`, scorrere la pagina fin dove la striscia lo mostra
  return (
    <div ref={ref} style={moving ? { height: `calc(100vh + ${distance}px)` } : undefined}>
      <div
        ref={frame}
        // Ferma, la striscia prende il focus, così si scorre anche con la tastiera
        tabIndex={moving ? undefined : 0}
        role={moving ? undefined : "region"}
        aria-label={moving ? undefined : (label ?? undefined)}
        className={
          moving
            ? "sticky top-(--marquee-height) flex h-[calc(100vh-var(--marquee-height))] items-center overflow-clip"
            : "overflow-x-auto"
        }
      >
        <motion.div ref={track} style={moving ? { x } : undefined} className={`flex w-max ${className}`}>
          {children}
        </motion.div>
      </div>
    </div>
  );
}
