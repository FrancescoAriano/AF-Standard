// Gli indirizzi di tutto il sito (Q12 di `../HelloCMS/docs/wp-queries.md`), per `generateStaticParams` del catch-all e
// per la sitemap: ogni contenuto e ogni termine con dei contenuti, in ogni lingua. I contenuti senza indirizzi, come i
// popup, hanno `uri` nullo. Aree: posts, taxonomies

export const URIS = /* GraphQL */ `
  query Uris($after: String) {
    contentNodes(first: 100, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        uri
      }
    }
    terms(first: 100, where: { hideEmpty: true }) {
      nodes {
        uri
      }
    }
  }
`;

export type UrisQuery = {
  contentNodes: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    nodes: { uri: string | null }[];
  };
  terms: { nodes: { uri: string | null }[] };
};
