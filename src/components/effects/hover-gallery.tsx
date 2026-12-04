"use client";

import { motion, useReducedMotion, useSpring } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { type PointerEvent, useLayoutEffect, useState } from "react";

import { dot } from "@/lib/pointer";

/** La molla dell'anteprima, più lenta del punto del cursore, che le sta davanti */
const LAG = { stiffness: 150, damping: 25, mass: 0.5 };

/** Come l'anteprima compare e sparisce: le curve della guida */
const OPEN = { duration: 0.5, ease: [0.76, 0, 0.24, 1] } as const;
const CLOSE = { duration: 0.5, ease: [0.32, 0, 0.67, 0] } as const;

type Props = {
  /** `image` è solo l'indirizzo: l'anteprima è decorativa, la riga ha già il titolo */
  items: {
    title: string;
    text: string | null;
    image: string | null;
    link: { label: string; href: string; target: string | null } | null;
  }[];
};

/**
 * Un elenco, una riga per voce, con un'anteprima che segue il mouse: la guida «Project Gallery Mouse Hover» di Olivier
 * Larose. Sopra una riga il titolo si sposta a sinistra e il testo a destra, sbiadendo, e l'anteprima cresce dal punto
 * del cursore (`src/lib/pointer.ts`) e lo insegue con una molla più lenta della sua; da una riga all'altra le immagini
 * scorrono fino a quella della riga. Il link di una riga la copre tutta, e lì il cursore dice «Apri». L'anteprima c'è
 * solo col puntatore fine, ed è fissa sullo schermo, così non allarga la pagina; le sue immagini si caricano alla prima
 * riga sotto il mouse. Con «riduci movimento» sta sulla freccia e compare senza crescere
 */
export function HoverGallery({ items }: Props) {
  // La riga sotto il mouse, `null` fuori dall'elenco; l'ultima resta in `shown`, così l'anteprima sparisce con lei
  const [active, setActive] = useState<number | null>(null);
  const [shown, setShown] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const x = useSpring(dot.x, LAG);
  const y = useSpring(dot.y, LAG);
  const open = active !== null && Boolean(items[active]?.image);

  // Quando Activity nasconde la pagina la freccia non esce dall'elenco: l'anteprima si chiude qui
  useLayoutEffect(() => () => setActive(null), []);

  function enter(event: PointerEvent, index: number) {
    if (event.pointerType !== "mouse") return;
    setActive(index);
    setShown(index);
  }

  return (
    <div onPointerLeave={() => setActive(null)}>
      <ul>
        {items.map((item, index) => (
          // Le righe non cambiano: la posizione è la loro identità
          <li
            key={index}
            onPointerEnter={(event) => enter(event, index)}
            className="group/row relative grid gap-4 border-t border-current/15 py-8 last:border-b sm:grid-cols-2 sm:gap-8 sm:py-12"
          >
            <h3 className="text-3xl text-balance transition duration-500 ease-out-quint group-hover/row:-translate-x-2.5 group-hover/row:opacity-50 motion-reduce:transition-none sm:text-5xl">
              {item.title}
            </h3>
            {/* Si sposta il testo, non chi contiene il link: diventerebbe il riquadro del suo `::after` */}
            <div className="grid content-start justify-items-start gap-4">
              {item.text && (
                <p className="text-lg text-pretty transition duration-500 ease-out-quint group-hover/row:translate-x-2.5 group-hover/row:opacity-50 motion-reduce:transition-none">
                  {item.text}
                </p>
              )}
              {item.link && (
                <Link
                  href={item.link.href}
                  target={item.link.target ?? undefined}
                  data-cursor="open"
                  className="link text-sm uppercase tracking-widest after:absolute after:inset-0"
                >
                  {item.link.label}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
      <motion.div
        aria-hidden="true"
        data-preview
        style={reduced ? { x: dot.x, y: dot.y } : { x, y }}
        initial={false}
        animate={{ scale: open ? 1 : 0 }}
        transition={reduced ? { duration: 0 } : open ? OPEN : CLOSE}
        className="pointer-events-none fixed top-0 left-0 z-30 hidden h-60 w-80 -translate-1/2 overflow-hidden bg-background pointer-fine:block"
      >
        {shown !== null && (
          <div
            className="h-full transition-transform duration-600 ease-[cubic-bezier(0.76,0,0.24,1)] motion-reduce:transition-none"
            style={{ transform: `translateY(${-shown * 100}%)` }}
          >
            {items.map((item, index) => (
              <div key={index} className="relative h-full bg-current/5">
                {item.image && <Image src={item.image} alt="" fill sizes="20rem" className="object-cover" />}
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
