import { payableItems, type PayableItemId } from "@/features/offer/content";
import { WAITLIST_PAGE_COPY as copy } from "@/features/waitlist/copy";

export interface SkipOption {
  id: PayableItemId;
  href: string;
  title: string;
  price: string;
  detail: string;
}

/** Same grouping as the pricing page (en-IN); not imported from there because that file is a component. */
const inr = (amount: number): string => `₹${new Intl.NumberFormat("en-IN").format(amount)}`;

const OPTION_IDS = ["pro-month", "founding-pro"] as const satisfies readonly PayableItemId[];

/** Prices come from payableItems, so this block and the pay pages cannot disagree. */
export function skipOptions(): SkipOption[] {
  return OPTION_IDS.map((id) => ({
    id,
    href: `/pay/${id}`,
    title: copy.skipTitles[id],
    price: inr(payableItems[id].amountInr),
    detail: copy.skipDetails[id],
  }));
}
