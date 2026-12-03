"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { type MouseEvent, useId, useLayoutEffect, useRef } from "react";

import { raiseTopLayer } from "@/lib/top-layer";

import { FillButton } from "./fill-button";

type Props = {
  /** Lo stesso in ogni traduzione: chiuso in una lingua, è chiuso in tutte */
  id: string;
  title: string;
  text: string | null;
  image: { src: string; alt: string } | null;
  link: { label: string; href: string; target: string | null } | null;
  /** Il nome della X per i lettori di schermo */
  closeLabel: string;
};

/** La memoria di un popup chiuso, una per contenuto: uno nuovo si vede */
const key = (id: string) => `popup:${id}`;

/** Se il visitatore l'ha già chiuso; senza `localStorage` (bloccato o negato) no, e torna alla prossima visita */
function closed(id: string) {
  try {
    return localStorage.getItem(key(id)) !== null;
  } catch {
    return false;
  }
}

/** Se il puntatore sta fuori dal riquadro del dialog, sullo sfondo: anche lo sfondo, per il browser, è il dialog */
function outside(event: MouseEvent<HTMLDialogElement>) {
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}

function remember(id: string) {
  try {
    localStorage.setItem(key(id), "closed");
  } catch {
    // Senza `localStorage` torna alla prossima visita
  }
}

/**
 * Il popup del giorno (D13), che il server ha scelto ed è già nell'HTML: il browser decide solo se aprirlo. Un
 * `<dialog>` modale, che porta il focus alla X, rende inerte la pagina e chiude con Esc; compare e sparisce in
 * dissolvenza (`globals.css`). Chiuso con la X, con Esc, col suo link o con un clic fuori non torna: lo ricorda
 * `localStorage` con l'id del contenuto, una memoria che nasce dal «chiudi» del visitatore e non un cookie. Il link lo chiude prima di
 * navigare, così la tenda del velo scende su una pagina libera
 */
export function Popup({ id, title, text, image, link, closeLabel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Se il clic è cominciato sullo sfondo: uno cominciato dentro, come selezionando il testo, e finito fuori non chiude
  const pressed = useRef(false);
  const heading = useId();

  // Quando Next nasconde il layout (Activity, passando a un'altra lingua) si chiude senza ricordarlo, e tornando si
  // riapre se il visitatore non l'ha chiuso
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element || closed(id)) return;
    element.showModal();
    // Tenda e cursore restano sopra il dialog
    raiseTopLayer();
    return () => element.close();
  }, [id]);

  function dismiss() {
    remember(id);
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={heading}
      // Esc lo chiude da sé
      onCancel={() => remember(id)}
      onMouseDown={(event) => {
        pressed.current = outside(event);
      }}
      onClick={(event) => {
        const started = pressed.current;
        pressed.current = false;
        if (started && outside(event)) dismiss();
      }}
      // Il browser lo tiene dentro lo schermo, e lo fa scorrere se è basso, anche con Lenis fermo
      data-lenis-prevent
      className="m-auto w-lg overscroll-contain border-0 bg-background p-0 text-foreground backdrop:bg-black/60"
    >
      {/* Prima nel documento, così ha il focus; sopra l'immagine, in alto a destra */}
      <button
        type="button"
        onClick={dismiss}
        aria-label={closeLabel}
        // Sull'accento il punto del cursore ha il colore della pagina
        data-cursor-color="page"
        className="absolute top-4 right-4 z-10 flex size-12 items-center justify-center rounded-full bg-accent text-background"
      >
        <X aria-hidden="true" />
      </button>
      {image && (
        <div className="relative aspect-3/2 bg-current/5">
          {/* Si scarica subito, anche col dialog chiuso: quando il browser lo apre è già pronta */}
          <Image src={image.src} alt={image.alt} fill loading="eager" sizes="32rem" className="object-cover" />
        </div>
      )}
      <div className="flex flex-col items-start gap-4 p-6">
        <h2 id={heading} className="pr-14 text-2xl font-semibold text-balance">
          {title}
        </h2>
        {text && <p className="whitespace-pre-line">{text}</p>}
        {link && (
          <FillButton href={link.href} target={link.target ?? undefined} onClick={dismiss} className="px-6 py-3">
            {link.label}
          </FillButton>
        )}
      </div>
    </dialog>
  );
}
