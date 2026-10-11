// La query del layout (D6): uguale per ogni indirizzo di una lingua, quindi in cache una volta per lingua. Popup e
// marquee sono post type senza indirizzi (D13): fino a 50 per tipo nella lingua, il massimo che il costo ammette, e il
// layout sceglie quello del giorno. Aree: project, details, posts, media

import type { Image, Link } from "./[[...uri]]/query";

export const LAYOUT = /* GraphQL */ `
  query Layout($language: LanguageCodeFilterEnum!) {
    generalSettings {
      title
      url
    }
    details {
      legalName
      vatNumber
      email
      phone
      registeredOffice {
        address
        zip
        city
        province
        latitude
        longitude
      }
      operatingOffice {
        address
        zip
        city
        province
        latitude
        longitude
      }
      openingHours {
        dayOfWeek
        opens
        closes
      }
      social {
        facebook
        instagram
        linkedin
        x
        youtube
        telegram
        tiktok
        whatsapp
      }
    }
    popups(first: 50, where: { language: $language }) {
      nodes {
        databaseId
        title
        datiPopup {
          testo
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
          link {
            title
            url
            target
          }
          inizio
          fine
        }
      }
    }
    marquees(first: 50, where: { language: $language }) {
      nodes {
        datiMarquee {
          testo
          link {
            title
            url
            target
          }
          inizio
          fine
        }
      }
    }
  }
`;

export type Office = {
  address: string | null;
  zip: string | null;
  city: string | null;
  province: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type DayOfWeek = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";

/** Una fascia d'apertura, `HH:MM`: da lunedì a domenica e nell'ordine del giorno; un giorno senza fasce è chiuso */
export type OpeningHours = { dayOfWeek: DayOfWeek; opens: string; closes: string };

/** Giorni `AAAA-MM-GG`, compresi, nell'ora di Roma: senza inizio vale da subito, senza fine non scade */
type Schedule = { inizio: string | null; fine: string | null };

/** `databaseId` è lo stesso in ogni traduzione */
export type Popup = {
  databaseId: string;
  title: string;
  datiPopup: ({ testo: string | null; immagine: Image | null; link: Link | null } & Schedule) | null;
};

export type Marquee = {
  datiMarquee: ({ testo: string | null; link: Link | null } & Schedule) | null;
};

export type LayoutQuery = {
  generalSettings: {
    title: string | null;
    url: string | null;
  };
  details: {
    legalName: string | null;
    vatNumber: string | null;
    email: string | null;
    phone: string | null;
    registeredOffice: Office | null;
    operatingOffice: Office | null;
    openingHours: OpeningHours[];
    social: {
      facebook: string | null;
      instagram: string | null;
      linkedin: string | null;
      x: string | null;
      youtube: string | null;
      telegram: string | null;
      tiktok: string | null;
      whatsapp: string | null;
    };
  };
  popups: { nodes: Popup[] };
  marquees: { nodes: Marquee[] };
};
