"use client";

import { type RefObject, useEffect, useState } from "react";

/** Quanto la pagina deve stare ferma perché l'invito compaia, in millisecondi */
const IDLE = 1500;

type Props = {
  /** Il testo, come «Continua a scorrere» */
  label: string;
  /** La scena col palco fermo, nel cui palco sta l'invito */
  scene: RefObject<HTMLElement | null>;
  /**
   * Dove sta. Se non si dice altro, in fondo ai `svh` dello schermo, nel palco fermo sotto la testata
   * (`--header-bottom`): in fondo a un palco alto `100vh`, su iPhone la barra di Safari aperta lo coprirebbe
   */
  className?: string;
};

/**
 * L'invito a continuare a scorrere, nel palco fermo di una scena (`ScrollText` con `screens`, `HorizontalScroll`), per
 * chi si ferma e crede che la pagina sia finita: compare solo dopo 1,5 s di pagina ferma, col palco fermo e almeno un
 * quarto di schermo di scena ancora da scorrere, e se ne va al primo scroll, così chi scorre non lo vede mai. È solo
 * testo, il cui colore pulsa piano (`animate-pulse-muted` di `globals.css`); nascosto, è alto uguale e la sua animazione
 * senza fine si ferma, o in Chromium ricalcolerebbe lo stile della pagina a ogni fotogramma. Il lettore di schermo non
 * lo legge, perché dice ciò che lo scroll già mostra. Con «riduci movimento», dove le scene non stanno ferme, e senza
 * JavaScript non compare
 */
export function ScrollHint({
  label,
  scene,
  className = "absolute inset-x-0 bottom-[calc(100%-100svh+var(--header-bottom)+clamp(16px,3.5vh,32px))]",
}: Props) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function wait() {
      setShown(false);
      clearTimeout(timer);
      timer = setTimeout(() => {
        const box = scene.current?.getBoundingClientRect();
        // Il palco si ferma dove si fermano le ancore, sotto la testata (`scroll-padding-top`)
        const top = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        setShown(!!box && box.top <= top + 1 && box.bottom > innerHeight * 1.25);
      }, IDLE);
    }
    wait();
    addEventListener("scroll", wait, { passive: true });
    return () => {
      clearTimeout(timer);
      removeEventListener("scroll", wait);
    };
  }, [scene]);

  // La riga è alta quanto le maiuscole (`text-box`), così lo spazio sopra di lei è quello che si vede
  return (
    <div
      aria-hidden="true"
      data-shown={shown || undefined}
      className={`pointer-events-none invisible text-center text-[11px] leading-none uppercase [text-box:trim-both_cap_alphabetic] tracking-[0.2em] opacity-0 transition-[opacity,visibility] duration-500 data-shown:visible data-shown:animate-pulse-muted data-shown:opacity-100 ${className}`}
    >
      {label}
    </div>
  );
}
