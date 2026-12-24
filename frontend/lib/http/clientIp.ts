import { createHash, timingSafeEqual } from "node:crypto";
import { isIPv4, isIPv6 } from "node:net";
import { directAddressHeader, onFly } from "@/lib/http/host";

const UNKNOWN = "unknown";

const digest = (value: string): Buffer => createHash("sha256").update(value).digest();

/** Constant time, also for values of different lengths. */
function sameSecret(given: string | null, secret: string): boolean {
  return given !== null && timingSafeEqual(digest(given), digest(secret));
}

/** The eight 16-bit groups of a valid IPv6 address. */
function ipv6Groups(address: string): number[] {
  const hex = address
    .replace(/%.*$/, "")
    .replace(/(\d+)\.(\d+)\.(\d+)\.(\d+)$/, (_, a, b, c, d) => `${(+a * 256 + +b).toString(16)}:${(+c * 256 + +d).toString(16)}`);
  const [head = "", tail] = hex.split("::");
  const parse = (part: string | undefined): number[] => (part ? part.split(":").map((group) => parseInt(group, 16)) : []);
  const [left, right] = [parse(head), parse(tail)];
  return [...left, ...Array<number>(8 - left.length - right.length).fill(0), ...right];
}

/** IPv6 is cut to its /64 network: one connection can change address freely inside it (spec 009 FR-005). */
function visitorFrom(address: string): string {
  if (isIPv4(address)) return address;
  if (!isIPv6(address)) return UNKNOWN;
  const groups = ipv6Groups(address);
  if (groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff) {
    return groups.slice(6).flatMap((group) => [group >> 8, group & 255]).join(".");
  }
  return `${groups.slice(0, 4).map((group) => group.toString(16)).join(":")}::/64`;
}

/**
 * Who a request counts against (spec 009 ADR-003). Our Cloudflare rule adds `edgeSecret` to each request, which is
 * what makes Cloudflare's visitor header trustworthy; a request without it came straight to our host.
 * Set the secret only while the rule works: without the rule, everyone behind one Cloudflare server shares an allowance.
 * With no secret configured, off Fly, this reads x-forwarded-for, which a visitor can make up.
 */
export function clientIp(request: Request, edgeSecret: string | undefined): string {
  const { headers } = request;
  const secret = edgeSecret?.trim();
  if (!secret && !onFly()) return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || UNKNOWN;
  const seenByCloudflare = secret && sameSecret(headers.get("x-plainspoke-edge"), secret) ? headers.get("cf-connecting-ip") : null;
  return visitorFrom((seenByCloudflare ?? headers.get(directAddressHeader()) ?? "").trim());
}
