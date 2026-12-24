import { JOURNEY_COLUMN } from "@/features/layout/styles";

/**
 * Shared red-pen class names (DESIGN.md "Components"). Two button heights at every width: 52px (LARGE_*) for the main choice, 44px for the rest.
 * Not a client module: server pages use these strings too.
 */
export const SOLID_BUTTON =
  "inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-foreground bg-foreground px-6 py-2 text-base font-bold leading-6 text-background transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-60";
export const OUTLINE_BUTTON =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] border border-foreground bg-transparent px-6 py-2 text-base font-bold leading-6 text-foreground transition-colors hover:bg-[var(--sheet)] active:bg-[var(--hairline)] disabled:cursor-not-allowed disabled:border-muted-foreground disabled:text-muted-foreground";
/** A link inside a sentence. */
export const TEXT_LINK = "text-base leading-6 text-muted-foreground underline underline-offset-4 hover:text-foreground active:text-foreground";
/** The same look standing on its own, so it needs a full tap target. */
export const TEXT_BUTTON = `${TEXT_LINK} inline-flex min-h-[44px] items-center disabled:opacity-60`;
/** A small label on the page, not a mark on the post: never red. */
export const LABEL = "rounded-[4px] border border-foreground px-2 text-base font-bold leading-6 text-foreground";
/** One-line answer on a rule. Pencil, not hairline: the rule is the field's only edge. */
export const LINE_INPUT =
  "block min-h-[44px] w-full border-0 border-b border-muted-foreground bg-transparent px-0 py-2 text-foreground placeholder:text-muted-foreground focus:border-foreground";
/** A one-line field drawn as a box. */
export const BOX_INPUT = "block min-h-[44px] w-full rounded-[4px] border border-foreground bg-[var(--sheet)] px-3 py-2 text-foreground";
/** The answer field when it is the one thing to fill in on a sheet: a heavier rule, in ink (spec 038). */
export const SHEET_LINE_INPUT =
  "block min-h-[44px] w-full border-0 border-b-2 border-foreground bg-transparent px-0 py-2 text-[19px] text-foreground placeholder:text-muted-foreground";

/** The one primary action on a step screen: 52px tall, 18px text (spec 007 canvas). Phones and desktop alike. */
export const LARGE_SOLID_BUTTON =
  "inline-flex min-h-[52px] items-center justify-center rounded-[4px] border border-foreground bg-foreground px-8 py-3 text-lg font-bold leading-6 text-background transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-60";
/** The second choice beside a large button: same height and text size, outlined. */
export const LARGE_OUTLINE_BUTTON =
  "inline-flex min-h-[52px] items-center justify-center rounded-[4px] border border-foreground bg-transparent px-8 py-3 text-lg font-bold leading-6 text-foreground transition-colors hover:bg-[var(--sheet)] active:bg-[var(--hairline)] disabled:opacity-60";
/** The same button when it can't do anything yet: outlined in pencil (spec 038). Pair with `aria-disabled` and say why. */
export const LARGE_OFF_BUTTON =
  "inline-flex min-h-[52px] cursor-not-allowed items-center justify-center rounded-[4px] border border-muted-foreground bg-transparent px-8 py-3 text-lg font-bold leading-6 text-muted-foreground";
/** The main button and the links beside it: on a phone the button takes its own row. */
export const ACTION_ROW = "mt-6 flex flex-wrap items-center gap-x-6 gap-y-2";
/** A step's `h1`: focused on each move, so no outline; the headline face comes from the component. */
export const STEP_HEADING = "text-foreground focus:outline-none";
/** The column every step sits in. */
export const STEP_COLUMN = `${JOURNEY_COLUMN} pb-[72px] pt-6 desk:pt-12`;
/** The `h1` size for pages and steps (spec 038 canvas). The landing headline and a question set their own (StepHeading). */
export const PAGE_HEADING_SIZE = "text-[40px] leading-none max-[359px]:text-[36px] md:text-[56px] desk:text-[80px]";
/** Something went wrong, or the text can't be used. Ink, never red: red is only for marks on the post (spec 038). */
export const INK_ALERT = "max-w-[620px] border border-foreground bg-[var(--sheet)] p-4 text-lg leading-6 font-bold text-foreground";
