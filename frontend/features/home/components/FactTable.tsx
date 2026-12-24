"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { BirdLayer } from "@/features/bird/BirdLayer";
import { HOME_COPY } from "@/features/home/copy";
import { fitHand, nextHand, type Slots } from "@/features/home/factDesk";
import { useFactDesk } from "@/features/home/useFactDesk";
import { JourneySection } from "@/features/layout/JourneyScreen";
import { JOURNEY_LINK, JOURNEY_SHEET, JOURNEY_SMALL } from "@/features/layout/styles";
import type { Fact } from "@/lib/vault/vault";

const copy = HOME_COPY.desk;
/** A card is as wide as its place on the sheet: the sheet's edge and padding (34px) shared out over the columns. */
const CARD_SIZE = "h-[72px] w-[calc(100%-17px)] sm:w-[calc(100%-11.33px)]";
const COLUMNS = "grid grid-cols-2 gap-3 sm:grid-cols-3";
/** Longer than this doesn't fit two lines of large handwriting. */
const SHORT_FACT = 34;

interface FactTableProps {
  facts: readonly Fact[];
  slots: Slots;
  onSlots: (slots: Slots) => void;
  /** The writing part of the sheet. */
  children: ReactNode;
}

/** The sheet with places for facts, and the saved facts as cards beside it (spec 038, canvas row 16). */
export function FactTable({ facts, slots, onSlots, children }: FactTableProps) {
  const ids = facts.map((fact) => fact.id);
  const [dealt, setDealt] = useState(() => fitHand([], ids, slots));
  const hand = useMemo(() => fitHand(dealt, facts.map((fact) => fact.id), slots), [dealt, facts, slots]);
  const { bird, full, toggle } = useFactDesk(hand, slots, onSlots);
  const count = slots.filter(Boolean).length;
  const line = full ? copy.full : count > 0 ? copy.picked(count, slots.length) : copy.pick(slots.length);

  return (
    <div ref={bird.stageRef} className="relative">
      <div data-sheet="" className={JOURNEY_SHEET}>
        {children}
        <p aria-live="polite" className={`mb-2 mt-3 ${JOURNEY_SMALL}`}>
          {line}
        </p>
        <div aria-hidden="true" className={COLUMNS}>
          {slots.map((_, index) => (
            <div key={index} data-slot="" className="h-[72px] border border-dashed border-muted-foreground" />
          ))}
        </div>
      </div>
      <JourneySection
        title={copy.facts}
        action={
          <Link href="/facts" className={JOURNEY_LINK}>
            {copy.seeAll(facts.length)}
          </Link>
        }
      >
        <ul aria-label={copy.facts} className={`${COLUMNS} py-1`}>
          {hand.map((id) => {
            const text = facts.find((fact) => fact.id === id)?.text ?? "";
            return (
              <li key={id} className="flex max-sm:even:justify-end sm:[&:nth-child(3n)]:justify-end sm:[&:nth-child(3n+2)]:justify-center">
                <button
                  type="button"
                  data-card={id}
                  aria-pressed={slots.includes(id)}
                  title={text}
                  onClick={() => toggle(id)}
                  className={`relative flex select-none items-center border border-foreground bg-background px-3 py-1 text-left font-hand text-foreground lg:cursor-grab lg:active:cursor-grabbing ${CARD_SIZE} ${text.length > SHORT_FACT ? "text-[18px] leading-5" : "text-2xl leading-6"}`}
                >
                  <span className={`break-words ${text.length > SHORT_FACT ? "line-clamp-3" : "line-clamp-2"}`}>{text}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {ids.length > hand.length && (
          <button type="button" onClick={() => setDealt(nextHand(ids, hand, slots))} className={`${JOURNEY_LINK} mt-2`}>
            {copy.others}
          </button>
        )}
      </JourneySection>
      <BirdLayer layerRef={bird.layerRef} />
    </div>
  );
}
