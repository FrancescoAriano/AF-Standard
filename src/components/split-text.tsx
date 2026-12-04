import { Fragment } from "react";

type Props = {
  text: string;
  /** Il titolo che rende, coi suoi stili */
  as?: "h1" | "h2";
  className?: string;
};

/**
 * Un titolo che entra parola per parola, ognuna che sale da sotto una maschera (D12). Le parole sono nell'HTML ed
 * entrano in CSS col primo disegno, quindi niente aspetta JavaScript; con «riduci movimento» stanno ferme. Il lettore
 * di schermo legge il titolo una volta, dal suo `aria-label`
 */
export function SplitText({ text, as: Heading = "h1", className }: Props) {
  return (
    <Heading aria-label={text} className={className}>
      {text.split(" ").map((word, index) => (
        // Le parole di un titolo non cambiano: la posizione è la loro identità
        <Fragment key={index}>
          {/* La maschera lascia spazio sotto per le lettere che scendono, come «g» e «p» */}
          <span aria-hidden="true" className="-mb-[0.15em] inline-block overflow-hidden pb-[0.15em] align-bottom">
            <span
              className="inline-block animate-rise motion-reduce:animate-none"
              style={{ animationDelay: `${index * 0.075}s` }}
            >
              {word}
            </span>
          </span>{" "}
        </Fragment>
      ))}
    </Heading>
  );
}
