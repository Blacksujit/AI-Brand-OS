"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { BirdLayer } from "@/features/bird/components/BirdLayer";
import { PILE, PILE_CARD, PILE_PLACE } from "@/features/home/components/pile";
import { HOME_COPY } from "@/features/home/copy";
import { fitHand, nextHand, type Slots } from "@/features/home/factDesk";
import { useFactDesk } from "@/features/home/useFactDesk";
import { JourneyScreen, JourneySection } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_LINK, JOURNEY_SHEET, JOURNEY_SHEET_END, JOURNEY_SMALL } from "@/features/layout/styles";
import type { Fact } from "@/lib/vault/vault";

const copy = HOME_COPY.desk;
/** A card is as wide as its place on the sheet: the sheet's edge and padding (34px) shared out over the columns. */
const CARD_SIZE = "h-[72px] w-[calc(100%-17px)] sm:w-[calc(100%-11.33px)]";
const COLUMNS = "grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3";
/** On a desk: the first column of JourneyScreen, less the sheet's edge and padding (66px) and two gaps (32px), in three. */
const PLACE_WIDTH = "w-[calc(((100cqw-48px)*752/1152-98px)/3)]";
/** Longer than this doesn't fit two lines of large handwriting. */
const SHORT_FACT = 34;
const CARD = "relative flex select-none items-center border border-foreground text-left font-hand text-foreground lg:cursor-grab lg:active:cursor-grabbing";

interface CardProps {
  id: string;
  text: string;
  picked: boolean;
  onToggle: () => void;
}

const smallText = (text: string): string => (text.length > SHORT_FACT ? "text-[18px] leading-5" : "text-2xl leading-6");
const smallClamp = (text: string): string => (text.length > SHORT_FACT ? "line-clamp-3" : "line-clamp-2");

function PhoneCard({ id, text, picked, onToggle }: CardProps) {
  return (
    <li className="flex max-sm:even:justify-end sm:[&:nth-child(3n)]:justify-end sm:[&:nth-child(3n+2)]:justify-center">
      <button type="button" data-card={id} aria-pressed={picked} title={text} onClick={onToggle} className={`${CARD} bg-background px-3 py-1 ${CARD_SIZE} ${smallText(text)}`}>
        <span className={`break-words ${smallClamp(text)}`}>{text}</span>
      </button>
    </li>
  );
}

/** Large in the pile, the size of its place once picked. An unseen copy holds its spot, so the pile never moves; the negative margin keeps a picked card from stretching a one-line spot. */
function DeskCard({ id, text, picked, onToggle }: CardProps) {
  return (
    <li className={`grid ${PILE_PLACE}`}>
      <span data-home="" aria-hidden="true" className={`invisible col-start-1 row-start-1 ${PILE_CARD}`}>
        <span className="line-clamp-3 break-words">{text}</span>
      </span>
      <button
        type="button"
        data-card={id}
        aria-pressed={picked}
        title={text}
        onClick={onToggle}
        className={`${CARD} col-start-1 row-start-1 place-self-center ${picked ? `-my-4 h-24 ${PLACE_WIDTH} bg-background px-4 py-1 ${smallText(text)}` : `h-full w-full ${PILE_CARD}`}`}
      >
        <span className="line-clamp-3 break-words">{text}</span>
      </button>
    </li>
  );
}

interface FactDeskProps {
  /** Two columns. Fixed for as long as this is mounted: give another layout another `key`. */
  desk: boolean;
  facts: readonly Fact[];
  slots: Slots;
  onSlots: (slots: Slots) => void;
  /** The writing part of the sheet. */
  writing: ReactNode;
  dock: ReactNode;
}

/** The Write screen with saved facts: a sheet with places for them, and the facts as cards beside or below it (spec 038, canvas row 16). */
export function FactDesk({ desk, facts, slots, onSlots, writing, dock }: FactDeskProps) {
  const ids = facts.map((fact) => fact.id);
  const [dealt, setDealt] = useState(() => fitHand([], ids, slots));
  const hand = useMemo(() => fitHand(dealt, facts.map((fact) => fact.id), slots), [dealt, facts, slots]);
  const { bird, full, toggle } = useFactDesk(hand, slots, onSlots, desk);
  const count = slots.filter(Boolean).length;
  const line = full ? copy.full : count > 0 ? copy.picked(count, slots.length) : copy.pick(slots.length);
  const Card = desk ? DeskCard : PhoneCard;

  const sheet = (
    <div data-sheet="" className={JOURNEY_SHEET}>
      {writing}
      <p aria-live="polite" className={`mb-2 mt-3 desk:mb-3 desk:mt-6 ${JOURNEY_SMALL}`}>
        {line}
      </p>
      <div aria-hidden="true" className={`${COLUMNS} desk:gap-4`}>
        {slots.map((_, index) => (
          <div key={index} data-slot="" className="h-[72px] border border-dashed border-muted-foreground desk:h-24" />
        ))}
      </div>
      {desk && <div className={JOURNEY_SHEET_END}>{dock}</div>}
    </div>
  );
  const cards = (
    <JourneySection
      title={copy.facts}
      action={
        <Link href="/facts" className={JOURNEY_LINK}>
          {copy.seeAll(facts.length)}
        </Link>
      }
    >
      <ul aria-label={copy.facts} className={desk ? PILE : `${COLUMNS} py-2`}>
        {hand.map((id) => (
          <Card key={id} id={id} text={facts.find((fact) => fact.id === id)?.text ?? ""} picked={slots.includes(id)} onToggle={() => toggle(id)} />
        ))}
      </ul>
      {ids.length > hand.length && (
        <button type="button" onClick={() => setDealt(nextHand(ids, hand, slots))} className={`${JOURNEY_LINK} mt-2`}>
          {copy.others}
        </button>
      )}
    </JourneySection>
  );
  const layer = <BirdLayer layerRef={bird.layerRef} />;

  if (desk) {
    return (
      <JourneyScreen title={copy.title} aside={cards} stage={{ ref: bird.stageRef, layer }} tabs>
        {sheet}
      </JourneyScreen>
    );
  }
  return (
    <JourneyScreen title={copy.title} dock={dock} tabs>
      <div ref={bird.stageRef} className="relative">
        {sheet}
        {cards}
        {layer}
      </div>
    </JourneyScreen>
  );
}
