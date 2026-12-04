import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";

import type { PostNode } from "@/app/[locale]/[[...uri]]/query";
import { ElasticLine } from "@/components/effects/elastic-line";
import { ParallaxImage } from "@/components/effects/parallax-image";
import { ScrollProgress } from "@/components/effects/scroll-progress";
import { ItemGrid } from "@/components/item-grid";
import { JsonLd } from "@/components/json-ld";
import { Gallery } from "@/components/lazy";
import { Reveal } from "@/components/reveal";
import { RichText } from "@/components/rich-text";
import { SplitText } from "@/components/split-text";
import { TermLinks } from "@/components/term-links";
import { structuredIds } from "@/lib/metadata";

import { cardProps, galleryProps, imageProps } from "./props";

/**
 * Il template Articolo: la barra di quanto si è letto, titolo e data, l'immagine in evidenza, che uscendo scende più
 * piano della pagina, il testo, la galleria, categorie e tag, i correlati dopo una linea che il mouse piega, e gli
 * stessi titolo, date, sommario e immagine in `Article` per i motori di ricerca, scritto dall'azienda del sito
 */
export async function ArticleTemplate({ post, site }: { post: PostNode; site: { name: string; url: string | null } }) {
  const [t, format] = await Promise.all([getTranslations("article"), getFormatter()]);
  // `dateGmt` è in UTC senza fuso; il giorno si scrive nell'ora di Roma, il fuso di next-intl
  const date = new Date(`${post.dateGmt}Z`);
  const image = imageProps(post.featuredImage);
  const related = post.articolo.correlati?.nodes ?? [];
  const gallery = galleryProps(post.articolo.galleria);
  // Chi scrive: l'azienda del sito, la stessa dell'`Organization` del layout
  const organization = {
    "@type": "Organization",
    "@id": structuredIds(site.url).organization,
    name: site.name,
    url: site.url,
  };

  return (
    <article className="mx-auto grid max-w-5xl gap-12 px-6 py-16">
      <ScrollProgress />
      <header className="grid gap-4">
        <SplitText text={post.title} className="max-w-3xl text-4xl text-balance" />
        <Reveal delay={0.25}>
          <time dateTime={date.toISOString()} className="text-sm uppercase tracking-widest">
            {format.dateTime(date, { dateStyle: "long" })}
          </time>
        </Reveal>
      </header>
      {image && (
        <ParallaxImage
          className="aspect-video bg-current/5"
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
        </ParallaxImage>
      )}
      {post.articolo.testo && (
        <Reveal>
          <RichText html={post.articolo.testo} />
        </Reveal>
      )}
      {gallery.length > 0 && (
        <Reveal>
          <Gallery
            images={gallery}
            labels={{
              previous: t("gallery.previous"),
              next: t("gallery.next"),
              open: t("gallery.open"),
              lightbox: t("gallery.lightbox"),
              close: t("gallery.close"),
              // Il modello, coi segnaposto che riempie il browser
              counter: t("gallery.counter", { current: "{current}", total: "{total}" }),
            }}
          />
        </Reveal>
      )}
      <Reveal className="grid gap-2">
        <TermLinks
          label={t("categories")}
          terms={post.categories.nodes.map(({ name, uri }) => ({ name, href: uri }))}
        />
        <TermLinks label={t("tags")} terms={post.tags.nodes.map(({ name, uri }) => ({ name, href: uri }))} />
      </Reveal>
      {related.length > 0 && (
        <section className="grid gap-8">
          <ElasticLine className="mb-4 opacity-20" />
          <h2 className="text-2xl">{t("related")}</h2>
          <ItemGrid items={related.map(cardProps)} heading="h3" />
        </section>
      )}
      <JsonLd
        data={{
          "@type": "Article",
          headline: post.title,
          description: post.seo.metaDesc ?? post.articolo.sommario,
          datePublished: date.toISOString(),
          dateModified: new Date(`${post.modifiedGmt}Z`).toISOString(),
          image: image?.src,
          // Un sito d'azienda scrive come azienda
          author: organization,
          publisher: organization,
        }}
      />
    </article>
  );
}
