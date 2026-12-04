// La query di ogni indirizzo, home compresa (D6): il nodo, con un ramo per tipo e in ogni ramo tutto ciò che la pagina
// mostra. Un gruppo che il template della traduzione non ha vale `null`. Archivi e termini danno 12 contenuti dal più
// recente, dopo `$after` («Mostra altri»). Per il breadcrumb (D14) una pagina ha i suoi antenati, ogni altro nodo il
// nodo dell'indirizzo padre (`$parent`); per i filtri, le categorie con dei contenuti nella lingua (`$language`).
// Aree: posts, taxonomies, media

export const PAGINA = /* GraphQL */ `
  query Pagina($uri: String!, $parent: String!, $language: LanguageCodeFilterEnum!, $after: String) {
    nodeByUri(uri: $uri) {
      __typename
      ... on Page {
        title
        template {
          templateName
        }
        seo {
          title
          metaDesc
        }
        translations {
          uri
          language {
            code
          }
        }
        ancestors {
          nodes {
            uri
            ... on Page {
              title
            }
          }
        }
        hero {
          titolo
          sottotitolo
          immagine {
            node {
              sourceUrl
              altText
              mediaDetails {
                width
                height
              }
            }
          }
          cta {
            title
            url
            target
          }
        }
        contenuto {
          testo
        }
        sede {
          titolo
          testo
          immagine {
            node {
              sourceUrl
              altText
              mediaDetails {
                width
                height
              }
            }
          }
        }
        domande {
          titolo
          elenco {
            domanda
            risposta
          }
        }
        collage {
          immagini {
            nodes {
              sourceUrl
              altText
              mediaDetails {
                width
                height
              }
            }
          }
        }
        manifesto {
          testo
        }
        numeri {
          titolo
          elenco {
            valore
            etichetta
          }
        }
        servizi {
          titolo
          elenco {
            titolo
            testo
            immagine {
              node {
                sourceUrl
                altText
                mediaDetails {
                  width
                  height
                }
              }
            }
            link {
              title
              url
              target
            }
          }
        }
        metodo {
          titolo
          passi {
            titolo
            testo
          }
        }
        visione {
          titolo
          testo
          immagine {
            node {
              sourceUrl
              altText
              mediaDetails {
                width
                height
              }
            }
          }
        }
        parole {
          righe {
            testo
            immagine {
              node {
                sourceUrl
                altText
                mediaDetails {
                  width
                  height
                }
              }
            }
          }
        }
        lavori {
          titolo
          elenco {
            titolo
            testo
            immagine {
              node {
                sourceUrl
                altText
                mediaDetails {
                  width
                  height
                }
              }
            }
          }
        }
        galleria {
          immagini {
            nodes {
              sourceUrl
              altText
              mediaDetails {
                width
                height
              }
            }
          }
        }
        marchio {
          parola
          immagine {
            node {
              sourceUrl
              altText
              mediaDetails {
                width
                height
              }
            }
          }
        }
        clienti {
          righe {
            testo
          }
        }
        recensioni {
          titolo
          elenco {
            testo
            nome
            ruolo
          }
        }
        dalBlog {
          titolo
          articoli {
            nodes {
              uri
              ... on Post {
                title
                featuredImage {
                  node {
                    sourceUrl
                    altText
                    mediaDetails {
                      width
                      height
                    }
                  }
                }
              }
            }
          }
        }
        invito {
          titolo
          nascosto
          cta {
            title
            url
            target
          }
          secondaria {
            title
            url
            target
          }
        }
      }
      ... on Post {
        title
        dateGmt
        modifiedGmt
        seo {
          title
          metaDesc
        }
        translations {
          uri
          language {
            code
          }
        }
        featuredImage {
          node {
            sourceUrl
            altText
            mediaDetails {
              width
              height
            }
          }
        }
        categories {
          nodes {
            name
            uri
          }
        }
        tags {
          nodes {
            name
            uri
          }
        }
        articolo {
          sommario
          testo
          galleria {
            nodes {
              sourceUrl
              altText
              mediaDetails {
                width
                height
              }
            }
          }
          correlati {
            nodes {
              uri
              ... on Post {
                title
                featuredImage {
                  node {
                    sourceUrl
                    altText
                    mediaDetails {
                      width
                      height
                    }
                  }
                }
                articolo {
                  sommario
                }
              }
            }
          }
        }
      }
      ... on ContentType {
        label
        contentNodes(first: 12, after: $after) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            uri
            ... on Post {
              title
              featuredImage {
                node {
                  sourceUrl
                  altText
                  mediaDetails {
                    width
                    height
                  }
                }
              }
              articolo {
                sommario
              }
            }
          }
        }
      }
      ... on Category {
        name
        translations {
          uri
          language {
            code
          }
        }
        posts(first: 12, after: $after) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            uri
            title
            featuredImage {
              node {
                sourceUrl
                altText
                mediaDetails {
                  width
                  height
                }
              }
            }
            articolo {
              sommario
            }
          }
        }
      }
      ... on Tag {
        name
        translations {
          uri
          language {
            code
          }
        }
        posts(first: 12, after: $after) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            uri
            title
            featuredImage {
              node {
                sourceUrl
                altText
                mediaDetails {
                  width
                  height
                }
              }
            }
            articolo {
              sommario
            }
          }
        }
      }
    }
    genitore: nodeByUri(uri: $parent) {
      __typename
      ... on ContentType {
        label
      }
      ... on Category {
        name
      }
      ... on Tag {
        name
      }
    }
    categories(first: 100, where: { language: $language, hideEmpty: true }) {
      nodes {
        name
        uri
      }
    }
  }
`;

