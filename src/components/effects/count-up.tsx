"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useLocale } from "next-intl";
import { useEffect, useRef } from "react";

/** In quanti secondi arriva al numero, con `ease-out-quint` */
const DURATION = 2.5;
const EASE = [0.22, 1, 0.36, 1] as const;

/** Le cifre nella forma della lingua, coi decimali del valore: 98 conta per interi, 4,5 per decimi */
function formatter(locale: string, value: number) {
  const digits = String(value).split(".")[1]?.length ?? 0;
  return new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format;
}

/**
 * Un numero che conta da zero in 2,5 s quando arriva sullo schermo. Il numero finale sta nell'HTML: lo legge il lettore
 * di schermo, e si vede senza JavaScript, con «riduci movimento» e quando il numero è già sullo schermo all'arrivo della
 * pagina, come le entrate di `reveal.tsx`. Mentre conta tiene la larghezza del numero finale
 */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const locale = useLocale();
  const format = formatter(locale, value);
  const count = useMotionValue(value);
  const text = useTransform(count, (latest) => format(latest));

  // Anche quando Activity rimostra la pagina: un numero sotto lo schermo torna a zero e aspetta
  useEffect(() => {
    const element = ref.current;
    if (!element || element.getBoundingClientRect().top < innerHeight) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    count.set(0);
    let counting: ReturnType<typeof animate> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        counting = animate(count, value, { duration: DURATION, ease: EASE });
      },
      // Come `useWaiting`: quando è salito di un decimo dello schermo
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      counting?.stop();
      count.set(value);
    };
  }, [count, value]);

  return (
    <span ref={ref} className="inline-block tabular-nums" style={{ minWidth: `${format(value).length}ch` }}>
      <span className="sr-only">{format(value)}</span>
      <motion.span aria-hidden="true">{text}</motion.span>
    </span>
  );
}
