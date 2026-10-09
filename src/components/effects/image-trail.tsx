"use client";

import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { type PointerEvent, type ReactNode, useLayoutEffect, useRef, useState } from "react";

/** Ogni quanti pixel di strada della freccia compare un'immagine, e quante ne restano sullo schermo */
const STEP = 120;
const KEEP = 8;

/** Le immagini della scia di un riquadro, nell'ordine in cui tornano */
function pictures(box: HTMLElement | null) {
  return [...(box?.querySelectorAll<HTMLElement>("[data-trail]") ?? [])];
}

/** Un'immagine compare subito; quando sparisce, si dissolve (la transizione della sua classe) */
function show(picture: HTMLElement) {
  picture.style.transitionDuration = "0s";
  picture.style.opacity = "1";
  picture.style.visibility = "visible";
}

function fade(picture: HTMLElement) {
  picture.style.transitionDuration = "";
  picture.style.opacity = "";
  picture.style.visibility = "";
}

/** La scia sparisce */
function hide(box: HTMLElement | null) {
  for (const picture of pictures(box)) fade(picture);
}

type Props = {
  /** Gli indirizzi delle immagini, decorative: tornano in giro, quindi ne basta qualcuna */
  images: string[];
  /** Ciò che sta nel riquadro, sopra la scia */
  children: ReactNode;
  className?: string;
};

/**
 * Un riquadro dove la freccia del mouse lascia una scia di immagini: la guida «Mouse Image Gallery» di Olivier Larose.
 * Ogni 120 pixel di strada ne compare una sotto la freccia, sopra le altre, e quando sono più di otto sparisce la più
 * vecchia; le immagini tornano in giro, e quando la freccia esce dal riquadro la scia sparisce. Compaiono di colpo e
 * spariscono in dissolvenza. Le immagini si caricano al primo movimento del mouse, e il riquadro le taglia ai bordi.
 * Col tocco, con «riduci movimento» e senza JavaScript il riquadro mostra solo `children`
 */
export function ImageTrail({ images, children, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // Le immagini ci sono dal primo movimento del mouse
  const [armed, setArmed] = useState(false);
  const reduced = useReducedMotion();
  // Dov'era la freccia, quanta strada ha fatto dall'ultima immagine, e quante ne sono comparse
  const last = useRef<{ x: number; y: number } | null>(null);
  const distance = useRef(0);
  const shown = useRef(0);

  // Quando Activity nasconde la pagina la freccia non esce dal riquadro: la scia sparisce qui
  useLayoutEffect(() => {
    const box = ref.current;
    return () => hide(box);
  }, []);

  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || reduced || images.length === 0) return;
    setArmed(true);
    const { clientX: x, clientY: y } = event;
    if (last.current) distance.current += Math.hypot(x - last.current.x, y - last.current.y);
    last.current = { x, y };
    const all = pictures(ref.current);
    if (distance.current < STEP || all.length === 0) return;
    distance.current = 0;
    // Via la più vecchia; con otto immagini o meno restano tutte, e quella che torna si sposta
    const oldest = shown.current >= KEEP && all.length > KEEP ? all[(shown.current - KEEP) % all.length] : null;
    if (oldest) fade(oldest);
    const picture = all[shown.current % all.length];
    if (!picture) return;
    const box = event.currentTarget.getBoundingClientRect();
    picture.style.left = `${x - box.left}px`;
    picture.style.top = `${y - box.top}px`;
    picture.style.zIndex = `${shown.current}`;
    show(picture);
    shown.current += 1;
  }

  function leave() {
    hide(ref.current);
    last.current = null;
    distance.current = 0;
  }

  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={`relative overflow-hidden ${className}`}>
      {armed && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 isolate">
          {images.map((src, index) => (
            // Un'immagine può tornare due volte nell'elenco: la posizione è la sua identità
            <div
              key={index}
              data-trail
              // Sparendo si dissolve in 0,5 s, e resta visibile finché non è trasparente
              className="invisible absolute aspect-3/4 w-[clamp(8rem,14vw,14rem)] -translate-1/2 bg-current/5 opacity-0 transition-[opacity,visibility] duration-500 ease-out"
            >
              <Image src={src} alt="" fill sizes="14rem" className="object-cover" />
            </div>
          ))}
        </div>
      )}
      <div className="relative">{children}</div>
    </div>
  );
}
