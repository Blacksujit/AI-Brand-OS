/**
 * Shared red-pen class names (DESIGN.md "Components"). Controls are 44px tall on phones (spec 005 FR-005).
 * Not a client module: server pages use these strings too.
 */
export const SOLID_BUTTON =
  "inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-foreground bg-foreground px-7 py-3 font-bold text-background transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-60";
export const OUTLINE_BUTTON =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] border border-foreground bg-transparent px-5 py-3 text-sm font-bold text-foreground transition-colors hover:bg-[var(--sheet)] active:bg-[var(--hairline)] disabled:cursor-not-allowed disabled:border-muted-foreground disabled:text-muted-foreground";
export const CHIP_BUTTON =
  "inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-muted-foreground px-3 py-1.5 text-sm text-foreground transition-colors hover:border-[var(--pen)] hover:text-[var(--pen)] active:bg-[var(--hairline)] disabled:opacity-50 sm:min-h-[36px]";
/** A link inside a sentence. */
export const TEXT_LINK = "text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground active:text-foreground";
/** The same look standing on its own, so it needs a full tap target. */
export const TEXT_BUTTON = `${TEXT_LINK} inline-flex min-h-[44px] items-center disabled:opacity-60 sm:min-h-[28px]`;
/** A small label on the page, not a mark on the post: never red. */
export const LABEL = "rounded-[4px] border border-foreground px-2 py-0.5 text-sm font-bold text-foreground";
/** One-line answer on a rule. Pencil, not hairline: the rule is the field's only edge. */
export const LINE_INPUT =
  "block min-h-[44px] w-full border-0 border-b border-muted-foreground bg-transparent px-0 py-2 text-foreground placeholder:text-muted-foreground focus:border-foreground";
/** A one-line field drawn as a box. */
export const BOX_INPUT = "block min-h-[46px] w-full rounded-[4px] border border-foreground bg-[var(--sheet)] px-3 py-2 text-foreground";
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
export const ACTION_ROW = "mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 sm:gap-x-7";
/**
 * The same row under text of any length: it waits at the bottom of the window until its own place scrolls into view.
 * On a phone only the button waits (STUCK_BUTTON), so the row itself has no box there.
 */
export const STUCK_ACTION_ROW =
  "max-sm:contents sm:sticky sm:bottom-0 sm:z-10 sm:mt-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-7 sm:gap-y-2 sm:bg-background sm:py-4";
export const STUCK_BUTTON =
  "w-full max-sm:sticky max-sm:bottom-4 max-sm:z-10 max-sm:mt-6 max-sm:shadow-[0_0_0_16px_var(--background)] sm:w-auto";
/** A step's `h1`: focused on each move, so no outline; the headline face comes from the component. */
export const STEP_HEADING = "text-foreground focus:outline-none";
/** The column every step sits in. */
export const STEP_COLUMN = "mx-auto w-full max-w-5xl px-6 pb-20 pt-10 sm:pt-16";
/** The `h1` size for pages and steps (spec 038 canvas). The landing headline and a question set their own (StepHeading). */
export const PAGE_HEADING_SIZE = "text-[46px] leading-[0.98] sm:text-[72px]";
/** Something went wrong, or the text can't be used. Ink, never red: red is only for marks on the post (spec 038). */
export const INK_ALERT = "max-w-[620px] border border-foreground bg-[var(--sheet)] px-[18px] py-3.5 text-[17px] font-bold text-foreground";
