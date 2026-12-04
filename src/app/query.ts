// Gli indirizzi di tutto il sito (Q12 di `../AF-Console/docs/wp-queries.md`), per `generateStaticParams` del catch-all
// e per la sitemap, in ogni lingua e a pagine di 100: i contenuti con la data dell'ultima modifica, e i termini con dei
// contenuti. I contenuti senza indirizzi, come i popup, hanno `uri` nullo. Aree: posts; i termini anche taxonomies

export const URIS = /* GraphQL */ `
  query Uris($after: String) {
    contentNodes(first: 100, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        uri
        modifiedGmt
      }
    }
  }
`;

export const TERM_URIS = /* GraphQL */ `
  query TermUris($after: String) {
    terms(first: 100, after: $after, where: { hideEmpty: true }) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        uri
      }
    }
  }
`;

type PageInfo = { hasNextPage: boolean; endCursor: string | null };

export type UrisQuery = {
  contentNodes: { pageInfo: PageInfo; nodes: { uri: string | null; modifiedGmt: string }[] };
};

export type TermUrisQuery = {
  terms: { pageInfo: PageInfo; nodes: { uri: string | null }[] };
};
