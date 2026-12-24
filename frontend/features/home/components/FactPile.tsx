"use client";

import { PILE, PILE_CARD, PILE_PLACE, PILE_TILT } from "@/features/home/components/pile";
import { useDesk } from "@/features/layout/useDesk";
import type { Fact } from "@/lib/vault/vault";

/** The first few facts as paper cards: a row of three on phones, a loose pile large enough to read on a desk. */
export function FactPile({ facts }: { facts: readonly Fact[] }) {
  const desk = useDesk();
  if (desk) {
    return (
      <ul className={PILE}>
        {facts.slice(0, 4).map((fact) => (
          <li key={fact.id} className={`${PILE_PLACE} ${PILE_CARD} ${PILE_TILT}`}>
            <span className="line-clamp-3 break-words">{fact.text}</span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="flex gap-1 py-1">
      {facts.slice(0, 3).map((fact) => (
        <li key={fact.id} className="h-[72px] min-w-0 flex-1 border border-foreground bg-background p-2 font-hand text-[18px] leading-[18px] odd:-rotate-1 even:rotate-1">
          <span className="line-clamp-3 break-words">{fact.text}</span>
        </li>
      ))}
    </ul>
  );
}
