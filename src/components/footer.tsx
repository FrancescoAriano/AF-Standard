import {
  faFacebook,
  faInstagram,
  faLinkedin,
  faTelegram,
  faTiktok,
  faWhatsapp,
  faXTwitter,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import Link from "next/link";

import { DisperseLink } from "./effects/disperse-link";
import { ElasticLine } from "./effects/elastic-line";
import { FitText } from "./effects/fit-text";
import { Magnet } from "./effects/magnet";
import { FillButton } from "./fill-button";
import { Hours } from "./hours";

/** Le icone dei social, quelle di Font Awesome, per nome */
const ICONS = {
  facebook: faFacebook,
  instagram: faInstagram,
  linkedin: faLinkedin,
  x: faXTwitter,
  youtube: faYoutube,
  telegram: faTelegram,
  tiktok: faTiktok,
  whatsapp: faWhatsapp,
};

type Props = {
  /** Il nome del sito, a tutta larghezza */
  name: string;
  /** Chi è, accanto alla sede, come «Demo Srl» */
  legalName: string;
  /** Già con la sua etichetta, come «P. IVA 01234567890» */
  vatNumber: string | null;
  /** La sede in una riga, e accanto il link che la apre su Google Maps, come «Mappa» */
  address: { label: string; map: { label: string; href: string; newTab: string } } | null;
  /** Gli orari, una riga per gruppo di giorni, come `{ days: "Lun–ven", hours: "09:00–18:00" }` */
  hours: { days: string; hours: string }[];
  email: string | null;
  phone: string | null;
  social: { network: keyof typeof ICONS; label: string; href: string }[];
  /** Le pagine di servizio, come la Privacy Policy */
  links: { label: string; href: string }[];
  /** Il ritorno su, come «Torna su» */
  top: string;
};

/**
 * Il piede, coi colori della pagina invertiti: email e telefono grandi, che si sparpagliano sotto il mouse, chi è il
 * sito, la sua sede col link a Google Maps, e i suoi orari, i social tondi, senza bordo, che seguono la freccia
 * (`Magnet`) e si riempiono dal punto del cursore come ogni bottone, le pagine di servizio, il ritorno su, che porta il
 * focus al contenuto come «Salta al contenuto», e in fondo il nome del sito a tutta larghezza, dopo una linea che il
 * mouse piega
 */
export function Footer({ name, legalName, vatNumber, address, hours, email, phone, social, links, top }: Props) {
  return (
    // Tagliato ai bordi: le lettere del nome, con l'interlinea stretta, escono dalla loro riga e allungherebbero la pagina
    <footer className="overflow-clip bg-foreground pt-16 text-background">
      <div className="mx-auto grid max-w-5xl gap-12 px-6 pb-12 md:grid-cols-[2fr_1fr]">
        <address className="grid content-start justify-items-start gap-4 not-italic">
          {email && (
            <DisperseLink href={`mailto:${email}`} className="text-2xl sm:text-4xl">
              {email}
            </DisperseLink>
          )}
          {phone && (
            <DisperseLink href={`tel:${phone.replaceAll(" ", "")}`} className="text-2xl sm:text-4xl">
              {phone}
            </DisperseLink>
          )}
          <p className="mt-4 text-sm">
            <span className="block font-semibold uppercase tracking-widest">{legalName}</span>
            {address && (
              <span className="block">
                {address.label} —{" "}
                <a href={address.map.href} target="_blank" className="link">
                  {address.map.label}
                  <span className="sr-only"> ({address.map.newTab})</span>
                </a>
              </span>
            )}
            {vatNumber && <span className="block">{vatNumber}</span>}
          </p>
          {hours.length > 0 && <Hours hours={hours} className="text-sm" />}
        </address>
        <div className="grid content-start gap-8">
          {social.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {social.map(({ network, label, href }) => {
                const [width, height, , , path] = ICONS[network].icon;
                return (
                  <li key={href}>
                    <Magnet className="rounded-full">
                      <FillButton href={href} aria-label={label} className="size-12 border-transparent!">
                        <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className="size-5 fill-current">
                          {[path].flat().map((d) => (
                            <path key={d} d={d} />
                          ))}
                        </svg>
                      </FillButton>
                    </Magnet>
                  </li>
                );
              })}
            </ul>
          )}
          {links.length > 0 && (
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm uppercase tracking-widest">
              {links.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href} className="link">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {/* Il browser porta il focus al contenuto, Lenis ci scorre; il velo lo darebbe al router */}
          <a href="#content" data-transition-ignore className="justify-self-start text-sm uppercase tracking-widest">
            <span className="link">
              {top} <span aria-hidden="true">↑</span>
            </span>
          </a>
        </div>
      </div>
      <ElasticLine className="mx-6 opacity-30" />
      {/* Largo quanto la colonna del piede, non quanto lo schermo */}
      <p
        translate="no"
        className="mx-auto max-w-5xl px-6 pt-8 pb-6 text-[20vw] leading-[0.8] font-semibold tracking-tight uppercase"
      >
        <FitText text={name} />
      </p>
    </footer>
  );
}
