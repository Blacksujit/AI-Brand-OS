import QRCode from "qrcode";
import { CopyUpiId } from "@/features/offer/components/CopyUpiId";
import type { PayableItem } from "@/features/offer/content";
import { SOLID_BUTTON } from "@/features/redpen/ui";
import { buildUpiUri } from "@/lib/payments/upi";

interface UpiPaymentProps {
  item: PayableItem;
  upiId: string;
  payeeName: string;
  supportEmail: string | null;
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN").format(amount);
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

/** QR code, deep link and proof-of-payment steps for one UPI payment (spec 04 §9.1 U2-U4). Rendered on the server. */
export async function UpiPayment({ item, upiId, payeeName, supportEmail }: UpiPaymentProps) {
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
  const amount = `₹${formatInr(item.amountInr)}`;

  return (
    <div className="grid gap-8 md:grid-cols-[280px_1fr] md:items-start">
      {/* Black on white, outside the paper palette, so every camera reads it. */}
      <figure className="mx-auto w-full max-w-[280px] border border-foreground bg-white p-2 md:mx-0">
        {/* SVG built by the qrcode library from our own URI: no user input reaches it. */}
        <div
          role="img"
          aria-label={`UPI QR code to pay ${amount} to ${upiId}`}
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <figcaption className="mt-1 text-center text-sm font-bold text-black">{amount}</figcaption>
      </figure>

      <ol className="list-decimal space-y-5 pl-5 leading-relaxed">
        <li>
          Scan the code with GPay, PhonePe, Paytm or your bank&apos;s app. The amount ({amount}) is filled in.
          <a
            href={uri}
            className={`${SOLID_BUTTON} mt-3 w-full md:hidden`}
          >
            Pay {amount} with a UPI app
          </a>
        </li>
        <li>
          Or pay {amount} to this UPI ID: <CopyUpiId upiId={upiId} />
        </li>
        <li>
          Email us the UTR (the 12-digit transaction ID in your UPI app).{" "}
          {supportEmail ? (
            <a href={utrMailto(supportEmail, item)} className="inline-flex min-h-[44px] items-center font-bold underline underline-offset-4 sm:min-h-0">
              Paid? Email us your UTR
            </a>
          ) : null}
        </li>
        <li>{item.afterPayment} Payments are non-refundable.</li>
      </ol>
    </div>
  );
}
