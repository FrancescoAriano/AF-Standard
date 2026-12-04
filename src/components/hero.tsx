import Image from "next/image";

import { ParallaxImage } from "./effects/parallax-image";
import { FillButton } from "./fill-button";
import { Reveal } from "./reveal";
import { SplitText } from "./split-text";

type Props = {
  title: string;
  subtitle: string | null;
  /** `width` e `height` danno le proporzioni; senza (un SVG) l'immagine sta in 16:9 */
  image: { src: string; alt: string; width: number | null; height: number | null } | null;
  cta: { label: string; href: string; target: string | null } | null;
  /** L'immagine, uscendo dallo schermo, scende più piano della pagina (`ParallaxImage`) */
  parallax?: boolean;
};

/**
 * L'apertura di una pagina: il titolo, che sale parola per parola, e se ci sono un sottotitolo e un invito, che salgono
 * dopo di lui, e un'immagine, che non entra perché è la prima della pagina e il browser la misura per il caricamento
 * (LCP); con `parallax`, uscendo dallo schermo scende più piano della pagina
 */
export function Hero({ title, subtitle, image, cta, parallax = false }: Props) {
  const Frame = parallax ? ParallaxImage : "div";
  return (
    <div className="grid gap-8">
      <SplitText text={title} className="max-w-3xl text-4xl text-balance" />
      {(subtitle || cta) && (
        <Reveal delay={0.25} className="grid justify-items-start gap-8">
          {subtitle && <p className="max-w-2xl text-lg text-pretty">{subtitle}</p>}
          {cta && (
            <FillButton href={cta.href} target={cta.target ?? undefined} className="px-6 py-3">
              {cta.label}
            </FillButton>
          )}
        </Reveal>
      )}
      {image && (
        <Frame
          className="relative aspect-video bg-current/5"
          style={image.width && image.height ? { aspectRatio: `${image.width} / ${image.height}` } : undefined}
        >
          <Image
            src={image.src}
            alt={image.alt}
            fill
            // L'immagine più grande in cima alla pagina (LCP): si scarica subito, prima del JavaScript
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 64rem) 64rem, 100vw"
            className="object-cover"
          />
        </Frame>
      )}
    </div>
  );
}
