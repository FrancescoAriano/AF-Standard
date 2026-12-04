import Link from "next/link";

import { FadeImage } from "./fade-image";
import { Reveal } from "./reveal";

type Props = {
  /** `image` è solo l'indirizzo: nella scheda l'immagine è decorativa, il link ha già il titolo */
  items: { href: string; title: string; text: string | null; image: string | null }[];
  /** Il livello dei titoli: `h2` sotto il titolo della pagina, `h3` sotto quello di una sezione */
  heading?: "h2" | "h3";
  /** Le schede stanno in cima alla pagina: le immagini della prima riga si scaricano subito, la prima prima di tutto */
  top?: boolean;
};

/**
 * Le schede dei contenuti, di archivi, termini e relazioni: immagine, titolo e testo, tutte link. Salgono sfalsate per
 * riga, l'immagine compare in dissolvenza, e il cursore sopra la scheda dice «Apri»
 */
export function ItemGrid({ items, heading: Heading = "h2", top = false }: Props) {
  return (
    <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ href, title, text, image }, index) => (
        <li key={href}>
          <Reveal delay={(index % 3) * 0.125}>
            <Link href={href} data-cursor="open" className="grid gap-4">
              <div className="relative aspect-4/3 bg-current/5">
                {image && (
                  <FadeImage
                    src={image}
                    alt=""
                    fill
                    loading={top && index < 3 ? "eager" : "lazy"}
                    fetchPriority={top && index === 0 ? "high" : "auto"}
                    sizes="(min-width: 64rem) 20rem, (min-width: 40rem) 50vw, 100vw"
                    className="object-cover"
                  />
                )}
              </div>
              <Heading className="text-lg text-balance">
                <span className="link">{title}</span>
              </Heading>
              {text && <p className="text-sm text-pretty">{text}</p>}
            </Link>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
