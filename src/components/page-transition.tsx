"use client";

import { animate } from "motion";
import { TransitionRouter } from "next-transition-router";
import { type RefObject, useLayoutEffect, useRef, useState } from "react";

import { raiseTopLayer } from "@/lib/top-layer";

/** Ognuna delle due metà del velo, in secondi: in tutto 1 s (D11) */
const HALF = 0.5;

/** La tenda sopra lo schermo, sullo schermo e sotto */
const ABOVE = "0 -100%";
const COVERING = "0 0";
const BELOW = "0 100%";

/**
 * Il velo è uno per documento, le tende una per layout. Un link a un'altra lingua cambia il layout di `[locale]`, e
 * Activity tiene nascosto quello di prima con la sua tenda: copre la tenda del layout che se ne va, scopre quella del
 * layout che arriva. `covered` dice che lo schermo è coperto, `uncovering` che una tenda sta scoprendo
 */
let covered = false;
let uncovering: Promise<void> | null = null;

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

/** La tenda scende e copre lo schermo, poi la pagina cambia (`next`); se sta ancora scoprendo, prima finisce */
async function cover(curtain: RefObject<HTMLElement | null>, next: () => void) {
  await uncovering;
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
  if (uncovering) return void uncovering.then(next);
  if (!element || !covered) return next();
  covered = false;
  veil(element, "entering");
  uncovering = animate(element, { translate: [COVERING, BELOW] }, { duration: HALF, ease: "easeOut" }).then(() => {
    uncovering = null;
    element.hidePopover();
    delete document.documentElement.dataset.transition;
    document.documentElement.style.removeProperty("--scrollbar-gap");
    next();
  });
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
    leave: (next: () => void) => cover(curtain, next),
    enter: (next: () => void) => uncover(curtain, next),
  }));

  // Un layout che nasce, o che Activity rimostra, sotto il velo di un'altra lingua scopre la pagina con la sua tenda;
  // quando Activity lo nasconde, la sua tenda si chiude
  useLayoutEffect(() => {
    const element = curtain.current;
    if (covered) callbacks.enter(() => {});
    return () => {
      if (element?.matches(":popover-open")) element.hidePopover();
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
