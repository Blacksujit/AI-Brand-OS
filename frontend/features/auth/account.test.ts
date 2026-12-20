import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readAccount, readAllowance } from "@/features/auth/account";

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
