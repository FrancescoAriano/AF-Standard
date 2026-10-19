"use client";

import { cubicBezier, useMotionValueEvent, useScroll } from "motion/react";
import { type ReactNode, useRef } from "react";

type Props = {
  /** Ciò che si apre: un'immagine con `fill`, o niente per la cornice vuota */
  children?: ReactNode;
  /**
   * Il riquadro che si apre: misure, fondo e forma di partenza, `--clip-y` e `--clip-x` (14%) e gli angoli,
   * `--clip-round` (nessuno), come `[--clip-round:22px]`. `[--clip:0]` lo tiene aperto, come sotto una certa larghezza
   */
  className?: string;
  /** I figli passano da 1,2 a 1 mentre il riquadro si apre, verso il terzo in alto, dove un ritratto ha il viso */
  zoom?: boolean;
};

/** La curva dell'apertura, `easeInOut`: la stessa dell'animazione di `globals.css` */
const ease = cubicBezier(0.65, 0, 0.35, 1);

/** Se il browser apre il riquadro da sé, con l'animazione legata allo scroll di `globals.css` */
let native: boolean | undefined;

/**
 * Un riquadro che si apre mentre arriva sullo schermo, da un rettangolo al centro (`inset(14%)`, o la forma di
 * `--clip-y`, `--clip-x` e `--clip-round`) fino a tutto: comincia quando la sua cima entra dal fondo dello schermo e
 * finisce 85vh dopo, con la cima al 15%, e con `zoom` i figli tornano da 1,2 alla loro misura. Dove il browser lega
 * un'animazione allo scroll (`animation-timeline`) lo apre lui, in `globals.css`: in Safari la foto torna alla sua
 * misura sul thread dello scroll, al passo coi suoi 120 Hz, e col JavaScript, a 60, restava indietro. Altrove, come in
 * Firefox, lo scroll lo misura il contenitore, fuori dal riquadro, che può stare fermo (`sticky`) senza che la sua
 * posizione fermata sposti la misura, e scrive solo `--clip`, quanto resta da aprire. Con «riduci movimento» e senza
 * JavaScript è aperto
 */
export function ClipReveal({ children, className = "", zoom = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.15"] });
  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    native ??= CSS.supports("animation-timeline: view()");
    if (!native) ref.current?.style.setProperty("--clip", `${1 - ease(latest)}`);
  });

  return (
    // Il `!` vince il valore che lo scroll scrive nello stile
    <div ref={ref} data-clip-reveal className="[--clip:1] motion-reduce:[--clip:0]! noscript:[--clip:0]!">
      {/* `overflow-clip` anche nel layout: la foto ingrandita, larga quanto lo schermo, allargherebbe la pagina */}
      <div
        className={`relative overflow-clip [clip-path:inset(calc(var(--clip)*var(--clip-y,14%))_calc(var(--clip)*var(--clip-x,14%))_round_var(--clip-round,0px))] ${className}`}
      >
        {zoom ? (
          // Su uno strato suo, che il browser scala senza ridipingere la foto a ogni fotogramma
          <div
            data-clip-zoom
            className="absolute inset-0 origin-[50%_30%] will-change-transform [scale:calc(1+var(--clip)*0.2)]"
          >
            {children}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
