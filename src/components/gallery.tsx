"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Swiper from "swiper";
import { A11y, Keyboard, Navigation, Pagination } from "swiper/modules";

import { FadeImage } from "./fade-image";
import { FillButton } from "./fill-button";
import { Lightbox } from "./lightbox";

import "swiper/css";
import "swiper/css/a11y";
import "swiper/css/pagination";

type Props = {
  images: { src: string; alt: string }[];
  /** I nomi delle frecce, e i testi della lightbox (`counter` con `{current}` e `{total}`) */
  labels: { previous: string; next: string; open: string; lightbox: string; close: string; counter: string };
};

/**
 * Una galleria (D12) che scorre col mouse, col tocco, con le frecce della tastiera e coi bottoni, e una barra che si
 * riempie man mano che si va avanti. Con «riduci movimento» le immagini cambiano senza scorrere; senza JavaScript
 * scorrono in orizzontale, senza bottoni. Il modulo `A11y` di Swiper annuncia l'immagine. Il server rende il markup di
 * Swiper e il browser lo monta in un effetto: `<Swiper>` di `swiper/react` crea l'istanza durante il render, e il suo
 * `Date.now()` ferma il prerender con Cache Components. Ogni immagine è un link al suo file, che con JavaScript la apre a
 * tutto schermo (`Lightbox`); chiudendo, la galleria va all'ultima foto vista
 */
export function Gallery({ images, labels }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const swiper = useRef<Swiper>(null);
  const [open, setOpen] = useState<number | null>(null);

  // Anche quando Activity rimostra la pagina; quando la nasconde, Swiper toglie classi e stili che ha messo
  useEffect(() => {
    if (!container.current) return;
    const instance = new Swiper(container.current, {
      modules: [A11y, Keyboard, Navigation, Pagination],
      navigation: { prevEl: previous.current, nextEl: next.current },
      pagination: { type: "progressbar", el: bar.current },
      // Le frecce cambiano immagine quando la galleria è sullo schermo; Pagina su e giù restano alla pagina
      keyboard: { enabled: true, pageUpDown: false },
      a11y: { prevSlideMessage: labels.previous, nextSlideMessage: labels.next },
      speed: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500,
    });
    swiper.current = instance;
    return () => {
      instance.destroy(true, true);
      swiper.current = null;
    };
  }, [labels.previous, labels.next]);

  return (
    // I colori della barra stanno qui: il CSS di Swiper, che arriva dopo `globals.css`, li riscrive su `:root`
    <div className="grid gap-4 [--swiper-pagination-progressbar-bg-color:color-mix(in_srgb,currentColor_20%,transparent)] [--swiper-pagination-progressbar-size:2px] [--swiper-theme-color:var(--accent)]">
      {/* Il CSS di Swiper non sta in un layer e vince sulle classi di Tailwind: per questo il `!` */}
      <div ref={container} className="swiper w-full noscript:overflow-x-auto!">
        <div className="swiper-wrapper">
          {images.map(({ src, alt }, index) => (
            <div key={src} className="swiper-slide">
              {/* Senza JavaScript il link apre il file dell'immagine */}
              <a
                href={src}
                aria-label={`${labels.open}: ${alt}`}
                data-cursor="open"
                onClick={(event) => {
                  event.preventDefault();
                  setOpen(index);
                }}
                className="relative block aspect-3/2 bg-current/5"
              >
                <FadeImage src={src} alt={alt} fill sizes="(min-width: 64rem) 64rem, 100vw" className="object-cover" />
              </a>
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
      <Lightbox
        images={images}
        index={open}
        onChange={(index) => {
          // Chiusa, la galleria va all'ultima foto vista, e il focus al suo link: Swiper non lo dà al link col clic
          if (index === null && open !== null) {
            swiper.current?.slideTo(open);
            container.current?.querySelectorAll("a")[open]?.focus({ preventScroll: true });
          }
          setOpen(index);
        }}
        labels={{ ...labels, label: labels.lightbox }}
      />
    </div>
  );
}
