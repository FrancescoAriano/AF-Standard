import Image from "next/image";
import Link from "next/link";

type Props = {
  /** `image` è solo l'indirizzo: nella scheda l'immagine è decorativa, il link ha già il titolo */
  items: { href: string; title: string; text: string | null; image: string | null }[];
  /** Il livello dei titoli: `h2` sotto il titolo della pagina, `h3` sotto quello di una sezione */
  heading?: "h2" | "h3";
};

/** Le schede dei contenuti, di archivi, termini e relazioni: immagine, titolo e testo, tutte link */
export function ItemGrid({ items, heading: Heading = "h2" }: Props) {
  return (
    <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ href, title, text, image }) => (
        <li key={href}>
          <Link href={href} className="grid gap-4">
            <div className="relative aspect-4/3 bg-current/5">
              {image && (
                <Image
                  src={image}
                  alt=""
                  fill
                  sizes="(min-width: 64rem) 20rem, (min-width: 40rem) 50vw, 100vw"
                  className="object-cover"
                />
              )}
            </div>
            <Heading className="text-lg text-balance">{title}</Heading>
            {text && <p className="text-sm text-pretty">{text}</p>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
