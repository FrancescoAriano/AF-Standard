// La query di ogni indirizzo tranne la home (D6): il nodo, con un ramo per tipo e in ogni ramo tutto ciò che la pagina
// mostra. Un gruppo che il template della traduzione non ha vale `null`. Archivi e termini danno i loro primi 12
// contenuti, dal più recente. Aree: posts, taxonomies, media

export const PAGINA = /* GraphQL */ `
  query Pagina($uri: String!) {
    nodeByUri(uri: $uri) {
      __typename
      ... on Page {
        title
        template {
          templateName
        }
        seo {
          title
        }
        translations {
          uri
          language {
            code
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
      }
      ... on Post {
        title
        dateGmt
        seo {
          title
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
          testo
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
        contentNodes(first: 12) {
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
        posts(first: 12) {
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
        posts(first: 12) {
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

export type Term = { name: string; uri: string };

export type PageNode = {
  __typename: "Page";
  title: string;
  template: { templateName: string };
  seo: { title: string | null };
  translations: Translation[];
  hero: {
    titolo: string;
    sottotitolo: string | null;
    immagine: Image | null;
    cta: Link | null;
  } | null;
  contenuto: { testo: string | null } | null;
};

export type PostNode = {
  __typename: "Post";
  title: string;
  dateGmt: string;
  seo: { title: string | null };
  translations: Translation[];
  featuredImage: Image | null;
  categories: { nodes: Term[] };
  tags: { nodes: Term[] };
  articolo: {
    testo: string | null;
    correlati: { nodes: Card[] } | null;
  };
};

export type ArchiveNode = {
  __typename: "ContentType";
  label: string;
  contentNodes: { nodes: Card[] };
};

export type TermNode = {
  __typename: "Category" | "Tag";
  name: string;
  translations: Translation[];
  posts: { nodes: Card[] };
};

export type PaginaQuery = { nodeByUri: PageNode | PostNode | ArchiveNode | TermNode | null };
