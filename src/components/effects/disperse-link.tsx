import Link from "next/link";
import type { CSSProperties } from "react";

/** Col mouse sopra o col focus della tastiera ogni lettera va dove dicono le sue variabili, in 0,75 s */
const SCATTERED =
  "group-hover/disperse:translate-x-(--x) group-hover/disperse:translate-y-(--y) group-hover/disperse:rotate-(--r) group-focus-visible/disperse:translate-x-(--x) group-focus-visible/disperse:translate-y-(--y) group-focus-visible/disperse:rotate-(--r)";

/** Con «riduci movimento» le lettere stanno ferme, e il testo si sottolinea */
const STILL =
  "motion-reduce:translate-none! motion-reduce:rotate-none! motion-reduce:group-hover/disperse:underline motion-reduce:group-focus-visible/disperse:underline";

/**
 * Dove va una lettera, in `em` e in gradi: le prime e le ultime più lontano, verso i loro lati, e ognuna in su o in giù
 * e girata in un verso suo. Sempre le stesse mosse per lo stesso testo
 */
function scatter(index: number, count: number): CSSProperties {
  const side = count > 1 ? (index / (count - 1)) * 2 - 1 : 0;
  return {
    "--x": `${(side ** 3 * 0.8).toFixed(2)}em`,
    "--y": `${(Math.sin(index * 2.3) * 0.5).toFixed(2)}em`,
    "--r": `${Math.round(Math.sin(index * 1.3 + 1) * 25)}deg`,
  };
}

type Props = {
  /** Un percorso del sito, o un `mailto:` o `tel:` */
  href: string;
  children: string;
  className?: string;
};

/**
 * Un link il cui testo, col mouse sopra o col focus della tastiera, si sparpaglia: ogni lettera si sposta e gira per
 * conto suo, e torna al suo posto quando il mouse esce. La guida «Text Disperse Effect» di Olivier Larose, in CSS: per
 * un'email, un telefono o un ritorno alla home. Il lettore di schermo legge il testo intero, dall'`aria-label`; sopra il
 * link il punto del cursore sparisce. Un testo più largo del suo blocco va a capo fra due lettere qualunque. Col tocco
 * niente; con «riduci movimento» le lettere stanno ferme e il testo si sottolinea
 */
export function DisperseLink({ href, children, className = "" }: Props) {
  const letters = [...children];

  return (
    <Link href={href} aria-label={children} data-cursor="" className={`group/disperse inline-block ${className}`}>
      <span aria-hidden="true">
        {letters.map((letter, index) => (
          // Le lettere di un testo non cambiano: la posizione è la loro identità
          <span
            key={index}
            style={scatter(index, letters.length)}
            className={`inline-block whitespace-pre transition-[translate,rotate] duration-750 ease-[cubic-bezier(0.33,1,0.68,1)] ${SCATTERED} ${STILL}`}
          >
            {letter}
          </span>
        ))}
      </span>
    </Link>
  );
}
