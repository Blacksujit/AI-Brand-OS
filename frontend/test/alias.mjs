// Lets `node --test` resolve the "@/..." import alias from tsconfig.json ("@/*": ["./*"]).
// Also finds "next/server", which Next.js resolves without its extension, so route handlers can be tested.
// Registered with `node --import ./test/alias.mjs`; Next.js resolves the alias itself in the app.
import { register } from "node:module";

register(
  "data:text/javascript," +
    encodeURIComponent(`
      const root = ${JSON.stringify(new URL("../", import.meta.url).href)};
      export async function resolve(specifier, context, next) {
        if (specifier === "next/server") return next("next/server.js", context);
        if (!specifier.startsWith("@/")) return next(specifier, context);
        const base = root + specifier.slice(2);
        for (const candidate of [base, base + ".ts", base + ".tsx", base + "/index.ts"]) {
          try {
            return await next(candidate, context);
          } catch {}
        }
        return next(specifier, context);
      }
    `),
);
