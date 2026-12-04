import type { PageNode } from "@/app/[locale]/[[...uri]]/query";
import { DotButton } from "@/components/dot-button";
import { MaskCursor } from "@/components/effects/mask-cursor";
import { SwapButton } from "@/components/swap-button";

import { linkProps } from "../props";

/** Il titolo e il testo nascosto hanno lo stesso aspetto, così il cerchio scopre l'uno al posto dell'altro */
const LARGE = "text-[clamp(2.5rem,8vw,7rem)] leading-none text-balance";
const COLUMN = "mx-auto w-full max-w-5xl px-6";

/**
 * 16 · L'invito: un titolo grande dove il cerchio del mouse scopre il testo nascosto, e i due bottoni. Il riquadro del
 * cerchio è largo quanto lo schermo, così il cerchio non si taglia al bordo della colonna, e alto quanto il più lungo
 * dei due testi. Il testo nascosto lo legge anche il lettore di schermo
 */
export function InviteSection({ invite }: { invite: PageNode["invito"] }) {
  const cta = linkProps(invite?.cta ?? null);
  const secondary = linkProps(invite?.secondaria ?? null);
  if (!invite?.titolo && !cta && !secondary) return null;
  return (
    <section className="grid gap-8 py-12">
      {invite?.titolo && (
        <MaskCursor
          className="py-24"
          hidden={invite.nascosto && <p className={`${COLUMN} ${LARGE}`}>{invite.nascosto}</p>}
        >
          <div className={`grid ${COLUMN}`}>
            <h2 className={`[grid-area:1/1] ${LARGE}`}>{invite.titolo}</h2>
            {invite.nascosto && (
              <>
                <p className="sr-only">{invite.nascosto}</p>
                {/* Invisibile: tiene il riquadro alto quanto il testo nascosto */}
                <p aria-hidden="true" className={`invisible [grid-area:1/1] ${LARGE}`}>
                  {invite.nascosto}
                </p>
              </>
            )}
          </div>
        </MaskCursor>
      )}
      {(cta || secondary) && (
        <div className={`flex flex-wrap gap-4 ${COLUMN}`}>
          {cta && (
            <DotButton href={cta.href} target={cta.target ?? undefined}>
              {cta.label}
            </DotButton>
          )}
          {secondary && (
            <SwapButton href={secondary.href} target={secondary.target ?? undefined}>
              {secondary.label}
            </SwapButton>
          )}
        </div>
      )}
    </section>
  );
}
