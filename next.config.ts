import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { redirects } from "./src/lib/config";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    // Il lucchetto di `instant()` (`@next/playwright`), solo nella build del test nel browser: mai in produzione
    exposeTestingApiInProductionBuild: process.env.EXPOSE_TESTING_API === "1",
    // Il router indovinerebbe l'albero di una rotta che non ha ancora visto: col catch-all `[[...uri]]` ne nasce un
    // giro di prefetch senza fine, centinaia di richieste al secondo dal blog (Next 16.4.0, come vercel/next.js#97135).
    // Spento, il router chiede l'albero una volta per indirizzo; `navigation.spec.ts` prova che il giro non torna
    optimisticRouting: false,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Gli indirizzi del CMS finiscono con la barra (D7). La mette `src/proxy.ts`, solo sulle pagine: il 308 di Next
  // arriverebbe anche su /api/revalidate, e il CMS non segue i redirect
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  // I redirect di config/redirects.json, già validati (D2)
  async redirects() {
    return redirects;
  },
  // Gli header di D5: senza nonce, perché una CSP col nonce vuole pagine dinamiche
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Nessun sito può mostrare questo dentro un suo riquadro
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      // I file del CMS, negli store Vercel Blob dei progetti
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      // Le immagini segnaposto di «Demo», nel CMS e in content/: un sito vero le toglie
      new URL("https://picsum.photos/seed/**"),
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
