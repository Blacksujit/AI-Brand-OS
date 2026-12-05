import { Button } from "@/features/ui/Button";
import { siteConfig } from "@/lib/config/site";
import type { CheckoutKey } from "@/features/offer/content";

interface CheckoutButtonProps {
  checkoutKey: CheckoutKey;
  label: string;
  productName: string;
  variant?: "default" | "outline";
}

/**
 * Opens the hosted checkout when its link is configured.
 * Until payment links are live it falls back to an email order, or to a disabled button.
 */
export function CheckoutButton({ checkoutKey, label, productName, variant = "default" }: CheckoutButtonProps) {
  const href = siteConfig.checkout[checkoutKey];
  const className = "w-full rounded-[4px] font-bold";

  if (href) {
    return (
      <Button variant={variant} size="lg" className={className} asChild>
        <a href={href} rel="noopener">
          {label}
        </a>
      </Button>
    );
  }

  if (siteConfig.supportEmail) {
    const subject = encodeURIComponent(`I want to buy ${siteConfig.name} ${productName}`);
    return (
      <Button variant={variant} size="lg" className={className} asChild>
        <a href={`mailto:${siteConfig.supportEmail}?subject=${subject}`}>{label.replace(/^Pay/, "Buy")} by email</a>
      </Button>
    );
  }

  return (
    <Button variant={variant} size="lg" className={className} disabled>
      Checkout opens soon
    </Button>
  );
}
