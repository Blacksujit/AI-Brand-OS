// The card depends only on the signed ?c= token, so the CDN must key its cache on it.
// Without Netlify-Vary, Netlify's cache ignored the query string and served the first
// card it rendered for every share link (anyone's score, forged tokens, no token).
export const OG_CACHE_HEADERS: Readonly<Record<string, string>> = {
  "cache-control": "public, max-age=86400, immutable",
  "netlify-vary": "query=c",
};
