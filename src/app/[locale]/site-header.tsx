import { getLocale, getMessages, getTranslations } from "next-intl/server";

import { Header } from "@/components/header";
import { homePath, routing } from "@/i18n/routing";
import { addressLinkProps, officeOf, socialProps } from "@/templates/props";

import type { Translation } from "./[[...uri]]/query";
import { loadLayout } from "./load";

type Props = {
  /** L'indirizzo aperto, per segnare la sua voce del menu; `null` in una 404 */
  uri: string | null;
  translations: Translation[];
};

/**
 * La testata, che rende la pagina perché ha l'indirizzo e le traduzioni del nodo (D6): il menu di `navigation.header`
 * con la pagina aperta, e ogni altra lingua verso la traduzione pubblicata o, se non c'è, verso la sua home. Nome del
 * sito e anagrafica, per il menu mobile, vengono dalla query `Layout`, già in cache
 */
export async function SiteHeader({ uri, translations }: Props) {
  const locale = await getLocale();
  const [messages, t, { generalSettings, details }] = await Promise.all([
    getMessages(),
    getTranslations("site"),
    loadLayout(locale),
  ]);
  const languages = await Promise.all(
    routing.locales
      .filter((other) => other !== locale)
      .map(async (other) => ({
        locale: other,
        // Ogni lingua si chiama col nome che ha in sé: «English» anche da una pagina in italiano
        name: (await getTranslations({ locale: other, namespace: "site" }))("language"),
        href: translations.find(({ language }) => language.code.toLowerCase() === other)?.uri ?? homePath(other),
      })),
  );
  // Col tipo scritto, perché una landing può non avere menu, e `{}` non direbbe com'è una voce
  const menu = Object.values<{ label: string; href: string }>(messages.navigation.header);

  return (
    <Header
      name={generalSettings.title ?? ""}
      homeHref={homePath(locale)}
      menuLabel={t("menu")}
      items={menu.map(({ label, href }) => ({ label, href, current: href === uri }))}
      languages={{ label: t("languages"), items: languages }}
      address={addressLinkProps(officeOf(details), t("map"), messages.form.newTab)}
      social={socialProps(details.social, messages.footer.social)}
      openLabel={t("openMenu")}
      closeLabel={t("closeMenu")}
    />
  );
}
