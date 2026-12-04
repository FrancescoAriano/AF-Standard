"use client";

import { motion, type MotionValue, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

import { FadeImage } from "@/components/fade-image";

/**
 * Le misure della guida, per colonna: da dove parte, sopra la scena, e quanto scende mentre la scena attraversa lo
 * schermo. La prima e la terza vanno più piano, così le colonne si sfalsano
 */
const COLUMNS = [
  { className: "-top-[45%]", travel: "200vh" },
  { className: "-top-[95%]", travel: "330vh" },
  { className: "-top-[45%] hidden sm:flex", travel: "125vh" },
  { className: "-top-[75%] hidden sm:flex", travel: "300vh" },
];

type Image = { src: string; alt: string };

/**
 * Una galleria in quattro colonne che scendono a velocità diverse mentre la scena attraversa lo schermo: la guida
 * «Smooth Parallax Scroll» di Olivier Larose. Le immagini si dividono fra le colonne in ordine, tre per colonna con
 * dodici, e sotto `sm` si vedono le prime due colonne. Con «riduci movimento» e senza JavaScript le immagini sono una
 * griglia ferma, tutte, anche sotto `sm`
 */
export function ParallaxColumns({ images }: { images: Image[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  // Un'immagine è alta quanto la colonna divisa per quante ne ha, e stretta: una foto orizzontale (3:2) si taglia ai
  // lati, e il browser ne sceglie una larga una volta e mezza la sua altezza
  const sizes = `${Math.ceil((175 * 1.5) / Math.ceil(images.length / COLUMNS.length))}vh`;

  return (
    <div
      ref={ref}
      className="relative flex h-[175vh] gap-[2vw] overflow-hidden p-[2vw] motion-reduce:grid motion-reduce:h-auto motion-reduce:grid-cols-2 noscript:grid noscript:h-auto noscript:grid-cols-2 sm:motion-reduce:grid-cols-4 sm:noscript:grid-cols-4"
    >
      {COLUMNS.map((column, index) => (
        // Le colonne non cambiano: la posizione è la loro identità
        <Column
          key={index}
          images={images.filter((_, position) => position % COLUMNS.length === index)}
          progress={scrollYProgress}
          sizes={sizes}
          {...column}
        />
      ))}
    </div>
  );
}

type ColumnProps = {
  images: Image[];
  progress: MotionValue<number>;
  sizes: string;
  className: string;
  travel: string;
};

function Column({ images, progress, sizes, className, travel }: ColumnProps) {
  const y = useTransform(progress, [0, 1], ["0vh", travel]);

  return (
    <motion.div
      style={{ y }}
      className={`relative flex h-full min-w-0 flex-1 flex-col gap-[2vw] motion-reduce:contents! noscript:contents! ${className}`}
    >
      {images.map((image, index) => (
        // Le immagini non cambiano: la posizione è la loro identità, anche con due immagini uguali
        <div
          key={index}
          className="relative h-full bg-current/5 motion-reduce:aspect-3/4 motion-reduce:h-auto noscript:aspect-3/4 noscript:h-auto"
        >
          <FadeImage src={image.src} alt={image.alt} fill sizes={sizes} className="object-cover" />
        </div>
      ))}
    </motion.div>
  );
}
