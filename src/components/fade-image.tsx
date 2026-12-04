"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef } from "react";

/**
 * Un'immagine che arriva scorrendo e compare in dissolvenza quando è caricata ed è sullo schermo per metà: la guida
 * «Placeholder guide using Next Image» di Olivier Larose, in 0,25 s con la sua curva. Prima si vede il fondo del
 * contenitore (`bg-current/5`). Un'immagine già sullo schermo quando la pagina parte resta com'è, senza aspettare
 * JavaScript; con «riduci movimento» compare senza dissolvenza, senza JavaScript si vede e basta. Le prop sono quelle
 * di `next/image`
 */
export function FadeImage({ alt, className = "", ...props }: ImageProps) {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = ref.current;
    if (!image || image.getBoundingClientRect().top < innerHeight) return;
    image.dataset.waiting = "";
    let seen = false;
    const show = () => {
      if (seen && image.complete) delete image.dataset.waiting;
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || entry.intersectionRatio < 0.5) return;
        seen = true;
        observer.disconnect();
        show();
      },
      { threshold: 0.5 },
    );
    observer.observe(image);
    image.addEventListener("load", show);
    return () => {
      observer.disconnect();
      image.removeEventListener("load", show);
      delete image.dataset.waiting;
    };
  }, []);

  return (
    <Image
      ref={ref}
      alt={alt}
      {...props}
      className={`transition-opacity duration-250 ease-[cubic-bezier(0.3,0.2,0.2,0.8)] data-waiting:opacity-0 motion-reduce:transition-none ${className}`}
    />
  );
}
