import type { Card, Image, Link } from "@/app/[locale]/[[...uri]]/query";

// Dai tipi delle query alle props semplici dei componenti, che non conoscono il CMS

export function imageProps(image: Image | null) {
  return image && { src: image.node.sourceUrl, alt: image.node.altText, ...image.node.mediaDetails };
}

/** Un campo link come invito: senza titolo, il testo è l'indirizzo; `target` vuoto vale come assente */
export function linkProps(link: Link | null) {
  return link && { label: link.title ?? link.url, href: link.url, target: link.target || null };
}

export function cardProps({ uri, title, featuredImage, articolo }: Card) {
  return { href: uri, title, text: articolo?.sommario ?? null, image: featuredImage?.node.sourceUrl ?? null };
}
