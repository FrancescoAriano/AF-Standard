"use client";

import { animate, motion, useAnimationFrame, useMotionValue, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/** Quanti pixel al secondo scorre */
const SPEED = 60;
/** Come si ferma col mouse sopra, e riparte quando esce */
const BRAKE = { duration: 0.8, ease: "easeOut" } as const;
/** Lo spazio fra il link col focus e il bordo destro, come quello fra le copie (`pr-6`) */
const MARGIN = 24;

type Props = {
  /** Il nome del riquadro per i lettori di schermo */
  label: string;
  text: string;
  link: { label: string; href: string; target: string | null } | null;
};

/**
 * Il marquee del giorno (D13), che il server ha scelto ed è già nell'HTML: fisso in cima alla pagina, sopra la testata
 * e sopra il menu mobile aperto, alto `--marquee-height`, che il layout mette su `<html>`. Il testo, col suo link, si
 * ripete quanto serve a riempire la striscia e scorre verso sinistra; col mouse sopra rallenta fino a fermarsi, e col
 * focus della tastiera sul link si ferma col link sullo schermo. I lettori di schermo e il Tab trovano solo la prima
 * copia; col mouse si clicca il link di ognuna. Con «riduci movimento», e senza JavaScript, resta fermo, e un testo più
 * largo dello schermo si scorre a mano. Niente bottone di pausa, per scelta dell'utente: è una deviazione da WCAG
 * 2.2.2, in `docs/architecture.md`
 */
export function Marquee({ label, text, link }: Props) {
  const strip = useRef<HTMLElement>(null);
  const first = useRef<HTMLDivElement>(null);
  // La larghezza di una copia, e quante ne servono: quelle che riempiono la striscia, più una che entra
  const width = useRef(0);
  const [copies, setCopies] = useState(1);
  const x = useMotionValue(0);
  // Da 1, la velocità piena, a 0, fermo; fermo se il mouse è sopra o il link ha il focus
  const speed = useMotionValue(1);
  const hold = useRef({ hover: false, focus: false });
  const reduced = useReducedMotion();

  useEffect(() => {
    const [outer, inner] = [strip.current, first.current];
    if (!outer || !inner || reduced) return;
    const observer = new ResizeObserver(() => {
      // Nascosta da Activity la striscia misura zero: tiene le copie che ha, e rimostrata l'effetto rimisura
      if (!inner.offsetWidth) return;
      width.current = inner.offsetWidth;
      setCopies(Math.ceil(outer.clientWidth / width.current) + 1);
    });
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [reduced]);

  // Le copie sono uguali: quando la prima è uscita tutta, tornare all'inizio non si vede
  useAnimationFrame((_, delta) => {
    if (reduced || !width.current) return;
    x.set((x.get() - (SPEED * speed.get() * delta) / 1000) % width.current);
  });

  function brake() {
    const { hover, focus } = hold.current;
    animate(speed, hover || focus ? 0 : 1, BRAKE);
  }

  return (
    <aside
      ref={strip}
      aria-label={label}
      // Sull'accento il punto del cursore ha il colore della pagina
      data-cursor-color="page"
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        hold.current.hover = true;
        brake();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        hold.current.hover = false;
        brake();
      }}
      onFocus={(event) => {
        // Solo la tastiera: col focus del clic la striscia scapperebbe da sotto il mouse prima del rilascio
        if (!event.target.matches(":focus-visible")) return;
        const outer = strip.current;
        hold.current.focus = true;
        speed.jump(0);
        // Fermo, il browser porta da sé il link sullo schermo
        if (reduced || !outer) return;
        // Il link della prima copia, l'unico che il Tab raggiunge, si ferma sullo schermo
        const right = event.target.getBoundingClientRect().right - outer.getBoundingClientRect().left - x.get();
        x.jump(Math.min(0, outer.clientWidth - right - MARGIN));
      }}
      onBlur={() => {
        hold.current.focus = false;
        brake();
      }}
      // `clip` e non `hidden`, che col focus farebbe scorrere la striscia sotto il movimento
      className="sticky top-0 z-40 flex h-(--marquee-height) items-center overflow-clip bg-accent text-sm whitespace-nowrap text-background uppercase tracking-widest [scrollbar-width:none] motion-reduce:overflow-x-auto noscript:overflow-x-auto"
    >
      <motion.div style={{ x }} className="flex shrink-0 pl-6">
        {Array.from({ length: copies }, (_, index) => (
          // Le copie sono tutte uguali: la posizione è la loro identità
          <div
            key={index}
            ref={index === 0 ? first : undefined}
            // Le copie stanno fuori dai lettori di schermo, e il loro link fuori dal Tab: al mouse rispondono
            aria-hidden={index > 0 || undefined}
            className="flex shrink-0 items-center gap-6 pr-6"
          >
            <span>{text}</span>
            {link && (
              <Link
                href={link.href}
                target={link.target ?? undefined}
                tabIndex={index > 0 ? -1 : undefined}
                className="font-semibold underline underline-offset-4"
              >
                {link.label}
              </Link>
            )}
            <span aria-hidden="true">✦</span>
          </div>
        ))}
      </motion.div>
    </aside>
  );
}
