/** Shared looks of the journey screens (DESIGN.md "Layout"). Spacing here and in every file that uses it: 4 8 12 16 24 32 48 72. */
export const JOURNEY_COLUMN = "mx-auto w-full max-w-[608px] px-6 desk:max-w-[1248px]";
/** The two columns of a desk screen: the work, and what goes with it. */
export const DESK_COLUMNS = "desk:grid desk:grid-cols-[minmax(0,752fr)_minmax(0,400fr)] desk:gap-12";
/** The second of them, on pages where it follows the first on a phone. */
export const DESK_ASIDE = "mt-12 min-w-0 desk:mt-0 desk:border-l desk:border-[var(--hairline)] desk:pl-12";
export const JOURNEY_SHEET = "border border-foreground bg-[var(--sheet)] p-4 desk:p-8";
/** A sheet in a stack on phones, a tile in a wall of three on a desk. */
export const JOURNEY_TILE = "border border-foreground bg-[var(--sheet)] p-4 desk:flex desk:min-h-[232px] desk:flex-col desk:p-6";
/** Cards under each other. */
export const JOURNEY_STACK = "flex flex-col gap-3";
/** Helper text under a sheet. */
export const JOURNEY_HELP = "mt-4 text-lg leading-6 text-muted-foreground";
export const JOURNEY_SMALL = "text-base leading-6 text-muted-foreground";
/** Something went wrong, or the text can't be used. Ink, never red. */
export const JOURNEY_ALERT = "border border-foreground bg-[var(--sheet)] p-4 text-lg font-bold leading-6 text-foreground";
/** On a desk the main button ends the sheet it belongs to, instead of the dock. */
export const JOURNEY_SHEET_END = "mt-8";
/** A link or a small action standing on its own. */
export const JOURNEY_LINK =
  "inline-flex min-h-[44px] items-center whitespace-nowrap text-base leading-6 text-foreground underline underline-offset-4";
