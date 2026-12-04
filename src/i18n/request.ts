import { notFound } from "next/navigation";
import * as rootParams from "next/root-params";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";

import { routing } from "./routing";

// La lingua viene da `next/root-params`, che non vale in Route Handler e Server Action: lì la si passa a mano,
// e arriva come `locale`
export default getRequestConfig(async ({ locale }) => {
  if (!locale) {
    const paramValue = await rootParams.locale();
    if (hasLocale(routing.locales, paramValue)) {
      locale = paramValue;
    } else {
      notFound();
    }
  }

  return {
    locale,
    // Il fuso delle date del CMS (§7 di `../AF-Console/docs/frontend.md`): un giorno si scrive uguale sul server e nel
    // browser
    timeZone: "Europe/Rome",
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
