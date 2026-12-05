import Link from "next/link";
import { Button } from "@/features/ui/Button";
import type { PayableItemId } from "@/features/offer/content";

interface PayButtonProps {
  item: PayableItemId;
  label: string;
  variant?: "default" | "outline";
}

/** Opens the UPI payment page for one item (spec 04 §9). */
export function PayButton({ item, label, variant = "default" }: PayButtonProps) {
  return (
    <Button variant={variant} size="lg" className="w-full rounded-[4px] font-bold" asChild>
      <Link href={`/pay/${item}`}>{label}</Link>
    </Button>
  );
}
