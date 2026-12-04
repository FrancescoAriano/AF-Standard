"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import Link from "next/link";
import { type FocusEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react";

import { dot, GROW } from "@/lib/pointer";
import { raiseTopLayer } from "@/lib/top-layer";

import { FillButton } from "./fill-button";
import { Languages } from "./languages";

type Props = {
  name: string;
  homeHref: string;
  /** Il nome del menu per i lettori di schermo */
  label: string;
  /** `current` è la pagina aperta */
  items: { label: string; href: string; current: boolean }[];
  /** Ogni altra lingua, come nella testata */
  languages: { label: string; items: { locale: string; name: string; href: string }[] };
  /** In fondo: la sede, in una riga col link a Google Maps accanto, e i social */
  address: { label: string; map: { label: string; href: string; newTab: string } } | null;
  social: { label: string; href: string }[];
  /** I nomi dei bottoni che aprono e chiudono il menu */
  openLabel: string;
  closeLabel: string;
};

function still() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Il menu sotto `lg` (D12): l'hamburger apre un `<dialog>` modale a tutto schermo, sotto il marquee, che ha in cima la
 * riga della testata con la X al posto dell'hamburger e, sotto, le voci grandi e numerate, poi la sede e i social. Il
 * dialog porta il focus alla X, chiude con Esc e lo restituisce all'hamburger; la pagina sotto è inerte e ferma
 * (`globals.css`). Hamburger e X sono due bottoni nello stesso punto, e a vista uno solo: la stessa icona, che da tre
 * righe diventa una croce (`Bars`), e lo stesso colore, pieno finché il menu è aperto e anche dopo, se la freccia è
 * rimasta lì. Un link a un'altra pagina lo lascia aperto: la tenda del velo scende sopra di lui, e lui si chiude
 * sotto di lei, quando Next nasconde la pagina (Activity). Sulle voci una fascia d'accento a tutta larghezza segue il
 * punto del cursore, entrando e uscendo dai bordi dell'elenco, o sta sulla voce della tastiera; dentro la fascia i
 * colori sono invertiti. Con «riduci movimento» la fascia sta sulla voce sotto la freccia, senza seguirla
 */
export function MobileMenu({ name, homeHref, label, items, languages, address, social, openLabel, closeLabel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const hamburger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [opened, setOpened] = useState(false);
  // Chiuso dalla X con la freccia ferma lì sopra: l'hamburger resta pieno finché lei non si muove
  const [lingering, setLingering] = useState(false);
  // La fascia segue il punto del cursore (`pointer`) o sta su una voce (`item`), col centro in `center`: in pixel dalla
  // cima dell'elenco
  const band = useMotionValue<"pointer" | "item" | null>(null);
  const center = useMotionValue(0);
  const clipPath = useTransform(() => {
    // Prima si leggono tutti i valori, così Motion ricalcola quando uno cambia
    const [mode, middle, y] = [band.get(), center.get(), dot.y.get()];
    const element = list.current;
    // Le voci si cercano solo se la fascia c'è: il punto si muove in tutto il sito, anche col menu chiuso
    const entries = mode && element ? [...element.querySelectorAll("li")] : [];
    if (!mode || !element || !entries.length) return "inset(0 0 100% 0)";
    const at = mode === "item" ? middle : y - element.getBoundingClientRect().top;
    // Alta come la voce che copre; fuori dall'elenco è ritagliata via
    const entry = entries.find(({ offsetTop, offsetHeight }) => at >= offsetTop && at < offsetTop + offsetHeight);
    const half = (entry ?? entries[0]).offsetHeight / 2;
    return `inset(${at - half}px 0 ${element.offsetHeight - at - half}px 0)`;
  });

  // Quando Next nasconde la pagina (Activity), anche sotto la tenda del velo, il menu si chiude: tornando qui è chiuso
  useLayoutEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  // Alla prima mossa l'hamburger sente la freccia da sé, se gli sta ancora sopra
  useEffect(() => {
    if (!lingering) return;
    const controller = new AbortController();
    addEventListener("pointermove", (event) => event.pointerType === "mouse" && setLingering(false), {
      signal: controller.signal,
    });
    return () => controller.abort();
  }, [lingering]);

  function open() {
    const element = dialog.current;
    if (!element || element.open) return;
    band.set(null);
    element.showModal();
    // Tenda e cursore restano sopra il dialog
    raiseTopLayer();
    closeButton.current?.focus();
    setOpened(true);
  }

  const close = () => dialog.current?.close();

  // Comunque si chiuda: la X, Esc, un link, Activity
  function closed() {
    setOpened(false);
    // L'hamburger era sotto la X, e l'arrivo della freccia non l'ha sentito: lo dice il punto del cursore, che solo il
    // mouse muove. Nascosto (Activity) non ha misure
    const box = hamburger.current?.getBoundingClientRect();
    const [x, y] = [dot.x.get(), dot.y.get()];
    setLingering(!!box && x > box.left && x < box.right && y > box.top && y < box.bottom);
  }

  function pointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    if (!still()) return band.set("pointer");
    const entry = event.target instanceof Element ? event.target.closest("li") : null;
    if (!entry) return;
    center.jump(entry.offsetTop + entry.offsetHeight / 2);
    band.set("item");
  }

  function focus(event: FocusEvent<HTMLAnchorElement>) {
    const entry = event.currentTarget.parentElement;
    if (!entry || !event.currentTarget.matches(":focus-visible")) return;
    // Da una voce all'altra scorre, come il punto del cursore; la prima volta salta
    const middle = entry.offsetTop + entry.offsetHeight / 2;
    if (band.get() === "item" && !still()) animate(center, middle, GROW);
    else center.jump(middle);
    band.set("item");
  }

  function blur(event: FocusEvent) {
    const next = event.relatedTarget;
    if (band.get() === "item" && !(next instanceof Node && list.current?.contains(next))) band.set(null);
  }

  return (
    <>
      <FillButton
        ref={hamburger}
        onClick={open}
        held={opened || lingering}
        aria-haspopup="dialog"
        aria-label={openLabel}
        className="size-12 shrink-0 lg:hidden noscript:hidden"
      >
        <Bars cross={opened} />
      </FillButton>
      <dialog
        ref={dialog}
        aria-label={label}
        onClose={closed}
        onClick={(event) => {
          if (!(event.target instanceof Element && event.target.closest("a"))) return;
          // Il velo parte con lo stesso clic e il menu si chiude sotto di lui; se non parte (la pagina aperta, un altro
          // sito, «riduci movimento») si chiude subito
          setTimeout(() => document.documentElement.dataset.transition === undefined && close());
        }}
        // Scorre da sé, se lo schermo è basso, anche con Lenis fermo. Sotto il marquee, così la sua riga sta dove sta
        // quella della testata
        data-lenis-prevent
        className="inset-x-0 top-(--marquee-height) bottom-0 m-0 h-auto max-h-none w-full max-w-none overflow-y-auto overscroll-contain border-0 bg-background p-0 text-foreground backdrop:bg-transparent"
      >
        <div className="flex min-h-full flex-col">
          {/* La riga della testata (`header.tsx`), con le sue misure: la X prende il posto dell'hamburger */}
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-12 gap-y-4 px-6 py-6">
            {/* La pagina intera prima del clic, come le voci del menu (`NavLinks`) */}
            <Link
              href={homeHref}
              prefetch
              translate="no"
              className="link mr-auto text-sm font-semibold uppercase tracking-widest"
            >
              {name}
            </Link>
            <div className="flex items-center gap-x-6">
              <Languages label={languages.label} items={languages.items} />
              <FillButton ref={closeButton} onClick={close} held aria-label={closeLabel} className="size-12 shrink-0">
                <Bars cross={opened} />
              </FillButton>
            </div>
          </div>
          {/* Le voci stanno al centro dello spazio fra la riga della testata e la sede */}
          <div className="flex flex-1 flex-col gap-12 pt-6 pb-10">
            {/* A tutta larghezza, perché la fascia arrivi ai bordi; le voci stanno nella colonna della testata */}
            <nav
              aria-label={label}
              onPointerMove={pointerMove}
              onPointerLeave={(event) => event.pointerType === "mouse" && still() && band.set(null)}
              // Nella fascia d'accento il punto del cursore ha il colore della pagina
              data-cursor-color="page"
              className="relative my-auto"
            >
              <ul ref={list} className="relative">
                {items.map(({ label, href, current }, index) => (
                  <li key={href}>
                    <Link
                      href={href}
                      prefetch
                      aria-current={current ? "page" : undefined}
                      onFocus={focus}
                      onBlur={blur}
                      className="block outline-hidden aria-[current=page]:text-accent"
                    >
                      <Entry label={label} index={index} />
                    </Link>
                  </li>
                ))}
              </ul>
              {/* La fascia: le stesse voci, coi colori invertiti, ritagliate intorno al suo centro */}
              <motion.ul
                aria-hidden="true"
                style={{ clipPath }}
                className="pointer-events-none absolute inset-0 bg-accent text-background"
              >
                {items.map(({ label, href }, index) => (
                  <li key={href}>
                    <Entry label={label} index={index} band />
                  </li>
                ))}
              </motion.ul>
            </nav>
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-6 text-sm uppercase tracking-widest">
              {address && (
                <p className="text-foreground/70">
                  {address.label} —{" "}
                  <a href={address.map.href} target="_blank" className="link">
                    {address.map.label}
                    <span className="sr-only"> ({address.map.newTab})</span>
                  </a>
                </p>
              )}
              {social.length > 0 && (
                <ul className="flex flex-wrap gap-x-6 gap-y-2">
                  {social.map(({ label, href }) => (
                    <li key={href}>
                      <a href={href} className="link">
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

/** Il secondo tempo dell'icona parte a metà del primo */
const BEAT = GROW.duration / 2;

/**
 * L'icona dei due bottoni del menu: tre righe, le misure di quelle di Lucide, che a menu aperto diventano una croce.
 * In due tempi: quelle di sopra e di sotto si raccolgono al centro mentre quella di mezzo si ritira, poi si incrociano;
 * chiudendo, al contrario. Con «riduci movimento» cambia di colpo
 */
function Bars({ cross }: { cross: boolean }) {
  const reduced = useReducedMotion();
  const gather = reduced ? { duration: 0 } : { ...GROW, delay: cross ? 0 : BEAT };
  const turn = reduced ? { duration: 0 } : { ...GROW, delay: cross ? BEAT : 0 };
  return (
    <span aria-hidden="true" className="relative block size-6">
      {[-1, 0, 1].map((side) => (
        <motion.span
          key={side}
          initial={false}
          animate={side ? { y: cross ? 0 : side * 7, rotate: cross ? side * 45 : 0 } : { scaleX: cross ? 0 : 1 }}
          transition={{ y: gather, scaleX: gather, rotate: turn }}
          className="absolute inset-x-[3px] top-1/2 -mt-px h-0.5 rounded-full bg-current"
        />
      ))}
    </span>
  );
}

/**
 * Una voce, uguale nell'elenco e nella fascia, così le due coincidono: il numero, decorativo perché il lettore di
 * schermo conta già le voci, e il nome, con la riga sotto. Nella fascia la riga non si vede e il numero è pieno
 */
function Entry({ label, index, band = false }: { label: string; index: number; band?: boolean }) {
  return (
    <span
      className={`mx-auto flex max-w-5xl items-baseline gap-6 border-b px-6 py-4 ${band ? "border-transparent" : "border-foreground/20"}`}
    >
      <span aria-hidden="true" className={`w-6 shrink-0 text-sm tabular-nums ${band ? "" : "opacity-70"}`}>
        {String(index + 1).padStart(2, "0")}
      </span>
      <span className="min-w-0 text-4xl leading-none font-semibold tracking-tight wrap-break-word uppercase sm:text-6xl">{label}</span>
    </span>
  );
}
