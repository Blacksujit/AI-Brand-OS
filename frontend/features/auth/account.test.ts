import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkAccessCode, confirmSignIn, readAccount, readAllowance, readFirstName } from "@/features/auth/account";

type Call = { url: string; body: unknown };

function fakeFetch(routes: Record<string, () => Response | Promise<Response>>): { fetch: typeof fetch; calls: Call[] } {
  const calls: Call[] = [];
  const fn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, body: init?.body === undefined ? undefined : JSON.parse(String(init.body)) });
    const route = routes[url];
    if (!route) throw new TypeError("fetch failed");
    return route();
  }) as typeof fetch;
  return { fetch: fn, calls };
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("readAllowance", () => {
  it("sends the saved code in the body, never the URL", async () => {
    const { fetch, calls } = fakeFetch({ "/api/fix/allowance": () => json({ plan: "free", remaining: 2, limit: 3 }) });
    assert.deepEqual(await readAllowance(fetch, "PRO-1"), { plan: "free", remaining: 2, limit: 3 });
    assert.deepEqual(calls, [{ url: "/api/fix/allowance", body: { accessCode: "PRO-1" } }]);
  });

  it("sends no code when none is saved", async () => {
    const { fetch, calls } = fakeFetch({ "/api/fix/allowance": () => json({ plan: "free", remaining: 3, limit: 3 }) });
    await readAllowance(fetch, "");
    assert.deepEqual(calls[0].body, {});
  });

  it("never guesses a number: errors, refusals and odd shapes read as unknown", async () => {
    const replies = [
      () => json({ error: "unavailable" }, 503),
      () => json({ error: "code" }, 400),
      () => json({ plan: "free", remaining: "2", limit: 3 }),
      () => json({ plan: "pro", remaining: 1, limit: 2, expiresOn: 7 }),
      () => json({ plan: "gold" }),
      () => new Response("not json"),
      () => Promise.reject(new TypeError("fetch failed")),
    ];
    for (const route of replies) {
      const { fetch } = fakeFetch({ "/api/fix/allowance": route });
      assert.equal(await readAllowance(fetch, ""), null);
    }
  });

  it("keeps a valid Pro or expired answer", async () => {
    const pro = { plan: "pro", remaining: 186, limit: 200, expiresOn: "2027-01-17" };
    assert.deepEqual(await readAllowance(fakeFetch({ "/api/fix/allowance": () => json(pro) }).fetch, "A"), pro);
    assert.deepEqual(await readAllowance(fakeFetch({ "/api/fix/allowance": () => json({ plan: "expired" }) }).fetch, "A"), {
      plan: "expired",
    });
  });
});

