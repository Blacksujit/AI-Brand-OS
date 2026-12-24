// CommonJS because next.config.js loads it and cannot import TypeScript (Next 14).

/**
 * Report-only for now (spec 035 S4): browsers report what this policy would block to /api/csp-report,
 * and nothing is blocked until a day of real traffic shows a clean log.
 * script-src needs 'unsafe-inline' because Next 14 streams page data in inline scripts; a nonce would need
 * middleware and fully dynamic rendering. The browser only ever talks to this origin (fonts are self-hosted,
 * sign-in redirects through our own routes), so everything else is 'self'. The one exception is Cloudflare
 * Web Analytics: Cloudflare's proxy injects its beacon on production pages, which loads a script and posts
 * visit counts to Cloudflare.
 */
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "report-uri /api/csp-report",
].join("; ");

/**
 * Headers every page and route gets.
 * frame-ancestors is ignored in a report-only policy, so X-Frame-Options is what actually stops framing.
 * Permissions-Policy leaves clipboard-write and web-share alone: Copy text and Share use them.
 * @returns {{ key: string, value: string }[]}
 */
function securityHeaders() {
  return [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    { key: "Content-Security-Policy-Report-Only", value: CSP_REPORT_ONLY },
  ];
}

module.exports = { securityHeaders };
