/** Shared looks of the journey screens (DESIGN.md "Layout"). Spacing here and in every file that uses it: 4 8 12 16 24 32 48 72. */
export const JOURNEY_COLUMN = "mx-auto w-full max-w-[608px] px-6";
export const JOURNEY_SHEET = "border border-foreground bg-[var(--sheet)] p-4";
/** Cards under each other. */
export const JOURNEY_STACK = "flex flex-col gap-3";
/** Helper text under a sheet. */
export const JOURNEY_HELP = "mt-4 text-lg leading-6 text-muted-foreground";
export const JOURNEY_SMALL = "text-base leading-6 text-muted-foreground";
/** Something went wrong, or the text can't be used. Ink, never red. */
export const JOURNEY_ALERT = "border border-foreground bg-[var(--sheet)] p-4 text-lg font-bold leading-6 text-foreground";
/** A link or a small action standing on its own. */
export const JOURNEY_LINK =
  "inline-flex min-h-[44px] items-center whitespace-nowrap text-base leading-6 text-foreground underline underline-offset-4";
