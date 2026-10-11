import type {
  ArchiveNode,
  Card,
  Image,
  Link,
  PaginaQuery,
  ParentNode,
  TermNode,
} from "@/app/[locale]/[[...uri]]/query";
import type { LayoutQuery, Marquee, Office, Popup } from "@/app/[locale]/query";
import { parentOf } from "@/i18n/routing";

// Dai tipi delle query alle props semplici dei componenti, che non conoscono il CMS

type Node = NonNullable<PaginaQuery["nodeByUri"]>;

export function imageProps(image: Image | null) {
  return image && { src: image.node.sourceUrl, alt: image.node.altText, ...image.node.mediaDetails };
}

/** Le immagini di una galleria, nessuna se è vuota */
export function galleryProps(gallery: { nodes: Image["node"][] } | null) {
  return (gallery?.nodes ?? []).map(({ sourceUrl, altText }) => ({ src: sourceUrl, alt: altText }));
}

/** Un campo link come invito: senza titolo, il testo è l'indirizzo; `target` vuoto vale come assente */
export function linkProps(link: Link | null) {
  return link && { label: link.title ?? link.url, href: link.url, target: link.target || null };
}

type Details = LayoutQuery["details"];

/** La sede da mostrare: l'operativa, se c'è (§10 di `../HelloCMS/docs/frontend.md`) */
export function officeOf(details: Details): Office | null {
  return details.operatingOffice ?? details.registeredOffice;
}

/** La sede in una riga, come «Via Roma 1, 20121 Milano (MI)» */
export function addressProps(office: Office | null): string | null {
  if (!office) return null;
  const city = [office.zip, office.city, office.province && `(${office.province})`].filter(Boolean).join(" ");
  return [office.address, city].filter(Boolean).join(", ") || null;
}

const NETWORKS = [
  "facebook",
  "instagram",
  "linkedin",
  "x",
  "youtube",
  "telegram",
  "tiktok",
  "whatsapp",
] as const satisfies (keyof Details["social"])[];

/** I social dell'anagrafica che ci sono, in quest'ordine, coi nomi di `footer.social` e il loro, per l'icona */
export function socialProps(social: Details["social"], labels: Record<(typeof NETWORKS)[number], string>) {
  return NETWORKS.flatMap((network) => {
    const href = social[network];
    return href ? [{ network, label: labels[network], href }] : [];
  });
}

/** Un popup, con le sue date per sceglierlo (D13) */
export function popupProps({ databaseId, title, datiPopup: data }: Popup) {
  return {
    id: databaseId,
    title,
    text: data?.testo ?? null,
    image: imageProps(data?.immagine ?? null),
    link: linkProps(data?.link ?? null),
    inizio: data?.inizio ?? null,
    fine: data?.fine ?? null,
  };
}

/** Un marquee, con le sue date per sceglierlo (D13); senza testo non ha niente da mostrare, e resta fuori */
export function marqueeProps({ datiMarquee: data }: Marquee) {
  return data?.testo ? [{ text: data.testo, link: linkProps(data.link), inizio: data.inizio, fine: data.fine }] : [];
}

export function cardProps({ uri, title, featuredImage, articolo }: Card) {
  return { href: uri, title, text: articolo?.sommario ?? null, image: featuredImage?.node.sourceUrl ?? null };
}

/** Le schede di un archivio o di un termine, e il cursore della pagina dopo: `null` se è l'ultima */
export function cardsProps(node: ArchiveNode | TermNode) {
  const { pageInfo, nodes } = node.__typename === "ContentType" ? node.contentNodes : node.posts;
  return { items: nodes.map(cardProps), cursor: pageInfo.hasNextPage ? pageInfo.endCursor : null };
}

/**
 * I metadati di un nodo per `pageMetadata()` (D9): l'articolo si descrive col sommario e si condivide con l'immagine in
 * evidenza; un archivio non ha traduzioni
 */
export function metadataProps(uri: string, node: Node) {
  const base = { uri, seoTitle: null, description: null, translations: [], image: null, article: null };
  const translations = "translations" in node ? node.translations.flatMap(({ uri }) => (uri ? [uri] : [])) : [];
  switch (node.__typename) {
    case "Page":
      return { ...base, title: node.title, seoTitle: node.seo.title, description: node.seo.metaDesc, translations };
    case "Post":
      return {
        ...base,
        title: node.title,
        seoTitle: node.seo.title,
        description: node.seo.metaDesc ?? node.articolo.sommario,
        translations,
        image: imageProps(node.featuredImage),
        article: { published: node.dateGmt, modified: node.modifiedGmt },
      };
    case "ContentType":
      return { ...base, title: node.label };
    default:
      return { ...base, title: node.name, translations };
  }
}

/** Il nome di un nodo nel breadcrumb: il titolo, o il nome di archivi e termini; il padre senza nome è la home */
function nameOf(node: Node | ParentNode): string | null {
  if (node.__typename === "ContentType") return node.label;
  if ("name" in node) return node.name;
  return "title" in node ? node.title : null;
}

/**
 * I passi del breadcrumb dopo la home, fino al nodo (D14): una pagina ha i suoi antenati, ogni altro nodo quello
 * dell'indirizzo padre, se ha un nome (un articolo il blog, una categoria figlia la madre)
 */
export function trailProps(uri: string, node: Node, parent: ParentNode | null) {
  const self = { name: nameOf(node) ?? "", href: uri };
  if (node.__typename === "Page") {
    return [...node.ancestors.nodes.toReversed().map(({ uri, title }) => ({ name: title, href: uri })), self];
  }
  const parentName = parent && nameOf(parent);
  return parentName ? [{ name: parentName, href: parentOf(uri) }, self] : [self];
}
