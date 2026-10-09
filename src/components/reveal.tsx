"use client";

import { type ReactNode, type RefObject, useEffect, useRef } from "react";

type Props = {
  children: ReactNode;
  /** In secondi, per sfalsare i blocchi vicini */
  delay?: number;
  className?: string;
};

/**
 * Fa aspettare un elemento che nasce sotto lo schermo: lo segna con `data-waiting` finché non sale di un decimo dello
 * schermo, o finché il focus non entra in lui. Chi lo usa, finché aspetta, toglie l'entrata e lo tiene nascosto in CSS, così l'entrata riparte da capo
 * quando arriva. Uno già sullo schermo non aspetta. Vale anche quando Activity rimostra la pagina: le sue entrate
 * ripartono, e quelle sotto lo schermo tornano ad aspettare
 */
export function useWaiting(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = ref.current;
    if (!element || element.getBoundingClientRect().top < innerHeight) return;
    element.dataset.waiting = "";
    function enter() {
      delete element?.dataset.waiting;
      observer.disconnect();
      element?.removeEventListener("focusin", enter);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) enter();
      },
      // Entra quando è salito di un decimo dello schermo
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(element);
    // O quando la tastiera porta il focus dentro di lui: Firefox scorre solo fino al bordo dello schermo, e il focus
    // resterebbe su un link trasparente
    element.addEventListener("focusin", enter);
    return () => {
      observer.disconnect();
      element.removeEventListener("focusin", enter);
      delete element.dataset.waiting;
    };
  }, [ref]);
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
