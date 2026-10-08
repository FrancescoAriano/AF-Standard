import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { redirects } from "./src/lib/config";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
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
