/**
 * UPI payment requests (spec 04 §9.3). Pure: builds the `upi://pay` URI inside the QR code. Never use it as a link: apps
 * declined it when opened from the page (decision 9).
 * The parameters follow NPCI's UPI linking spec: pa (payee address), pn (payee name), am (amount), cu (currency), tn (note).
 */

const UPI_ID = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

export interface UpiPaymentRequest {
  /** The payee's UPI ID (VPA), e.g. name@bank. */
  payeeId: string;
  payeeName: string;
  /** Whole rupees. */
  amountInr: number;
  /** Shown to the payer and on the payee's statement. */
  note: string;
}

export function isValidUpiId(id: string): boolean {
  return UPI_ID.test(id);
}

export function buildUpiUri({ payeeId, payeeName, amountInr, note }: UpiPaymentRequest): string {
  if (!isValidUpiId(payeeId)) {
    throw new Error(`Invalid UPI ID: ${payeeId}`);
  }
  if (!Number.isSafeInteger(amountInr) || amountInr <= 0) {
    throw new Error(`UPI amount must be a positive whole number of rupees, got ${amountInr}`);
  }
  // pa stays literal: isValidUpiId allows only URI-safe characters, and some UPI apps don't decode "%40".
  const params: Array<[string, string]> = [
    ["pn", payeeName],
    ["am", amountInr.toFixed(2)],
    ["cu", "INR"],
    ["tn", note],
  ];
  return `upi://pay?pa=${payeeId}&${params.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&")}`;
}
