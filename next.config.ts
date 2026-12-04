import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { redirects } from "./src/lib/config";

const development = process.env.NODE_ENV === "development";

/**
 * La Content Security Policy (D5), senza nonce, che vuole pagine dinamiche: tutto dal sito, gli script e gli stili in
 * linea che Next e Motion scrivono, le immagini anche `data:` (l'arco di `ScrollMask`) e `blob:`, e in un riquadro solo
 * la mappa di Google, che il visitatore chiede col clic (`OfficeMap`). In sviluppo React vuole `eval`, Next la sua
 * connessione per ricaricare, e Vercel Analytics e Speed Insights i loro script di prova
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "frame-src https://www.google.com",
  `connect-src 'self'${development ? " ws: https://va.vercel-scripts.com" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // Nessun sito può mostrare questo dentro un suo riquadro
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    // `next dev` e `next build` avvisano quando una falla di sicurezza tocca la versione installata, e `next upgrade
    // --agent` aggiorna a quella sicura. È il valore predefinito, scritto come nei siti
    agentUpgrade: "security",
    // Il lucchetto di `instant()` (`@next/playwright`), solo nella build del test nel browser: mai in produzione
    exposeTestingApiInProductionBuild: process.env.EXPOSE_TESTING_API === "1",
    // Il router indovinerebbe l'albero di una rotta che non ha ancora visto: col catch-all `[[...uri]]` ne nasce un
    // giro di prefetch senza fine, centinaia di richieste al secondo dal blog (Next 16.4.6, come vercel/next.js#97135).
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
  // Gli header di D5, per ogni risposta
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
          // Due anni, anche per i sottodomini del dominio del sito; Vercel da sé mette sui domini dei clienti solo i due
          // anni. Senza `preload`, che è un impegno da prendere col cliente
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          // Vercel nasconde ai motori le anteprime sui suoi indirizzi, non su un dominio del cliente dato a un branch
          ...(process.env.VERCEL_ENV === "preview" ? [{ key: "X-Robots-Tag", value: "noindex" }] : []),
        ],
      },
    ];
  },
  images: {
    // Un mese invece di quattro ore: i file del CMS non cambiano sotto lo stesso indirizzo, e su Vercel ogni immagine
    // rifatta è una trasformazione in più da pagare
    minimumCacheTTL: 2678400,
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
