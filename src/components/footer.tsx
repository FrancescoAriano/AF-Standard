type Props = {
  name: string;
  /** Già con la sua etichetta, come «P. IVA 01234567890» */
  vatNumber: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  social: { label: string; href: string }[];
};

/** Il piede: chi è il sito e come raggiungerlo */
export function Footer({ name, vatNumber, address, email, phone, social }: Props) {
  return (
    <footer className="mx-auto flex w-full max-w-5xl flex-wrap justify-between gap-8 border-t border-current/10 px-6 py-12 text-sm">
      <address className="flex flex-col gap-1 not-italic">
        <span className="font-semibold uppercase tracking-widest">{name}</span>
        {address && <span>{address}</span>}
        {vatNumber && <span>{vatNumber}</span>}
        {email && <a href={`mailto:${email}`}>{email}</a>}
        {phone && <a href={`tel:${phone.replaceAll(" ", "")}`}>{phone}</a>}
      </address>
      {social.length > 0 && (
        <ul className="flex flex-wrap gap-x-6 gap-y-2 uppercase tracking-widest">
          {social.map(({ label, href }) => (
            <li key={href}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
      )}
    </footer>
  );
}
