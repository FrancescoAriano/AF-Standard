"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import Link from "next/link";
import { type ComponentProps, type FocusEvent, type PointerEvent, type ReactNode, useEffect, useState } from "react";

import { dot, GROW } from "@/lib/pointer";

type Props = { children: ReactNode; className?: string } & (
  | ({ href: string } & Omit<ComponentProps<typeof Link>, "children" | "className" | "href">)
  | ({ href?: undefined } & Omit<ComponentProps<"button">, "children" | "className">)
);

/**
 * Il raggio del cerchio che da (x, y) copre la pillola dentro il bordo: il bottone non è mai più alto che largo, e il
 * punto più lontano sta su uno dei due semicerchi, a un raggio dal suo centro. Vale anche da fuori
 */
function cover(element: HTMLElement, x: number, y: number) {
  const cap = element.clientHeight / 2;
  return cap + Math.max(Math.hypot(x - cap, y - cap), Math.hypot(x - element.clientWidth + cap, y - cap));
}

/**
 * Il bottone del sito (D12), o un link con `href` che ne ha l'aspetto: una pillola col bordo. Col mouse sopra il punto
 * del cursore sparisce e diventa il colore d'accento: un cerchio col centro sul punto, che cresce finché copre il
 * bottone e, quando la freccia esce, rientra nel punto che se ne va. Dentro il cerchio il testo ha il colore della
 * pagina. Col focus della tastiera nasce dal centro; col tocco niente; con «riduci movimento» il colore arriva subito;
 * disabilitato resta vuoto. In 0,3 s, come il cursore che diventa «Apri» (`GROW`). Misure e spazi sono di chi lo usa
 * (`px-6 py-3`, `size-12`)
 */
export function FillButton({ children, className = "", ...props }: Props) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // Il bottone, e se il colore nasce dal punto del cursore o, con la tastiera, dal centro
  const [origin, setOrigin] = useState<{ element: HTMLElement; fromDot: boolean } | null>(null);
  // Quanto il cerchio è cresciuto, da 0 a 1
  const grown = useMotionValue(0);
  const clipPath = useTransform(() => {
    // Prima si leggono tutti i valori, così Motion ricalcola quando uno cambia
    const [x, y, progress] = [dot.x.get(), dot.y.get(), grown.get()];
    if (!origin || progress === 0) return "circle(0px)";
    const { element, fromDot } = origin;
    const box = element.getBoundingClientRect();
    const left = fromDot ? x - box.left - element.clientLeft : element.clientWidth / 2;
    const top = fromDot ? y - box.top - element.clientTop : element.clientHeight / 2;
    return `circle(${progress * cover(element, left, top)}px at ${left}px ${top}px)`;
  });

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animation = animate(grown, hovered || focused ? 1 : 0, still ? { duration: 0 } : GROW);
    return () => animation.stop();
  }, [hovered, focused, grown]);

  const shared = {
    // Il punto del cursore sparisce: è lui che riempie il bottone
    "data-cursor": "",
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "mouse") return;
      setOrigin({ element: event.currentTarget, fromDot: true });
      setHovered(true);
    },
    onPointerLeave: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") setHovered(false);
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.matches(":focus-visible")) return;
      if (!hovered) setOrigin({ element: event.currentTarget, fromDot: false });
      setFocused(true);
    },
    onBlur: () => setFocused(false),
    className: `group/fill relative inline-flex items-center justify-center overflow-hidden rounded-full border border-current text-sm uppercase tracking-widest disabled:opacity-40 aria-disabled:opacity-40 ${className}`,
  };
  const content = (
    <>
      <span className="inline-flex items-center gap-2">{children}</span>
      {/* Il colore: lo stesso testo, negli stessi punti grazie al padding del bottone, ritagliato dal cerchio */}
      <motion.span
        aria-hidden="true"
        style={{ clipPath }}
        className="absolute inset-0 flex items-center justify-center gap-2 bg-accent p-[inherit] text-background group-disabled/fill:hidden"
      >
        {children}
      </motion.span>
    </>
  );

  return props.href === undefined ? (
    <button type="button" {...props} {...shared}>
      {content}
    </button>
  ) : (
    <Link {...props} {...shared}>
      {content}
    </Link>
  );
}
