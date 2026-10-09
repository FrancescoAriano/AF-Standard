/**
 * Il testo formattato: dal CMS è HTML sicuro per costruzione (D6), da `content/` è scritto dallo sviluppatore. Il solo
 * posto dove il sito inserisce HTML. I link restano sottolineati, perché nel testo non li distingue il solo colore; una
 * parola o un indirizzo lungo vanno a capo, un blocco di codice scorre di lato, così il testo non allarga la pagina
 */
export function RichText({ html }: { html: string }) {
  return (
    <div
      className="flex max-w-2xl flex-col gap-4 text-lg text-pretty wrap-break-word [&_a]:underline [&_a]:underline-offset-4 [&_blockquote]:border-l [&_blockquote]:pl-6 [&_h2]:mt-6 [&_h2]:text-2xl [&_h3]:mt-4 [&_h3]:text-xl [&_h4]:font-semibold [&_li]:ml-6 [&_ol]:list-decimal [&_pre]:overflow-x-auto [&_strong]:font-semibold [&_ul]:list-disc"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
