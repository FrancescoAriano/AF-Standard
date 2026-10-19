"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { Fragment, type ReactNode, useRef } from "react";

import { ScrollHint } from "./scroll-hint";

/** Quante lettere, o parole, si accendono insieme: il bordo sfumato che attraversa il testo */
const EDGE = 6;

type Props = {
  text: string;
  className?: string;
  /**
   * Quanti schermi è alta la scena in cui il testo sta fermo (`sticky`, sotto la testata): si accende lungo lei, da
   * quando la sua cima tocca la cima dello schermo a quando il suo fondo arriva in fondo. Senza, il testo scorre con la
   * pagina
   */
  screens?: number;
  /** Con `screens`, ciò che sta fermo sopra il testo, come un occhiello */
  header?: ReactNode;
  /** Con `screens`, ciò che sta fermo sotto il testo, come una firma */
  after?: ReactNode;
  /** Con `screens`, l'invito a continuare a scorrere per chi si ferma nella scena (`ScrollHint`) */
  hint?: string;
  /** Con `screens`, per quanti schermi il testo resta acceso prima che la scena finisca */
  rest?: number;
  /**
   * Con `screens`, come il palco fermo dispone testa, testo e firma: come `grid grid-rows-[1fr_auto_1fr]` per il testo
   * al centro esatto, con la testa sopra (`self-end`) e la firma sotto
   */
  stageClassName?: string;
  /**
   * Si accende parola per parola: in WebKit ogni elemento con un'opacità si dipinge a parte, e per lettere su un
   * telefono sono centinaia a ogni fotogramma
   */
  words?: boolean;
};

/**
 * Un testo che si accende lettera per lettera (o parola per parola, con `words`) mentre la pagina scorre, dal 20% al
 * pieno, con un bordo sfumato di qualche lettera: la guida «Text Gradient Opacity On Scroll» di Olivier Larose, senza
 * GSAP. Comincia quando la cima del testo è all'85% dello schermo e finisce quando il fondo arriva a metà; con `screens`
 * il testo sta fermo al centro dello schermo in una scena alta tanti schermi, e si accende lungo lei. Lo scroll scrive
 * una variabile sola, `--progress`, che parte da 0, e ogni lettera ne ricava l'opacità in CSS: niente render né valori
 * per lettera. Il lettore di schermo legge il testo intero, una volta. Con «riduci movimento», e senza JavaScript, è
 * pieno, e la scena è alta quanto il testo, non meno di uno schermo
 */
export function ScrollText({
  text,
  className = "",
  screens,
  header,
  after,
  hint,
  rest = 0,
  stageClassName = "flex flex-col justify-center gap-[clamp(24px,5vh,48px)]",
  words = false,
}: Props) {
  const ref = useRef<HTMLParagraphElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll(
    screens
      ? { target: scene, offset: ["start start", `end ${1 + rest}`] }
      : { target: ref, offset: ["start 0.85", "end 0.5"] },
  );
  useMotionValueEvent(scrollYProgress, "change", (latest) => ref.current?.style.setProperty("--progress", `${latest}`));
  // La lettera, o la parola, alla posizione `at` si accende fra `at` ed `at + EDGE`, su `steps` passi. Per lettere lo
  // spazio conta come una lettera, così le parole si accendono una dopo l'altra
  const parts = text.split(" ").map((word, index, all) => ({
    word,
    at: all.slice(0, index).reduce((sum, previous) => sum + previous.length + 1, 0),
  }));
  const steps = (words ? parts.length : text.length) + EDGE;
  const lit = "motion-reduce:opacity-100! noscript:opacity-100!";
  const opacity = (at: number) => ({
    opacity: `clamp(0.2, 0.2 + 0.8 * (var(--progress) * ${steps} - ${at}) / ${EDGE}, 1)`,
  });

  const paragraph = (
    <p ref={ref} className={`[--progress:0] ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {parts.map(({ word, at }, index) => (
          // Le parole di un testo non cambiano: la posizione è la loro identità. Una parola non va a capo a metà
          <Fragment key={at}>
            {words ? (
              <span className={`inline-block ${lit}`} style={opacity(index)}>
                {word}
              </span>
            ) : (
              <span className="inline-block">
                {[...word].map((letter, offset) => (
                  <span key={offset} className={lit} style={opacity(at + offset)}>
                    {letter}
                  </span>
                ))}
              </span>
            )}{" "}
          </Fragment>
        ))}
      </span>
    </p>
  );
  if (!screens) return paragraph;
  return (
    <div
      ref={scene}
      style={{ "--screens": screens }}
      className="h-[calc(var(--screens)*100vh)] motion-reduce:h-auto noscript:h-auto"
    >
      <div className={`sticky top-(--header-bottom) min-h-[calc(100vh-var(--header-bottom))] ${stageClassName}`}>
        {header}
        {paragraph}
        {after}
        {hint && <ScrollHint label={hint} scene={scene} />}
      </div>
    </div>
  );
}
