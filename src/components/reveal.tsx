"use client";

import { type ReactNode, useEffect, useRef } from "react";

type Props = {
  children: ReactNode;
  /** In secondi, per sfalsare i blocchi vicini */
  delay?: number;
  className?: string;
};

/**
 * Un blocco che sale comparendo (D12). L'entrata è in CSS: un blocco sullo schermo entra col primo disegno, senza
 * aspettare JavaScript; uno ancora sotto aspetta di arrivarci (`data-waiting`), poi entra. Con «riduci movimento» è
 * fermo, e senza JavaScript entra col primo disegno, sullo schermo o no
 */
export function Reveal({ children, delay = 0, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // Anche quando Activity rimostra la pagina: le sue entrate ripartono, e quelle sotto lo schermo tornano ad aspettare
  useEffect(() => {
    const element = ref.current;
    if (!element || element.getBoundingClientRect().top < innerHeight) return;
    element.dataset.waiting = "";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        delete element.dataset.waiting;
        observer.disconnect();
      },
      // Entra quando è salito di un decimo dello schermo
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      delete element.dataset.waiting;
    };
  }, []);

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
