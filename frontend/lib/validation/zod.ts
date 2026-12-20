import { z } from "zod";

// Import z from here, never from "zod" (lint enforces it). Zod's fast path compiles validators with
// Function(...), first probing with Function("") when a schema is built. Our CSP has no 'unsafe-eval', so
// the probe would be reported on every page view; jitless skips it. This must run before any schema is
// built, which importing z from this module guarantees.
z.config({ jitless: true });

export { z };