/** `width` e `height` sono `null` per gli SVG */
export type Image = {
  node: {
    sourceUrl: string;
    altText: string;
    mediaDetails: { width: number | null; height: number | null };
  };
};

export type Link = { title: string | null; url: string; target: string | null };

/** `uri` è `null` se a un antenato manca la traduzione */
export type Translation = { uri: string | null; language: { code: string } };

/** Un articolo nelle schede di archivi, termini e correlati */
export type Card = {
  uri: string;
  title: string;
  featuredImage: Image | null;
  articolo: { sommario: string | null } | null;
};

/** Una pagina di schede: `endCursor` porta a quella dopo, se `hasNextPage` */
export type Cards = {
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  nodes: Card[];
};

export type Term = { name: string; uri: string };

export type PageNode = {
  __typename: "Page";
  title: string;
  template: { templateName: string };
  seo: { title: string | null; metaDesc: string | null };
  translations: Translation[];
  /** Dal padre in su */
  ancestors: { nodes: { uri: string; title: string }[] };
  hero: {
    titolo: string;
    sottotitolo: string | null;
    immagine: Image | null;
    cta: Link | null;
  } | null;
  contenuto: { testo: string | null } | null;
  /** Del template Contatti */
  sede: { titolo: string | null; testo: string | null; immagine: Image | null } | null;
  /** Del template Contatti: le domande frequenti */
  domande: { titolo: string | null; elenco: { domanda: string; risposta: string }[] | null } | null;
  // Le sezioni della Home (§3 del piano): un ripetitore è una lista di righe, `null` se vuoto
  collage: { immagini: { nodes: Image["node"][] } | null } | null;
  manifesto: { testo: string | null } | null;
  numeri: { titolo: string | null; elenco: { valore: number; etichetta: string | null }[] | null } | null;
  servizi: {
    titolo: string | null;
    elenco: { titolo: string; testo: string | null; immagine: Image | null; link: Link | null }[] | null;
  } | null;
  metodo: { titolo: string | null; passi: { titolo: string; testo: string | null }[] | null } | null;
  visione: { titolo: string | null; testo: string | null; immagine: Image | null } | null;
  parole: { righe: { testo: string; immagine: Image | null }[] | null } | null;
  lavori: {
    titolo: string | null;
    elenco: { titolo: string; testo: string | null; immagine: Image | null }[] | null;
  } | null;
  galleria: { immagini: { nodes: Image["node"][] } | null } | null;
  marchio: { parola: string | null; immagine: Image | null } | null;
  clienti: { righe: { testo: string }[] | null } | null;
  recensioni: { titolo: string | null; elenco: { testo: string; nome: string; ruolo: string | null }[] | null } | null;
  /** Gli articoli nell'ordine scelto nel CMS, senza quelli che nella lingua non ci sono */
  dalBlog: { titolo: string | null; articoli: { nodes: Pick<Card, "uri" | "title" | "featuredImage">[] } | null } | null;
  invito: { titolo: string | null; nascosto: string | null; cta: Link | null; secondaria: Link | null } | null;
};

export type PostNode = {
  __typename: "Post";
  title: string;
  dateGmt: string;
  modifiedGmt: string;
  seo: { title: string | null; metaDesc: string | null };
  translations: Translation[];
  featuredImage: Image | null;
  categories: { nodes: Term[] };
  tags: { nodes: Term[] };
  articolo: {
    sommario: string | null;
    testo: string | null;
    galleria: { nodes: Image["node"][] } | null;
    correlati: { nodes: Card[] } | null;
  };
};

export type ArchiveNode = {
  __typename: "ContentType";
  label: string;
  contentNodes: Cards;
};

export type TermNode = {
  __typename: "Category" | "Tag";
  name: string;
  translations: Translation[];
  posts: Cards;
};

/** Il nodo dell'indirizzo padre: archivi e termini col loro nome, gli altri (la home) solo col tipo */
export type ParentNode =
  | { __typename: "ContentType"; label: string }
  | { __typename: "Category" | "Tag"; name: string }
  | { __typename: "Page" | "Post" };

export type PaginaQuery = {
  nodeByUri: PageNode | PostNode | ArchiveNode | TermNode | null;
  genitore: ParentNode | null;
  categories: { nodes: Term[] };
};
