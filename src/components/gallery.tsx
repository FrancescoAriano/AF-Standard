"use client";

import { useRef, useState } from "react";
import type Swiper from "swiper";

import { Carousel } from "./carousel";
import { FadeImage } from "./fade-image";
import { Lightbox } from "./lightbox";

type Props = {
  images: { src: string; alt: string }[];
  /** I nomi delle frecce, e i testi della lightbox (`counter` con `{current}` e `{total}`) */
  labels: { previous: string; next: string; open: string; lightbox: string; close: string; counter: string };
};

/**
 * Una galleria (D12): un `Carousel` con un'immagine per volta. Ogni immagine è un link al suo file, che con JavaScript
 * la apre a tutto schermo (`Lightbox`); chiudendo, la galleria va all'ultima foto vista
 */
export function Gallery({ images, labels }: Props) {
  const swiper = useRef<Swiper>(null);
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <Carousel
        ref={swiper}
        labels={labels}
        slides={images.map(({ src, alt }, index) => (
          // Senza JavaScript il link apre il file dell'immagine
          <a
            key={src}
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
        ))}
      />
      <Lightbox
        images={images}
        index={open}
        onChange={(index) => {
          // Chiusa, la galleria va all'ultima foto vista, e il focus al suo link: Swiper non lo dà al link col clic
          if (index === null && open !== null) {
            swiper.current?.slideTo(open);
            swiper.current?.slides[open]?.querySelector("a")?.focus({ preventScroll: true });
          }
          setOpen(index);
        }}
        labels={{ ...labels, label: labels.lightbox }}
      />
    </>
  );
}
