"use client";

import { animate } from "motion";
import { TransitionRouter } from "next-transition-router";
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";

import { raiseTopLayer } from "@/lib/top-layer";

/** Ognuna delle due metà del velo, in secondi: in tutto 1 s (D11) */
const HALF = 0.5;

/**
 * La tenda sopra lo schermo, sullo schermo e sotto. Tutte coi `%`: Motion scrive i valori intermedi col modello di
 * quello d'arrivo, e da `0 0` verrebbe `0 -50`, che il CSS scarta, così la tenda salterebbe alla fine
 */
const ABOVE = "0 -100%";
const COVERING = "0 0%";
const BELOW = "0 100%";

/**
 * Il velo è uno per documento, le tende una per layout. Un link a un'altra lingua cambia il layout di `[locale]`, e
 * Activity tiene nascosto quello di prima con la sua tenda: copre la tenda del layout che se ne va, scopre quella del
 * layout che arriva. `covered` dice che lo schermo è coperto, `uncovering` quale tenda sta scoprendo, e quando finisce
 */
let covered = false;
let uncovering: { curtain: HTMLElement; done: Promise<void> } | null = null;

/** L'ultimo link cliccato, che il velo porta a `next/link` quando lo schermo è coperto (`follow`) */
let clicked: HTMLAnchorElement | null = null;

/**
 * La tenda è aperta e `<html>` ha `data-transition`, che in `globals.css` nasconde la barra di scorrimento al posto
 * del suo spazio (`--scrollbar-gap`, misurato prima di toglierla) e ferma le entrate mentre la tenda copre. Va ridetto
 * anche quando c'è già: passando al layout di un'altra lingua, React riprende `<html>` e gli toglie gli attributi
 */
function veil(curtain: HTMLElement, stage: "leaving" | "entering") {
  const html = document.documentElement;
  if (!html.dataset.transition) html.style.setProperty("--scrollbar-gap", `${innerWidth - html.clientWidth}px`);
  html.dataset.transition = stage;
  if (!curtain.matches(":popover-open")) {
    curtain.showPopover();
    raiseTopLayer();
  }
}

function still() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * La pagina cambia col link cliccato, che il velo ripassa a `next/link`: così la navigazione è quella del `<Link>`, col
 * suo prefetch (`prefetch` del menu) e le sue opzioni, mentre `router.push` del router del velo, `next`, non sa da
 * quale link arriva. Un link che `next/link` non prende (il testo formattato) e un clic perso passano da `next`
 */
function follow(to: string | undefined, next: () => void) {
  const link = clicked;
  clicked = null;
  if (!link?.isConnected || link.getAttribute("href") !== to) return next();
  // Dopo `next/link`, che ascolta il documento: se non l'ha fermato, il browser caricherebbe la pagina per intero
  addEventListener(
    "click",
    (event) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      next();
    },
    { once: true },
  );
  link.dataset.transitionIgnore = "true";
  link.click();
  delete link.dataset.transitionIgnore;
}

/** La tenda scende e copre lo schermo, poi la pagina cambia (`next`); se sta ancora scoprendo, prima finisce */
async function cover(curtain: RefObject<HTMLElement | null>, next: () => void) {
  await uncovering?.done;
  const element = curtain.current;
  if (!element || still()) return next();
  veil(element, "leaving");
  await animate(element, { translate: [ABOVE, COVERING] }, { duration: HALF, ease: "easeIn" });
  covered = true;
  next();
}

/** Se lo schermo è coperto, la tenda continua a scendere e scopre la pagina nuova; poi `next` */
function uncover(curtain: RefObject<HTMLElement | null>, next: () => void) {
  const element = curtain.current;
  if (uncovering) return void uncovering.done.then(next);
  if (!element || !covered) return next();
  covered = false;
  veil(element, "entering");
  const done = animate(element, { translate: [COVERING, BELOW] }, { duration: HALF, ease: "easeOut" }).then(() => {
    uncovering = null;
    element.hidePopover();
    delete document.documentElement.dataset.transition;
    document.documentElement.style.removeProperty("--scrollbar-gap");
    next();
  });
  uncovering = { curtain: element, done };
}

/**
 * Il velo fra le pagine (D11): a un clic su un link interno una tenda del colore `--wash` scende e copre lo schermo,
 * piede compreso; sotto di lei la pagina cambia, poi la tenda continua a scendere e scopre la nuova. next-transition-
 * router intercetta i link del documento prima di `next/link`; indietro e avanti del browser, «Mostra altri» e i moduli
 * cambiano la pagina senza velo, e con «riduci movimento» la pagina cambia subito. Un link con
 * `data-transition-ignore` passa senza velo, come «Salta al contenuto»
 */
export function PageTransition() {
  const curtain = useRef<HTMLDivElement>(null);
  // Le stesse funzioni a ogni render: next-transition-router le tiene fra le dipendenze dei suoi effetti
  const [callbacks] = useState(() => ({
    leave: (next: () => void, from?: string, to?: string) => cover(curtain, () => follow(to, next)),
    enter: (next: () => void) => uncover(curtain, next),
  }));

  // Il link del clic, prima che il router del velo lo fermi
  useEffect(() => {
    const remember = ({ target }: MouseEvent) => (clicked = target instanceof Element ? target.closest("a") : null);
    document.addEventListener("click", remember, { capture: true });
    return () => document.removeEventListener("click", remember, { capture: true });
  }, []);

  // Un layout che nasce, o che Activity rimostra, sotto il velo di un'altra lingua scopre la pagina con la sua tenda;
  // quando Activity lo nasconde, la sua tenda si chiude. Non quella che sta scoprendo: in sviluppo React smonta e
  // rimonta l'effetto per prova (Strict Mode), e la pagina nuova comparirebbe di colpo
  useLayoutEffect(() => {
    const element = curtain.current;
    if (covered) callbacks.enter(() => {});
    return () => {
      if (element !== uncovering?.curtain && element?.matches(":popover-open")) element.hidePopover();
    };
  }, [callbacks]);

  return (
    <TransitionRouter auto leave={callbacks.leave} enter={callbacks.enter}>
      {/*
        Un popover, per stare nel top layer sopra i dialog; chiuso fuori dal velo. Prende i clic e la freccia: sotto la
        tenda non c'è niente da cliccare
      */}
      <div
        ref={curtain}
        data-curtain
        data-top-layer
        popover="manual"
        aria-hidden="true"
        className="fixed inset-0 m-0 size-full max-h-none max-w-none border-0 bg-wash p-0"
      />
    </TransitionRouter>
  );
}
