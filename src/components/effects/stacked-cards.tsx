"use client";

import { motion, type MotionValue, useScroll, useTransform } from "motion/react";
import { type ReactNode, useRef } from "react";

/** Quanto ogni scheda sta sotto la precedente, e quanto ognuna si rimpicciolisce per ogni scheda che la copre */
const OFFSET = 25;
const SHRINK = 0.05;

/**
 * Schede che si impilano scorrendo: la guida «Cards Parallax» di Olivier Larose. Ognuna resta ferma (`sticky`) al
 * centro dello schermo sotto il marquee, 25 px più giù della precedente, e mentre arrivano le altre si rimpicciolisce:
 * la prima del 5% per ogni scheda dopo di lei. Un elenco ordinato, una voce per scheda, con l'aspetto che le dà chi lo
 * usa. Con «riduci movimento» e senza JavaScript si impilano lo stesso, perché è lo scroll, ma non cambiano misura
 */
export function StackedCards({ cards }: { cards: ReactNode[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  return (
    <ol ref={ref}>
      {cards.map((card, index) => (
        // Le schede non cambiano: la posizione è la loro identità
        <Card key={index} index={index} count={cards.length} progress={scrollYProgress}>
          {card}
        </Card>
      ))}
    </ol>
  );
}

type CardProps = { children: ReactNode; index: number; count: number; progress: MotionValue<number> };

function Card({ children, index, count, progress }: CardProps) {
  // Comincia a rimpicciolirsi quando arriva la sua parte di scroll, e finisce con la scena
  const scale = useTransform(progress, [index / count, 1], [1, 1 - (count - index - 1) * SHRINK]);

  return (
    <li className="sticky top-(--marquee-height) flex h-[calc(100vh-var(--marquee-height))] items-center justify-center px-6">
      <motion.div
        style={{ scale, top: `calc(-5vh + ${index * OFFSET}px)` }}
        className="relative w-full max-w-5xl origin-top motion-reduce:transform-none! noscript:transform-none!"
      >
        {children}
      </motion.div>
    </li>
  );
}
