import QRCode from "qrcode";
import { CopyUpiId } from "@/features/offer/components/CopyUpiId";
import { formatInr } from "@/features/offer/components/PlanRow";
import type { PayableItem } from "@/features/offer/content";
import { buildUpiUri } from "@/lib/payments/upi";

interface UpiPaymentProps {
  /** In the narrow second column, so the code sits above the steps at every width. */
  beside?: boolean;
  item: PayableItem;
  upiId: string;
  payeeName: string;
  supportEmail: string | null;
}

function utrMailto(email: string, item: PayableItem): string {
  const subject = `Paid: ${item.name}, ₹${formatInr(item.amountInr)}`;
  const body = [
    `I paid ₹${formatInr(item.amountInr)} by UPI for ${item.name}.`,
    "",
    "UTR / transaction ID: ",
    "Paid from UPI ID or name: ",
    "Send the Pro code to (if not this address): ",
  ].join("\n");
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * UPI ID, QR code and proof-of-payment steps for one UPI payment (spec 04 §9.1 U2-U4). Rendered on the server.
 * The URI goes into the QR code only, never into a link: UPI apps declined it when opened from the page (decision 9).
 */
export async function UpiPayment({ beside = false, item, upiId, payeeName, supportEmail }: UpiPaymentProps) {
  const uri = buildUpiUri({
    payeeId: upiId,
    payeeName,
    amountInr: item.amountInr,
    note: item.name,
  });
  const qrSvg = await QRCode.toString(uri, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 4,
  });
  // A PNG copy to save: UPI apps scan saved images from the gallery, but not SVGs. Same URI, so the same payment.
  const qrPng = await QRCode.toDataURL(uri, {
    type: "image/png",
    errorCorrectionLevel: "M",
    margin: 4,
    width: 512,
  });
  const amount = `₹${formatInr(item.amountInr)}`;

  return (
    <div className={`grid gap-8 ${beside ? "" : "desk:grid-cols-[280px_1fr] desk:items-start"}`}>
      {/* Black on white, outside the paper palette, so every camera reads it. */}
      <figure className="order-last mx-auto w-full max-w-[280px] border border-foreground bg-white p-2 md:order-none md:mx-0">
        {/* SVG built by the qrcode library from our own URI: no user input reaches it. */}
        <div
          role="img"
          aria-label={`UPI QR code to pay ${amount} to ${upiId}`}
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <figcaption className="mt-1 text-center text-base font-bold text-black">{amount}</figcaption>
        <a
          href={qrPng}
          download="plainspoke-upi-qr.png"
          className="mt-2 flex min-h-[44px] items-center justify-center border border-black text-base font-bold text-black underline-offset-4 hover:underline"
        >
          Save QR code
        </a>
      </figure>

      <ol className="list-decimal space-y-4 pl-4 leading-relaxed">
        <li>
          <span className="md:hidden">
            Copy this UPI ID. Or save the QR code below, then open your UPI app&apos;s scanner and pick the image from
            your gallery.
          </span>
          <span className="hidden md:inline">
            Scan the code with GPay, PhonePe, Paytm or your bank&apos;s app. Or copy this UPI ID.
          </span>
          <CopyUpiId upiId={upiId} />
        </li>
        <li>
          In your UPI app, pay <strong>{amount}</strong>. If you copied the ID, choose to pay a UPI ID, paste it and enter
          the amount yourself. The app shows the account holder&apos;s name, not {payeeName}.
        </li>
        <li>
          Email us the UTR (the 12-digit transaction ID in your UPI app).{" "}
          {supportEmail ? (
            <a href={utrMailto(supportEmail, item)} className="inline-flex min-h-[44px] items-center font-bold underline underline-offset-4">
              Paid? Email us your UTR
            </a>
          ) : null}
        </li>
        <li>{item.afterPayment} Payments are non-refundable.</li>
      </ol>
    </div>
  );
}
