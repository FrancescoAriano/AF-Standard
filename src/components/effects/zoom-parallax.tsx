"use client";

import { motion, type MotionValue, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

import { FadeImage } from "@/components/fade-image";

/**
 * Le misure della guida: dove sta ogni immagine intorno a quella al centro, quanto è larga (in `vw`) e di quanto
 * cresce. La prima, un quarto dello schermo per lato, cresciuta di 4 lo copre
 */
const SPOTS = [
  { scale: 4, width: 25, className: "h-[25vh]" },
  { scale: 5, width: 35, className: "-top-[30vh] left-[5vw] h-[30vh]" },
  { scale: 6, width: 20, className: "-top-[10vh] -left-[25vw] h-[45vh]" },
  { scale: 5, width: 25, className: "left-[27.5vw] h-[25vh]" },
  { scale: 6, width: 20, className: "top-[27.5vh] left-[5vw] h-[25vh]" },
  { scale: 8, width: 30, className: "top-[27.5vh] -left-[22.5vw] h-[25vh]" },
  { scale: 9, width: 15, className: "top-[22.5vh] left-[25vw] h-[15vh]" },
];

type Image = { src: string; alt: string };

/**
 * Fino a sette immagini in un collage intorno alla prima, che scorrendo crescono finché la prima copre lo schermo e le
 * altre escono dai bordi: la guida «Zoom Parallax» di Olivier Larose. La scena è alta tre schermi e il collage resta
 * fermo (`sticky`) mentre la si scorre. Cresce un livello grande quanto lo schermo, non l'immagine, così ognuna si
 * allontana dal centro senza coprire le altre. Con «riduci movimento» e senza JavaScript il collage resta com'è, alto
 * uno schermo
 */
export function ZoomParallax({ images }: { images: Image[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  return (
    <div ref={ref} className="relative h-[300vh] motion-reduce:h-auto noscript:h-auto">
      <div className="sticky top-0 h-screen overflow-hidden">
        {images.slice(0, SPOTS.length).map((image, index) => (
          // Le immagini non cambiano: la posizione è la loro identità, anche con due immagini uguali
          <Spot key={index} image={image} progress={scrollYProgress} {...SPOTS[index]} />
        ))}
      </div>
    </div>
  );
}

type SpotProps = { image: Image; progress: MotionValue<number>; scale: number; width: number; className: string };

function Spot({ image, progress, scale, width, className }: SpotProps) {
  const grown = useTransform(progress, [0, 1], [1, scale]);

  return (
    <motion.div
      style={{ scale: grown }}
      className="absolute inset-0 flex items-center justify-center motion-reduce:transform-none! noscript:transform-none!"
    >
      <div style={{ width: `${width}vw` }} className={`relative bg-current/5 ${className}`}>
        {/*
          Scorrendo cresce fino a coprire lo schermo, o oltre, e quindi scarica l'immagine larga quanto lo schermo:
          ferma, con «riduci movimento» e senza JavaScript, quella larga quanto il suo riquadro
        */}
        <FadeImage
          src={image.src}
          alt={image.alt}
          fill
          sizes={`(prefers-reduced-motion: reduce) ${width}vw, (scripting: none) ${width}vw, 100vw`}
          className="object-cover"
        />
      </div>
    </motion.div>
  );
}
