import Link from "next/link";

import { Languages } from "./languages";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";

type Props = {
  name: string;
  homeHref: string;
  /** Il nome del menu per i lettori di schermo */
  menuLabel: string;
  /** `current` è la pagina aperta */
  items: { label: string; href: string; current: boolean }[];
  /** Ogni altra lingua, verso la traduzione della pagina o la sua home */
  languages: { label: string; items: { locale: string; name: string; href: string }[] };
  /** In fondo al menu mobile: la sede, in una riga col link a Google Maps accanto, e i social */
  address: { label: string; map: { label: string; href: string; newTab: string } } | null;
  social: { label: string; href: string }[];
  /** I nomi dei bottoni che aprono e chiudono il menu mobile */
  openLabel: string;
  closeLabel: string;
};

/**
 * La testata: il nome del sito verso la home, il menu di un livello solo con la pagina aperta, e le altre lingue. Sotto
 * `lg` il menu sta nel menu mobile, con la sede e i social. Senza voci, come in una landing, niente menu né hamburger.
 * Sta ferma in cima, sotto il marquee, alta `--header-height` di `globals.css`, dove si fermano le scene `sticky`
 */
export function Header({ name, homeHref, menuLabel, items, languages, ...mobile }: Props) {
  return (
    <div className="sticky top-(--marquee-height) z-20 bg-background">
      {/*
        La stessa riga del menu mobile, con le stesse misure: la X prende il posto dell'hamburger. Da `lg` il menu sta al
        centro, fra il nome e le lingue
      */}
      <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-12 gap-y-4 px-6 py-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        {/* La pagina intera prima del clic, come le voci del menu (`NavLinks`) */}
        {/* Un nome, che la traduzione automatica del browser non deve tradurre */}
        <Link
          href={homeHref}
          prefetch
          translate="no"
          className="link mr-auto text-sm font-semibold uppercase tracking-widest lg:justify-self-start"
        >
          {name}
        </Link>
        {/* Senza JavaScript il menu mobile non si apre: il menu sta nella testata anche sotto `lg` */}
        {items.length > 0 && (
          <div className="hidden min-w-0 lg:block noscript:block">
            <NavLinks label={menuLabel} items={items} />
          </div>
        )}
        {/* Lingue e hamburger distano quanto l'hamburger dal bordo (`px-6`) */}
        <div className="flex items-center gap-x-6 lg:col-start-3 lg:justify-self-end">
          <Languages label={languages.label} items={languages.items} />
          {items.length > 0 && (
            <MobileMenu
              name={name}
              homeHref={homeHref}
              label={menuLabel}
              items={items}
              languages={languages}
              {...mobile}
            />
          )}
        </div>
      </header>
    </div>
  );
}
