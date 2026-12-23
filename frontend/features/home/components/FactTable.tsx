"use client";

import { useState, type ReactNode } from "react";
import { BirdLayer } from "@/features/bird/BirdLayer";
import { HOME_COPY } from "@/features/home/copy";
import { HAND_SIZE, nextHand, type Slots } from "@/features/home/factDesk";
import { useFactDesk } from "@/features/home/useFactDesk";
import { TEXT_BUTTON } from "@/features/redpen/styles";
import type { Fact } from "@/lib/vault/vault";

const copy = HOME_COPY.desk;
const CARD_SIZE = "h-[72px] w-full max-w-[152px] sm:max-w-[176px] lg:h-[88px] lg:max-w-[236px]";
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
  const [hand, setHand] = useState(() => ids.slice(0, HAND_SIZE));
  const { bird, full, toggle } = useFactDesk(hand, slots, onSlots);
  const count = slots.filter(Boolean).length;
  const line = full ? copy.full : count > 0 ? copy.picked(count, slots.length) : copy.pick(slots.length);

  return (
    <div ref={bird.stageRef} className="relative lg:flex lg:items-stretch lg:gap-12">
      <div data-sheet="" className="border border-foreground bg-[var(--sheet)] px-[18px] py-4 lg:w-[400px] lg:shrink-0 lg:px-7 lg:py-6">
        {children}
        <p aria-live="polite" className="mb-2.5 mt-[18px] min-h-[26px] text-muted-foreground">
          {line}
        </p>
        <div aria-hidden="true" className="flex flex-col items-center gap-2.5 sm:flex-row sm:justify-center lg:flex-col lg:justify-start lg:gap-3">
          {slots.map((_, index) => (
            <div key={index} data-slot="" className={`${CARD_SIZE} border border-dashed border-muted-foreground`} />
          ))}
        </div>
      </div>
      <div className="mt-[34px] flex flex-col lg:mt-0 lg:flex-1">
        <ul aria-label={copy.facts} className="grid flex-1 grid-cols-2 content-start gap-x-4 gap-y-[22px] sm:grid-cols-3 lg:grid-cols-2 lg:content-evenly lg:gap-y-[26px]">
          {hand.map((id) => {
            const text = facts.find((fact) => fact.id === id)?.text ?? "";
            return (
              <li key={id} className="flex max-sm:even:justify-end sm:max-lg:justify-center lg:even:justify-end">
                <button
                  type="button"
                  data-card={id}
                  aria-pressed={slots.includes(id)}
                  title={text}
                  onClick={() => toggle(id)}
                  className={`relative flex select-none items-center border border-foreground bg-background px-3.5 py-1.5 text-left font-hand leading-[1.05] text-foreground lg:cursor-grab lg:active:cursor-grabbing ${CARD_SIZE} ${text.length > SHORT_FACT ? "text-[17px] lg:text-[21px]" : "text-[22px] lg:text-[27px]"}`}
                >
                  <span className={`break-words ${text.length > SHORT_FACT ? "line-clamp-3" : "line-clamp-2"}`}>{text}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {ids.length > hand.length && (
          <button type="button" onClick={() => setHand(nextHand(ids, hand, slots))} className={`${TEXT_BUTTON} mt-4 self-start lg:self-end`}>
            {copy.others}
          </button>
        )}
      </div>
      <BirdLayer layerRef={bird.layerRef} />
    </div>
  );
}
