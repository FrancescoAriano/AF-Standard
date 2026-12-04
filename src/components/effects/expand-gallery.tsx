import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { FadeImage } from "@/components/fade-image";

/**
 * Il nome sotto un'immagine stretta non ci sta: sparisce finché un'altra è allargata, col mouse o col focus.
 * `group-hover` porta la regola dentro `@media (hover: hover)`: col tocco, dove `:hover` resta dopo il dito, i nomi
 * restano
 */
const NAME =
  "sm:group-hover/gallery:group-has-[li:hover]/gallery:opacity-0 sm:group-has-[a:focus-visible]/gallery:opacity-0 sm:group-hover/item:opacity-100! sm:group-has-[a:focus-visible]/item:opacity-100!";

/** La freccia c'è solo sotto l'immagine allargata, ed entra da sinistra */
const ARROW =
  "-translate-x-2 opacity-0 group-hover/item:translate-x-0 group-hover/item:opacity-100 group-has-[a:focus-visible]/item:translate-x-0 group-has-[a:focus-visible]/item:opacity-100";

type Props = {
  /** `image` è solo l'indirizzo: l'immagine è decorativa, il link ha già il nome */
  items: { title: string; href: string; image: string | null }[];
};

/**
 * Una fila di immagini col loro nome sotto: quella sotto il mouse, o col focus della tastiera, si allarga al triplo e
 * le altre si stringono, morbide, come nelle gallerie di Olivier Larose. Sotto la larga il nome e una freccia, sotto le
 * strette niente. In CSS: ogni voce cresce (`flex-grow`) da 1 a 3 in 0,85 s con `ease-out-quint`. Sul telefono le voci
 * stanno una sotto l'altra, coi nomi; col tocco restano uguali; con «riduci movimento» cambiano senza moto. Sopra una
 * voce il cursore dice «Apri»
 */
export function ExpandGallery({ items }: Props) {
  return (
    <ul className="group/gallery grid gap-8 sm:flex sm:gap-6">
      {items.map(({ title, href, image }) => (
        <li
          key={href}
          className="group/item min-w-0 flex-1 transition-[flex-grow] duration-850 ease-out-quint hover:grow-3 has-[a:focus-visible]:grow-3 motion-reduce:transition-none"
        >
          <Link href={href} data-cursor="open" className="grid gap-4">
            <span className="relative h-64 overflow-hidden bg-current/5 sm:h-[clamp(14rem,24vw,26rem)]">
              {image && (
                <FadeImage
                  src={image}
                  alt=""
                  fill
                  // Con quattro voci la più larga è metà della colonna, che smette di crescere a 64rem
                  sizes="(min-width: 64rem) 32rem, (min-width: 40rem) 50vw, 100vw"
                  className="object-cover"
                />
              )}
            </span>
            {/* Il nome sta in due righe, così una voce che si stringe non cambia l'altezza della fila */}
            <span
              className={`flex items-start gap-2 text-2xl transition-opacity duration-400 motion-reduce:transition-none sm:h-[2lh] ${NAME}`}
            >
              <span className="line-clamp-2 text-balance">{title}</span>
              <ArrowRight
                aria-hidden="true"
                className={`mt-1.5 size-5 shrink-0 transition duration-400 motion-reduce:transition-none ${ARROW}`}
              />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
