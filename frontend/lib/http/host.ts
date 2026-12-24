/** Fly sets FLY_APP_NAME on every Machine (spec 050). Anywhere else we are on Netlify, local or in tests. */
export function onFly(): boolean {
  return Boolean(process.env.FLY_APP_NAME);
}

/**
 * The header our host writes itself with the address that connected to it.
 * Only the current host's header counts: a visitor can send the other host's header with any value.
 */
export function directAddressHeader(): string {
  return onFly() ? "fly-client-ip" : "x-nf-client-connection-ip";
}

/**
 * The address in the visitor's browser, such as https://plainspoke.sujit.top.
 * Next's own server fills nextUrl with the address it listens on (0.0.0.0:3000), so on Fly the Host header is used.
 */
export function publicOrigin(request: { headers: Headers; nextUrl: { origin: string } }): string {
  const host = onFly() ? request.headers.get("host") : null;
  return host && URL.canParse(`https://${host}`) ? new URL(`https://${host}`).origin : request.nextUrl.origin;
}
