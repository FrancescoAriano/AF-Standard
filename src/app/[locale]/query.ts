// La query del layout (D6): uguale per ogni indirizzo, quindi in cache una volta sola. Aree: project, details

export const LAYOUT = /* GraphQL */ `
  query Layout {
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
      }
      operatingOffice {
        address
        zip
        city
        province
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
  }
`;

export type Office = {
  address: string | null;
  zip: string | null;
  city: string | null;
  province: string | null;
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
};