describe("checkAccessCode", () => {
  const check = (route: () => Response | Promise<Response>) => checkAccessCode(fakeFetch({ "/api/fix/allowance": route }).fetch, "KEY-1");

  it("accepts a code that gives Pro now and says until when; the code goes in the body", async () => {
    const { fetch, calls } = fakeFetch({
      "/api/fix/allowance": () => json({ plan: "pro", remaining: 200, limit: 200, expiresOn: "2027-01-17" }),
    });
    assert.deepEqual(await checkAccessCode(fetch, "KEY-1"), { ok: true, message: "Pro is on until Sun 17 Jan. 200 posts left." });
    assert.deepEqual(calls, [{ url: "/api/fix/allowance", body: { accessCode: "KEY-1" } }]);
  });

  it("shows the server's reason for a refused code", async () => {
    assert.deepEqual(await check(() => json({ error: "code", message: "Not valid." }, 400)), { ok: false, message: "Not valid." });
  });

  it("never accepts an ended, used-up or free answer, or an outage", async () => {
    const replies: [() => Response | Promise<Response>, RegExp][] = [
      [() => json({ plan: "expired" }), /ended/],
      [() => json({ plan: "pro", remaining: 0, limit: 200, expiresOn: null }), /no posts left/],
      [() => json({ plan: "free", remaining: 3, limit: 3 }), /couldn't check/],
      [() => json({ plan: "gold" }), /couldn't check/],
      [() => new Response("<html>", { status: 502 }), /couldn't check/],
      [() => Promise.reject(new TypeError("fetch failed")), /couldn't check/],
    ];
    for (const [route, reason] of replies) {
      const result = await check(route);
      assert.equal(result.ok, false);
      assert.match(result.message, reason);
    }
  });
});

describe("readAccount", () => {
  it("joins who and how much", async () => {
    const { fetch } = fakeFetch({
      "/api/auth/status": () => json({ signedIn: true, email: "asha@example.com", firstName: "Asha" }),
      "/api/fix/allowance": () => json({ plan: "free", remaining: 2, limit: 3 }),
    });
    assert.deepEqual(await readAccount(fetch, ""), {
      signedIn: true,
      email: "asha@example.com",
      firstName: "Asha",
      allowance: { plan: "free", remaining: 2, limit: 3 },
    });
  });

  it("is signed out when the server says so, even if a cookie is lying around", async () => {
    const { fetch } = fakeFetch({
      "/api/auth/status": () => json({ signedIn: false }),
      "/api/fix/allowance": () => json({ error: "signin" }, 401),
    });
    assert.deepEqual(await readAccount(fetch, ""), { signedIn: false });
  });

  it("keeps Sign out reachable when the status check itself fails", async () => {
    const { fetch } = fakeFetch({ "/api/fix/allowance": () => json({ error: "unavailable" }, 503) });
    assert.deepEqual(await readAccount(fetch, ""), { signedIn: true, email: null, firstName: null, allowance: null });
  });

  it("drops a name or email that is not a string", async () => {
    const { fetch } = fakeFetch({
      "/api/auth/status": () => json({ signedIn: true, email: 5, firstName: { a: 1 } }),
      "/api/fix/allowance": () => json({ error: "unavailable" }, 503),
    });
    assert.deepEqual(await readAccount(fetch, ""), { signedIn: true, email: null, firstName: null, allowance: null });
  });
});

// Back from Google (spec 038): this screen promises "You're in", so only the server's own yes counts.
describe("confirmSignIn", () => {
  it("gives the name and the count when the server confirms the session", async () => {
    const { fetch } = fakeFetch({
      "/api/auth/status": () => json({ signedIn: true, firstName: "Asha" }),
      "/api/fix/allowance": () => json({ plan: "free", remaining: 3, limit: 3 }),
    });
    assert.deepEqual(await confirmSignIn(fetch, ""), {
      signedIn: true,
      firstName: "Asha",
      allowance: { plan: "free", remaining: 3, limit: 3 },
    });
  });

  it("still confirms when only the count can't be read", async () => {
    const { fetch } = fakeFetch({
      "/api/auth/status": () => json({ signedIn: true }),
      "/api/fix/allowance": () => json({ error: "unavailable" }, 503),
    });
    assert.deepEqual(await confirmSignIn(fetch, ""), { signedIn: true, firstName: null, allowance: null });
  });

  it("counts signed out, an error, an odd answer and no network as not signed in", async () => {
    const replies: Array<() => Response | Promise<Response>> = [
      () => json({ signedIn: false }),
      () => json({ signedIn: true }, 500),
      () => json({ signedIn: "true" }),
      () => new Response("<html>", { status: 502 }),
      () => Promise.reject(new TypeError("fetch failed")),
    ];
    for (const reply of replies) {
      const { fetch } = fakeFetch({ "/api/auth/status": reply, "/api/fix/allowance": () => json({}, 401) });
      assert.deepEqual(await confirmSignIn(fetch, ""), { signedIn: false });
    }
  });

  it("gives up on a check that never answers", async () => {
    const hanging = ((_url: string, init?: RequestInit) =>
      new Promise((_, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))))) as typeof fetch;
    const keepAlive = setTimeout(() => {}, 2000);
    assert.deepEqual(await confirmSignIn(hanging, "", 20), { signedIn: false });
    clearTimeout(keepAlive);
  });
});

describe("readFirstName", () => {
  const named = (reply: () => Response) => readFirstName(fakeFetch({ "/api/auth/status": reply }).fetch);

  it("names the person the server says is signed in, without asking for the count", async () => {
    const { fetch, calls } = fakeFetch({ "/api/auth/status": () => json({ signedIn: true, firstName: "Maya" }) });
    assert.deepEqual(await readFirstName(fetch), { signedIn: true, firstName: "Maya" });
    assert.deepEqual(calls.map((call) => call.url), ["/api/auth/status"]);
  });

  it("gives no name when signed out, on an error, or on an odd answer", async () => {
    const nobody = { signedIn: false, firstName: null };
    assert.deepEqual(await named(() => json({ signedIn: false, firstName: "Maya" })), nobody);
    assert.deepEqual(await named(() => json({ signedIn: true, firstName: "Maya" }, 500)), nobody);
    assert.deepEqual(await named(() => json("yes")), nobody);
    assert.deepEqual(await readFirstName(fakeFetch({}).fetch), nobody);
    assert.deepEqual(await named(() => json({ signedIn: true, firstName: 7 })), { signedIn: true, firstName: null });
  });
});
