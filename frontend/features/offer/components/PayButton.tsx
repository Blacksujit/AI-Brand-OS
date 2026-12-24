import Link from "next/link";
import type { PayableItemId } from "@/features/offer/content";
import { LARGE_OUTLINE_BUTTON, LARGE_SOLID_BUTTON } from "@/features/redpen/styles";

interface PayButtonProps {
  item: PayableItemId;
  label: string;
  variant?: "default" | "outline";
}

/** Opens the UPI payment page for one item (spec 04 §9). */
export function PayButton({ item, label, variant = "default" }: PayButtonProps) {
  return (
    <Link href={`/pay/${item}`} className={`${variant === "outline" ? LARGE_OUTLINE_BUTTON : LARGE_SOLID_BUTTON} w-full`}>
      {label}
    </Link>
  );
}
