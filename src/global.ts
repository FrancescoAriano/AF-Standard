import type messages from "../messages/it.json";

import type { routing } from "./i18n/routing";

// I tipi di next-intl: una chiave che non c'è nei messaggi della lingua predefinita non compila. Che le altre lingue
// abbiano le stesse chiavi lo prova test/unit/messages.test.ts
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}

// Le variabili CSS in `style`, come `{ "--x": "1em" }`: i tipi di React conoscono solo le proprietà
declare module "react" {
  interface CSSProperties {
    [variable: `--${string}`]: string | number;
  }
}
