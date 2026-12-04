"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import Swiper from "swiper";
import { A11y, Keyboard, Navigation, Pagination } from "swiper/modules";

import { FillButton } from "./fill-button";

import "swiper/css";
import "swiper/css/a11y";
import "swiper/css/pagination";

type Props = {
  /** Una slide per elemento, ognuno con la sua `key` */
  slides: ReactNode[];
  /** I nomi delle frecce */
  labels: { previous: string; next: string };
  /**
   * Le classi di ogni slide. Senza, una slide è larga quanto il carosello e se ne vede una per volta; con una larghezza
   * (`w-80!`) ne stanno affiancate quante ne entrano, alte uguali con `h-auto!`, e lo spazio fra loro è il loro margine
   * (`mr-6 last:mr-0`), che Swiper conta. Il CSS di Swiper non sta in un layer e vince sulle classi di Tailwind: per
   * questo il `!` su ciò che lui imposta, larghezza e altezza
   */
  slide?: string;
  /** L'istanza di Swiper, per chi lo porta a una slide (`Gallery`) */
  ref?: RefObject<Swiper | null>;
};

/**
 * Un carosello (D12) che scorre col mouse, col tocco, con le frecce della tastiera e coi bottoni, e una barra che si
 * riempie man mano che si va avanti; in fondo e in cima il bottone che non serve è spento. Sopra le slide il cursore
 * dice «Trascina», se una slide non dice altro (`data-cursor`). Con «riduci movimento» le slide cambiano senza
 * scorrere; senza JavaScript scorrono in orizzontale, senza bottoni. Il modulo `A11y` di Swiper annuncia la slide. Il
 * server rende il markup di Swiper e il browser lo monta in un effetto: `<Swiper>` di `swiper/react` crea l'istanza
 * durante il render, e il suo `Date.now()` ferma il prerender con Cache Components
 */
export function Carousel({ slides, labels, slide = "", ref }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  // Anche quando Activity rimostra la pagina; quando la nasconde, Swiper toglie classi e stili che ha messo
  useEffect(() => {
    if (!container.current) return;
    const instance = new Swiper(container.current, {
      modules: [A11y, Keyboard, Navigation, Pagination],
      // Ogni slide è larga quanto dice il CSS: tutto il carosello, o la misura di `slide`
      slidesPerView: "auto",
      grabCursor: true,
      navigation: { prevEl: previous.current, nextEl: next.current },
      pagination: { type: "progressbar", el: bar.current },
      // Le frecce cambiano slide quando il carosello è sullo schermo; Pagina su e giù restano alla pagina
      keyboard: { enabled: true, pageUpDown: false },
      a11y: { prevSlideMessage: labels.previous, nextSlideMessage: labels.next },
      speed: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600,
    });
    if (ref) ref.current = instance;
    // Il cursore dice «Trascina» (`Cursor`) solo dove c'è da scorrere: con tutte le slide in vista Swiper si blocca
    const element = container.current;
    function label() {
      if (instance.isLocked) element.removeAttribute("data-cursor");
      else element.setAttribute("data-cursor", "drag");
    }
    label();
    instance.on("lock", label);
    instance.on("unlock", label);
    return () => {
      instance.destroy(true, true);
      if (ref) ref.current = null;
    };
  }, [labels.previous, labels.next, ref]);

  return (
    // I colori della barra stanno qui: il CSS di Swiper, che arriva dopo `globals.css`, li riscrive su `:root`
    <div className="grid gap-4 [--swiper-pagination-progressbar-bg-color:color-mix(in_srgb,currentColor_20%,transparent)] [--swiper-pagination-progressbar-size:2px] [--swiper-theme-color:var(--accent)]">
      <div ref={container} className="swiper w-full noscript:overflow-x-auto!">
        <div className="swiper-wrapper">
          {slides.map((content, index) => (
            // Le slide non cambiano: la posizione è la loro identità
            <div key={index} className={`swiper-slide ${slide}`}>
              {content}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-4 noscript:hidden">
        <FillButton ref={previous} aria-label={labels.previous} className="size-12 shrink-0">
          <ChevronLeft aria-hidden="true" />
        </FillButton>
        {/* Swiper mette la barra assoluta, larga quanto chi la contiene */}
        <div className="relative h-0.5 flex-1">
          <div ref={bar} />
        </div>
        <FillButton ref={next} aria-label={labels.next} className="size-12 shrink-0">
          <ChevronRight aria-hidden="true" />
        </FillButton>
      </div>
    </div>
  );
}
