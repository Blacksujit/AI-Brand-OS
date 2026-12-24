"use client";

import Link from "next/link";
import { PILE, PILE_CARD, PILE_PLACE, PILE_TILT } from "@/features/home/components/pile";
import { useDesk } from "@/features/layout/useDesk";
import type { Fact } from "@/lib/vault/vault";

/** The first few facts as paper cards: a row of three on phones, a loose pile large enough to read on a desk. Each opens Facts, where it can be changed. */
export function FactPile({ facts }: { facts: readonly Fact[] }) {
  const desk = useDesk();
  if (desk) {
    return (
      <ul className={PILE}>
        {facts.slice(0, 4).map((fact) => (
          <li key={fact.id} className={`${PILE_PLACE} ${PILE_TILT}`}>
            <Link href="/facts" className={`${PILE_CARD} block hover:bg-background`}>
              <span className="line-clamp-3 break-words">{fact.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="flex gap-2 py-2">
      {facts.slice(0, 3).map((fact) => (
        <li key={fact.id} className="min-w-0 flex-1 odd:-rotate-1 even:rotate-1">
          <Link href="/facts" className="block h-[72px] border border-foreground bg-background p-2 font-hand text-[18px] leading-[18px] active:bg-[var(--sheet)]">
            <span className="line-clamp-3 break-words">{fact.text}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
