"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { type KeyboardEvent, useLayoutEffect, useRef } from "react";

import { raiseTopLayer } from "@/lib/top-layer";

import { FillButton } from "./fill-button";

type Props = {
  images: { src: string; alt: string }[];
  /** La foto aperta, `null` col dialog chiuso */
  index: number | null;
  /** Un'altra foto, o `null` quando il dialog si chiude */
  onChange: (index: number | null) => void;
  /** `counter` ha `{current}` e `{total}`, come «Foto {current} di {total}» */
  labels: { label: string; close: string; previous: string; next: string; counter: string };
};

/**
 * Le foto di una galleria a tutto schermo: un `<dialog>` modale, con la X, le frecce e le frecce della tastiera, e il
 * numero della foto, che il lettore di schermo legge a ogni cambio. Esc lo chiude, e il browser riporta il focus a chi
 * l'ha aperto. Compare in dissolvenza come ogni dialog (`globals.css`), e quando Activity nasconde la pagina si chiude
 */
export function Lightbox({ images, index, onChange, labels }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const open = index !== null;

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element || !open) return;
    element.showModal();
    // Tenda e cursore restano sopra il dialog
    raiseTopLayer();
    return () => element.close();
  }, [open]);

  const image = index === null ? undefined : images[index];
  const step = (by: number) => index !== null && onChange((index + by + images.length) % images.length);

  function keys(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  }

  const counter = labels.counter
    .replace("{current}", String((index ?? 0) + 1))
    .replace("{total}", String(images.length));

  return (
    <dialog
      ref={dialog}
      aria-label={labels.label}
      onClose={() => onChange(null)}
      onKeyDown={keys}
      data-lenis-prevent
      className="m-0 h-dvh max-h-none w-full max-w-none overscroll-contain border-0 bg-background p-0 text-foreground backdrop:bg-transparent"
    >
      {/* Prima nel documento, così ha il focus quando il dialog si apre; a vista in alto a destra, sopra la foto */}
      <button
        type="button"
        onClick={() => dialog.current?.close()}
        aria-label={labels.close}
        // Sull'accento il punto del cursore ha il colore della pagina
        data-cursor-color="page"
        className="absolute top-4 right-4 z-10 flex size-12 items-center justify-center rounded-full bg-accent text-background"
      >
        <X aria-hidden="true" />
      </button>
      {image && (
        <div className="grid h-full grid-rows-[1fr_auto] gap-4 p-4 sm:p-8">
          <div className="relative">
            <Image src={image.src} alt={image.alt} fill sizes="100vw" className="object-contain" />
          </div>
          <div className="flex items-center justify-center gap-6">
            <FillButton onClick={() => step(-1)} aria-label={labels.previous} className="size-12 shrink-0">
              <ChevronLeft aria-hidden="true" />
            </FillButton>
            <p aria-live="polite" className="text-sm tabular-nums uppercase tracking-widest">
              {counter}
            </p>
            <FillButton onClick={() => step(1)} aria-label={labels.next} className="size-12 shrink-0">
              <ChevronRight aria-hidden="true" />
            </FillButton>
          </div>
        </div>
      )}
    </dialog>
  );
}
