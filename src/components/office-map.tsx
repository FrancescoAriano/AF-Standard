"use client";

import { MapPin } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { FillButton } from "./fill-button";

type Props = {
  /** Dove sta la sede: `lat,lng`, o l'indirizzo */
  query: string;
  /** La lingua della mappa */
  locale: string;
  texts: { title: string; notice: string; show: string; open: string; newTab: string };
  /** La pagina che spiega cosa fa Google, la cookie policy; senza, niente link */
  policy: { label: string; href: string } | null;
};

/**
 * La mappa della sede a due clic: finché il visitatore non la chiede c'è un riquadro del sito, che dice cosa succede
 * caricandola, e Google non riceve niente; col clic arriva l'iframe di Google Maps, e il focus va a lui. È il consenso
 * per azione, quindi niente banner, e l'iframe resta fuori dal caricamento della pagina. Il link «Apri in Google Maps»
 * c'è sempre, anche senza JavaScript, quando il bottone sparisce
 */
export function OfficeMap({ query, locale, texts, policy }: Props) {
  const [shown, setShown] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const place = encodeURIComponent(query);

  function show() {
    flushSync(() => setShown(true));
    frame.current?.focus();
  }

  return (
    // Un blocco e non una griglia, e `min-w-0`: il riquadro, con le sue proporzioni e il testo più alto di lui,
    // allargherebbe una griglia fino alla larghezza che le sue proporzioni danno a quell'altezza
    <figure className="min-w-0">
      <div className="relative grid aspect-4/3 bg-current/5 sm:aspect-video lg:aspect-21/9">
        {shown ? (
          <iframe
            ref={frame}
            // L'incorporamento senza chiave dell'API: la mappa, il segnaposto e il link a Google Maps
            src={`https://www.google.com/maps?q=${place}&z=16&hl=${locale}&output=embed`}
            title={texts.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 size-full border-0"
          />
        ) : (
          <div className="grid place-content-center justify-items-center gap-4 p-6 text-center">
            <MapPin aria-hidden="true" className="size-6 text-accent" />
            <p className="max-w-xs text-sm text-pretty">{texts.notice}</p>
            <FillButton onClick={show} className="px-6 py-3 noscript:hidden">
              {texts.show}
            </FillButton>
            {policy && (
              <Link href={policy.href} className="link text-sm">
                {policy.label}
              </Link>
            )}
          </div>
        )}
      </div>
      <figcaption className="mt-3 text-sm">
        <a href={`https://www.google.com/maps/search/?api=1&query=${place}`} target="_blank" className="link">
          {texts.open}
          <span className="sr-only"> ({texts.newTab})</span>
        </a>
      </figcaption>
    </figure>
  );
}
