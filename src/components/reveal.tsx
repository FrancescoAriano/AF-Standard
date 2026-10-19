"use client";

import { type ReactNode, type RefObject, useEffect, useRef } from "react";

type Props = {
  children: ReactNode;
  /** In secondi, per sfalsare i blocchi vicini */
  delay?: number;
  className?: string;
};

/**
 * Fa aspettare un elemento sotto lo schermo, ogni volta che ci finisce (D12): lo segna con `data-waiting` quando è tutto
 * sotto lo schermo, e lo libera quando sale di un decimo dello schermo, o quando il focus entra in lui. Chi lo usa,
 * finché aspetta, toglie l'entrata e lo tiene nascosto in CSS, così l'entrata riparte da capo ogni volta che arriva dal
 * basso. Uno già sullo schermo non aspetta, e risalendo ciò che si è visto resta: sopra lo schermo non torna ad
 * aspettare, che nascosto scenderebbe e potrebbe rientrare, in un ciclo. Con `selector` aspettano invece, ognuno per
 * sé, i discendenti che trova, come le schede di una striscia che passa da destra a sinistra (`HorizontalScroll`): a
 * destra dello schermo aspettano anche loro, ed entrano quando arrivano; passate a sinistra restano, come ciò che è
 * sopra. Vale anche quando Activity rimostra la pagina: le sue entrate ripartono, e quelle sotto lo schermo tornano ad
 * aspettare
 */
export function useWaiting(ref: RefObject<HTMLElement | null>, selector?: string) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const elements = selector ? [...root.querySelectorAll<HTMLElement>(selector)] : [root];
    const enter = (target: EventTarget | null) => {
      if (target instanceof HTMLElement) delete target.dataset.waiting;
    };
    const show = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) enter(entry.target);
      },
      // Entra quando è salito di un decimo dello schermo
      { rootMargin: "0px 0px -10% 0px" },
    );
    // Fuori dallo schermo, e né sopra né a sinistra: sotto, o a destra
    const hide = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, boundingClientRect: box } of entries) {
        if (target instanceof HTMLElement && !isIntersecting && box.bottom > 0 && box.right > 0) {
          target.dataset.waiting = "";
        }
      }
    });
    // O quando la tastiera porta il focus dentro di lui: Firefox scorre solo fino al bordo dello schermo, e il focus
    // resterebbe su un link trasparente
    const focus = (event: FocusEvent) => enter(event.currentTarget);
    for (const element of elements) {
      show.observe(element);
      hide.observe(element);
      element.addEventListener("focusin", focus);
    }
    return () => {
      show.disconnect();
      hide.disconnect();
      for (const element of elements) {
        element.removeEventListener("focusin", focus);
        delete element.dataset.waiting;
      }
    };
  }, [ref, selector]);
}

/**
 * Un blocco che sale comparendo (D12). L'entrata è in CSS: un blocco sullo schermo entra col primo disegno, senza
 * aspettare JavaScript; uno ancora sotto aspetta di arrivarci (`useWaiting`), poi entra. Con «riduci movimento» è
 * fermo, e senza JavaScript entra col primo disegno, sullo schermo o no
 */
export function Reveal({ children, delay = 0, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useWaiting(ref);

  return (
    <div
      ref={ref}
      style={delay ? { animationDelay: `${delay}s` } : undefined}
      className={`animate-enter motion-reduce:animate-none motion-safe:data-waiting:animate-none motion-safe:data-waiting:translate-y-10 motion-safe:data-waiting:opacity-0 ${className}`}
    >
      {children}
    </div>
  );
}
