"use client";

import { motion, useMotionValue, useScroll, useTransform } from "motion/react";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

import { useWaiting } from "@/components/reveal";

import { ScrollHint } from "./scroll-hint";

type Props = {
  /** I pannelli della striscia, larghi quanto vogliono */
  children: ReactNode;
  /**
   * La disposizione della striscia, come `gap-12 px-6`. Ferma, la striscia è lei a scorrere di lato: qui stanno anche
   * lo snap (`snap-x`, con `scroll-px-…`) e l'aspetto della sua barra. Una percentuale nei suoi margini interni misura
   * la sezione, anche mentre si muove
   */
  className?: string;
  /** Il nome della striscia ferma, che prende il focus: il titolo della sezione */
  label?: string | null;
  /** Una barra sotto la striscia che si riempie mentre la striscia passa */
  progress?: boolean;
  /** La testa della sezione, ferma sopra la striscia anche mentre la striscia passa, come occhiello e titolo */
  header?: ReactNode;
  /** Quanti pixel in giù per ogni pixel di lato: più di uno, la corsia è più lunga della striscia */
  pace?: number;
  /**
   * L'invito a continuare a scorrere per chi si ferma mentre la striscia passa (`ScrollHint`): con la barra sotto di
   * lei, senza in fondo al palco
   */
  hint?: string;
  /** Come il palco fermo allinea testa, striscia e barra, come `justify-end-safe` per stare in fondo */
  stageClassName?: string;
  /**
   * Posto e margini della barra, e il suo aspetto: `--progress-height` (1 px), `--progress-track` (il filetto) e
   * `--progress-fill` (l'accento)
   */
  progressClassName?: string;
  /** Dove sta l'invito sotto la barra */
  hintClassName?: string;
};

/**
 * Una sezione che, scorrendo in giù, scorre di lato: la guida «Horizontal Scroll» di Olivier Larose, con `useScroll` di
 * Motion. Il palco, con la testa (`header`), la striscia e la barra (`progress`), resta fermo sullo schermo, sotto la
 * testata, e la striscia passa da destra a sinistra, un pixel di lato ogni `pace` in giù, poi la pagina riprende.
 * Quanto scorre lo misura il browser (`ResizeObserver`), e la sezione è alta uno schermo più quella distanza per
 * `pace`. Il palco è alto uno schermo in `svh`, l'altezza con la barra di Safari aperta, e si ferma in cima: mentre la
 * barra si muove non cambia né misura né posto, e con la barra chiusa lo spazio in più resta sotto di lui (fermo in
 * fondo o al centro, si sposterebbe ogni volta che la barra entra o esce). I pannelli con `data-reveal` aspettano ognuno
 * di arrivare sullo schermo (`useWaiting`), anche da destra mentre la striscia passa, ed entrano con `data-waiting:`.
 * Fuori dallo schermo la sezione ha `data-offscreen`, con cui i pannelli fermano le loro animazioni senza fine
 * (`in-data-offscreen:animate-none`): in Chromium ognuna ricalcola lo stile della pagina a ogni fotogramma. Prima del
 * JavaScript, senza e con «riduci movimento» è una striscia che si scorre di lato a mano, col mouse, col tocco e con la
 * tastiera, e la sua barra di scorrimento dice dove si è
 */
export function HorizontalScroll({
  children,
  className = "",
  label,
  progress = false,
  header,
  pace = 1,
  hint,
  stageClassName = "justify-center-safe",
  progressClassName = "mx-auto mt-[clamp(14px,3.5vh,40px)] mb-[clamp(40px,9vh,96px)] w-full max-w-5xl px-6",
  hintClassName = "mt-[clamp(14px,3.5vh,40px)]",
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useWaiting(track, "[data-reveal]");

  useEffect(() => {
    const scene = ref.current;
    if (!scene) return;
    const observer = new IntersectionObserver(([entry]) =>
      scene.toggleAttribute("data-offscreen", !entry?.isIntersecting),
    );
    observer.observe(scene);
    return () => observer.disconnect();
  }, []);
  // Quanto la striscia scorre di lato, in pixel: `null` finché non la misura, e con «riduci movimento»
  const [distance, setDistance] = useState<number | null>(null);
  const travel = useMotionValue(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(() => -scrollYProgress.get() * travel.get());

  // La prima misura è prima del primo disegno, e prima che il router di Next scorra a un'ancora (lo fa in un effetto di
  // un antenato, che viene dopo): l'altezza va scritta subito nella pagina, perché con lo stato arriverebbe dopo lo
  // scorrimento, e un'ancora più in basso finirebbe sopra la sua sezione di quanto la scena si allunga
  useLayoutEffect(() => {
    const [scene, outer, strip] = [ref.current, stage.current, track.current];
    if (!scene || !outer || !strip || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // La striscia meno il palco, largo quanto la sezione: cambiano con i pannelli e con lo schermo. Il contenuto della
    // striscia (`scrollWidth`), e non il suo riquadro: alla prima misura è ancora ferma, larga quanto il palco
    const measure = () => {
      const width = Math.max(strip.scrollWidth - outer.clientWidth, 0);
      scene.style.height = `calc(100svh + ${width * pace}px)`;
      travel.set(width);
      setDistance(width);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [travel, pace]);

  const moving = distance !== null;
  // ponytail: i pannelli non hanno link, e un link fuori dallo schermo col focus resterebbe nascosto (`overflow-clip`);
  // la via d'uscita è, all'evento `focus`, scorrere la pagina fin dove la striscia lo mostra
  return (
    <div ref={ref}>
      <div
        ref={stage}
        className={
          moving
            ? `sticky top-(--header-bottom) flex h-[calc(100svh-var(--header-bottom))] flex-col overflow-clip ${stageClassName}`
            : "flex flex-col"
        }
      >
        {header}
        <motion.div
          ref={track}
          // Ferma, la striscia prende il focus, così si scorre anche con la tastiera, e Lenis lascia al browser i gesti
          // di lato; i pannelli tengono la loro larghezza, come mentre passa. Mentre passa sta su uno strato suo, che il
          // browser sposta senza ridipingerla a ogni fotogramma
          tabIndex={moving ? undefined : 0}
          role={moving ? undefined : "region"}
          aria-label={moving ? undefined : (label ?? undefined)}
          data-lenis-prevent-horizontal={moving ? undefined : ""}
          style={moving ? { x } : undefined}
          className={`flex *:shrink-0 ${moving ? "w-max will-change-transform" : "overflow-x-auto"} ${className}`}
        >
          {children}
        </motion.div>
        {progress && moving && (
          <div aria-hidden="true" className={progressClassName}>
            <div className="h-[var(--progress-height,1px)] bg-[color:var(--progress-track,color-mix(in_oklab,currentColor_20%,transparent))]">
              <motion.div
                style={{ scaleX: scrollYProgress }}
                className="h-full origin-left bg-[color:var(--progress-fill,var(--color-accent))]"
              />
            </div>
            {/* Nel flusso, e alto uguale anche nascosto: la barra non si sposta quando compare */}
            {hint && <ScrollHint label={hint} scene={ref} className={hintClassName} />}
          </div>
        )}
        {hint && moving && !progress && <ScrollHint label={hint} scene={ref} />}
      </div>
    </div>
  );
}
