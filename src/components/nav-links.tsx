"use client";

import Link from "next/link";
import { type MouseEvent, useLayoutEffect, useRef } from "react";

/**
 * Il cambio sul posto di adesso: dove stava la riga sullo schermo, e l'indirizzo del link cliccato se aveva il focus
 */
let previous: { top: number; focus: string | null } | null = null;

type Props = {
  /** Il nome della navigazione per i lettori di schermo */
  label: string;
  /** `current` è la pagina aperta */
  items: { label: string; href: string; current: boolean }[];
  /**
   * La pagina cambia sul posto, come con un filtro: senza il velo, con la riga che resta dov'era sullo schermo e il
   * focus sul link
   */
  inPlace?: boolean;
};

/**
 * Una riga di link con la pagina aperta segnata: il menu della testata, i filtri di un archivio. Resta una riga, e
 * se non ci sta scorre di lato, senza barra e sfumata dal lato dove c'è altro (`scroll-fade-x`): andando a capo la sua
 * altezza dipenderebbe dal carattere, e quando Geist prende il posto di quello di riserva tutto ciò che sta sotto
 * salterebbe (CLS). Il `p-1` tiene dentro il contorno del focus, che chi scorre taglierebbe, e il `-m-1` lo toglie dalle
 * misure. Sul posto, la pagina nuova è un albero nuovo, alto quanto le sue schede: senza un riferimento il browser
 * terrebbe fermo ciò che sta sotto la pagina (scroll anchoring), e la riga salterebbe. La riga della pagina nuova torna
 * dove stava quella della vecchia, e il link col focus, sparito con la vecchia, lo passa allo stesso link della nuova.
 * Ciò che sta sopra la riga, come il titolo, nasce con la pagina nuova ma non rientra: le sue entrate (in CSS) finiscono
 * subito, e a muoversi sono solo le schede
 */
export function NavLinks({ label, items, inPlace = false }: Props) {
  const nav = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = nav.current;
    if (!inPlace || !previous || !element) return;
    const { top, focus } = previous;
    previous = null;
    // Sopra la riga la pagina sembra la stessa: il suo titolo cambia senza rientrare, e rientrano solo le schede
    for (const animation of element.closest("main")?.getAnimations({ subtree: true }) ?? []) {
      const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
      const above = target && element.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_PRECEDING;
      // Solo le entrate, a tempo e con una fine: una legata allo scroll resterebbe ferma alla fine, e su una infinita,
      // come quella di `ScrollHint`, `finish()` lancia, e la pagina diventa quella d'errore
      const entrance =
        animation.timeline === document.timeline && Number.isFinite(animation.effect?.getComputedTiming().endTime);
      if (above && entrance && animation instanceof CSSAnimation) animation.finish();
    }
    scrollBy({ top: element.getBoundingClientRect().top - top, behavior: "instant" });
    const link = [...element.querySelectorAll("a")].find((a) => a.getAttribute("href") === focus);
    link?.focus({ preventScroll: true });
  }, [inPlace]);

  function remember(event: MouseEvent<HTMLUListElement>) {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    // La pagina aperta non cambia, e nemmeno con un tasto che apre il link altrove (una scheda, una finestra)
    const elsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (!inPlace || !link || link.getAttribute("aria-current") || elsewhere || !nav.current) return;
    previous = {
      top: nav.current.getBoundingClientRect().top,
      focus: link === document.activeElement ? link.getAttribute("href") : null,
    };
  }

  return (
    <nav ref={nav} aria-label={label} className="-m-1 scroll-fade-x overflow-x-auto p-1">
      <ul onClick={remember} className="flex gap-x-8 text-sm whitespace-nowrap uppercase tracking-widest">
        {items.map(({ label, href, current }) => (
          <li key={href}>
            {/*
              Il link scarica la pagina intera appena è sullo schermo, così il clic la mostra subito: senza `prefetch`
              scaricherebbe solo la parte comune alle pagine della rotta, che qui è vuota, perché tutto dipende
              dall'indirizzo. Le pagine sono statiche, quindi lo scaricamento non costa al server (D5)
            */}
            <Link
              href={href}
              prefetch
              scroll={!inPlace}
              data-transition-ignore={inPlace || undefined}
              aria-current={current ? "page" : undefined}
              className="link aria-[current=page]:text-accent"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
