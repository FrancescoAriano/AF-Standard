import Image from "next/image";
import Link from "next/link";

type Props = {
  title: string;
  subtitle: string | null;
  /** `width` e `height` danno le proporzioni; senza (un SVG) l'immagine sta in 16:9 */
  image: { src: string; alt: string; width: number | null; height: number | null } | null;
  cta: { label: string; href: string; target: string | null } | null;
};

/** L'apertura di una pagina: il titolo, e se ci sono un sottotitolo, un invito e un'immagine */
export function Hero({ title, subtitle, image, cta }: Props) {
  return (
    <div className="grid gap-8">
      <h1 className="max-w-3xl text-4xl text-balance">{title}</h1>
      {subtitle && <p className="max-w-2xl text-lg text-pretty">{subtitle}</p>}
      {cta && (
        <Link
          href={cta.href}
          target={cta.target ?? undefined}
          className="justify-self-start rounded-full border px-6 py-3 text-sm uppercase tracking-widest"
        >
          {cta.label}
        </Link>
      )}
      {image && (
        <div
          className="relative aspect-video bg-current/5"
          style={image.width && image.height ? { aspectRatio: `${image.width} / ${image.height}` } : undefined}
        >
          <Image src={image.src} alt={image.alt} fill preload sizes="(min-width: 64rem) 64rem, 100vw" className="object-cover" />
        </div>
      )}
    </div>
  );
}
