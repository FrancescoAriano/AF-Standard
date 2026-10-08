"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { Fragment, useRef } from "react";

/** Quante lettere si accendono insieme: il bordo sfumato che attraversa il testo */
const EDGE = 6;

type Props = { text: string; className?: string };

/**
 * Un testo che si accende lettera per lettera mentre la pagina scorre, dal 20% al pieno, con un bordo sfumato di
 * qualche lettera: la guida «Text Gradient Opacity On Scroll» di Olivier Larose, senza GSAP. Comincia quando la cima
 * del testo è all'85% dello schermo e finisce quando il fondo arriva a metà. Lo scroll scrive una variabile sola,
 * `--progress`, che parte da 0, e ogni lettera ne ricava l'opacità in CSS: niente render né valori per lettera. Il
 * lettore di schermo legge il testo intero, una volta. Con «riduci movimento», e senza JavaScript, è pieno
 */
export function ScrollText({ text, className = "" }: Props) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  useMotionValueEvent(scrollYProgress, "change", (latest) => ref.current?.style.setProperty("--progress", `${latest}`));
  // La lettera alla posizione `at` si accende fra `at` ed `at + EDGE`, su `steps` passi. Lo spazio conta come una
  // lettera, così le parole si accendono una dopo l'altra
  const steps = text.length + EDGE;
  const words = text.split(" ").map((word, index, all) => ({
    word,
    at: all.slice(0, index).reduce((sum, previous) => sum + previous.length + 1, 0),
  }));

  return (
    <p ref={ref} className={`[--progress:0] ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map(({ word, at }) => (
          // Le parole di un testo non cambiano: la posizione è la loro identità. Una parola non va a capo a metà
          <Fragment key={at}>
            <span className="inline-block">
              {[...word].map((letter, offset) => (
                <span
                  key={offset}
                  className="motion-reduce:opacity-100! noscript:opacity-100!"
                  style={{ opacity: `clamp(0.2, 0.2 + 0.8 * (var(--progress) * ${steps} - ${at + offset}) / ${EDGE}, 1)` }}
                >
                  {letter}
                </span>
              ))}
            </span>{" "}
          </Fragment>
        ))}
      </span>
    </p>
  );
}
