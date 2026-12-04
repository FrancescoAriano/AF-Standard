import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Il .env di sviluppo, come lo legge Next: senza, il test col CMS si salterebbe anche con ../AF-Console acceso
if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: [
      // `server-only` esplode fuori dai React Server Components: nei test va a vuoto, come fa Next con la
      // condizione di export `react-server`
      {
        find: "server-only",
        replacement: fileURLToPath(new URL("node_modules/server-only/empty.js", import.meta.url)),
      },
    ],
  },
  test: {
    include: ["test/**/*.test.ts"],
  },
});
