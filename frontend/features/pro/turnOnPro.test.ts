import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { faqs, GUMROAD_COPY } from "@/features/offer/content";
import { turnOnPro } from "@/features/pro/turnOnPro";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function answer(route: () => Response | Promise<Response>) {
  const calls: { url: string; body: unknown }[] = [];
  const fetchFn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), body: JSON.parse(String(init?.body)) });
    return route();
  }) as typeof fetch;
  return { fetchFn, calls };
}

describe("turnOnPro", () => {
  it("turns Pro on and says until when; the key goes in the body, not the URL", async () => {
    const { fetchFn, calls } = answer(() => json({ plan: "pro", remaining: 200, limit: 200, expiresOn: "2027-01-17" }));
    assert.deepEqual(await turnOnPro(fetchFn, "KEY-1"), { on: true, line: "Until Sun 17 Jan. 200 posts left." });
    assert.deepEqual(calls, [{ url: "/api/fix/allowance", body: { accessCode: "KEY-1" } }]);
  });

  it("leaves the date out when the code has none", async () => {
    const { fetchFn } = answer(() => json({ plan: "pro", remaining: 1, limit: 200, expiresOn: null }));
    assert.deepEqual(await turnOnPro(fetchFn, "KEY-1"), { on: true, line: "1 post left." });
  });

  it("gives each refusal its own reason, and offers paying again only when the key is spent", async () => {
    const replies: [() => Response | Promise<Response>, RegExp, boolean][] = [
      [() => json({ error: "code", reason: "unknown", message: "x" }, 400), /isn't valid/, false],
      [() => json({ error: "validation", message: "x" }, 400), /isn't valid/, false],
      [() => json({ plan: "expired" }), /has ended/, true],
      [() => json({ plan: "pro", remaining: 0, limit: 200, expiresOn: null }), /is used/, true],
      [() => json({ error: "unavailable", message: "x" }, 503), /couldn't check/, false],
      [() => json({ plan: "free", remaining: 3, limit: 3 }), /couldn't check/, false],
      [() => new Response("<html>", { status: 502 }), /couldn't check/, false],
      [() => Promise.reject(new TypeError("fetch failed")), /couldn't check/, false],
    ];
    for (const [route, reason, payAgain] of replies) {
      const result = await turnOnPro(answer(route).fetchFn, "KEY-1");
      assert.ok(!result.on);
      assert.match(result.message, reason);
      assert.equal(result.payAgain, payAgain);
    }
  });
});

// Mistake ledger entry 6: copy named a control that was not on the page it sent buyers to.
describe("what we tell buyers to do after paying", () => {
  it("names the Turn on Pro page, not a small link elsewhere", () => {
    const afterPaying = faqs.find((faq) => faq.q === "How do I get Pro after paying?");
    assert.match(afterPaying?.a ?? "", /Turn on Pro/);
    assert.equal(afterPaying?.link?.href, "/pro/start");
    assert.match(GUMROAD_COPY.body, /Turn on Pro/);
    assert.doesNotMatch(JSON.stringify([afterPaying, GUMROAD_COPY]), /Have an access code|Get your Pro code/);
  });
});
