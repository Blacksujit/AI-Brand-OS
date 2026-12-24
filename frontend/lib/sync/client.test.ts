import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildVoiceProfile } from "@/lib/voice/fingerprint";
import { DEFAULT_VOICE_METRICS } from "@/lib/voice/metrics";
import { syncAll, syncKey, type SyncDeps } from "@/lib/sync/client";

class FakeStorage {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}

interface Server { blobs: Map<string, { version: number; body: unknown }>; calls: string[]; signedIn: boolean; conflictOnce: boolean; failing: boolean }

function fakeServer(): Server {
  return { blobs: new Map(), calls: [], signedIn: true, conflictOnce: false, failing: false };
}

function fakeFetch(server: Server): SyncDeps["fetch"] {
  return async (url, init) => {
    const method = init?.method ?? "GET";
    server.calls.push(`${method} ${url}`);
    const json = (status: number, body: unknown) => ({ status, ok: status < 300, json: async () => body });
    if (server.failing) throw new Error("offline");
    if (url === "/api/auth/status") return json(200, { signedIn: server.signedIn });
    const match = /^\/api\/sync\/(\w+)\?person=([\w-]+)$/.exec(url);
    if (!match) {
      const del = /^\/api\/sync\?person=([\w-]+)(?:&kind=(\w+))?$/.exec(url);
      if (del && method === "DELETE") {
        for (const key of [...server.blobs.keys()]) {
          const [kind, person] = key.split("|");
          if (person === del[1] && (!del[2] || kind === del[2])) server.blobs.delete(key);
        }
        return json(200, { deleted: true });
      }
      return json(404, {});
    }
    const id = `${match[1]}|${match[2]}`;
    if (method === "GET") return json(200, { blob: server.blobs.get(id) ?? null });
    const { version, body } = JSON.parse(String(init?.body));
    const current = server.blobs.get(id);
    if (server.conflictOnce) { server.conflictOnce = false; return json(409, { error: "conflict" }); }
    if ((version === null) !== (current === undefined) || (current && current.version !== version)) return json(409, { error: "conflict" });
    const next = (current?.version ?? 0) + 1;
    server.blobs.set(id, { version: next, body });
    return json(200, { version: next });
  };
}

function setup() {
  const storage = new FakeStorage();
  const server = fakeServer();
  const deps: SyncDeps = { fetch: fakeFetch(server), storage, now: () => 1_000 };
  return { storage, server, deps };
}

const fact = (id: string, text: string) => ({ id, text, question: "What happened?", givenAt: "2026-12-01T00:00:00.000Z" });
const vault = (...facts: ReturnType<typeof fact>[]) => JSON.stringify({ version: 1, facts });

describe("syncAll", () => {
  it("signed out: one status request and nothing else", async () => {
    const { server, deps, storage } = setup();
    server.signedIn = false;
    storage.setItem("plainspoke-vault", vault(fact("a", "one")));
    const result = await syncAll(deps);
    assert.deepEqual(server.calls, ["GET /api/auth/status"]);
    assert.equal(result.reload, false);
  });

  it("no server copy: creates it from local data and remembers the version", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-vault", vault(fact("a", "one")));
    await syncAll(deps);
    assert.equal(server.blobs.get("vault|me")?.version, 1);
    assert.ok(storage.getItem("plainspoke-sync-vault-me"));
  });

  it("nothing local and nothing remote: no write", async () => {
    const { server, deps } = setup();
    await syncAll(deps);
    assert.equal(server.calls.some((c) => c.startsWith("PUT")), false);
  });

  it("first login with data on both sides: merges, pushes, asks for one reload", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-vault", vault(fact("a", "one")));
    server.blobs.set("vault|me", { version: 3, body: JSON.parse(vault(fact("b", "two"))) });
    const result = await syncAll(deps);
    const local = JSON.parse(storage.getItem("plainspoke-vault")!);
    assert.deepEqual(local.facts.map((f: { id: string }) => f.id), ["a", "b"]);
    assert.equal(server.blobs.get("vault|me")?.version, 4);
    assert.equal(result.reload, true);
  });

  it("server newer, local unchanged since last sync: replaces local (a delete on the other device propagates)", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-vault", vault(fact("a", "one"), fact("b", "two")));
    await syncAll(deps);
    server.blobs.set("vault|me", { version: 2, body: JSON.parse(vault(fact("a", "one"))) });
    const result = await syncAll(deps);
    assert.deepEqual(JSON.parse(storage.getItem("plainspoke-vault")!).facts.map((f: { id: string }) => f.id), ["a"]);
    assert.equal(result.reload, true);
  });

  it("no loop: a second run right after finds nothing to change", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-vault", vault(fact("a", "one")));
    server.blobs.set("vault|me", { version: 3, body: JSON.parse(vault(fact("b", "two"))) });
    await syncAll(deps);
    const again = await syncAll(deps);
    assert.equal(again.reload, false);
  });

  it("local changed since last sync and server unchanged: pushes with the remembered version", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-vault", vault(fact("a", "one")));
    await syncAll(deps);
    storage.setItem("plainspoke-vault", vault(fact("a", "one"), fact("b", "two")));
    await syncAll(deps);
    assert.equal(server.blobs.get("vault|me")?.version, 2);
    assert.equal((server.blobs.get("vault|me")?.body as { facts: unknown[] }).facts.length, 2);
  });

  it("409 on push: pulls, merges and retries once", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-vault", vault(fact("a", "one")));
    await syncAll(deps);
    storage.setItem("plainspoke-vault", vault(fact("a", "one"), fact("b", "two")));
    server.blobs.set("vault|me", { version: 2, body: JSON.parse(vault(fact("a", "one"), fact("c", "three"))) });
    const result = await syncAll(deps);
    const ids = JSON.parse(storage.getItem("plainspoke-vault")!).facts.map((f: { id: string }) => f.id).sort();
    assert.deepEqual(ids, ["a", "b", "c"]);
    assert.equal(server.blobs.get("vault|me")?.version, 3);
    assert.equal(result.reload, true);
  });

  it("a failed request keeps local data and says it failed", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-vault", vault(fact("a", "one")));
    server.failing = true;
    const result = await syncAll(deps);
    assert.equal(result.ok, false);
    assert.equal(JSON.parse(storage.getItem("plainspoke-vault")!).facts.length, 1);
  });

  it("an unreadable server copy never replaces local data", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-vault", vault(fact("a", "one")));
    server.blobs.set("vault|me", { version: 2, body: { junk: true } });
    await syncAll(deps);
    assert.equal(JSON.parse(storage.getItem("plainspoke-vault")!).facts.length, 1);
  });

  it("people sync first, so a client from another device appears, and her vault comes in once she is active", async () => {
    const { server, deps, storage } = setup();
    server.blobs.set("people|me", { version: 1, body: { version: 1, activeId: "me", people: [{ id: "me", name: "Me", addedAt: "" }, { id: "p-asha", name: "Asha", addedAt: "2026-12-01T00:00:00.000Z" }] } });
    server.blobs.set("vault|p-asha", { version: 1, body: JSON.parse(vault(fact("x", "asha fact"))) });
    await syncAll(deps);
    const people = JSON.parse(storage.getItem("plainspoke-people")!);
    assert.deepEqual(people.people.map((p: { id: string }) => p.id), ["me", "p-asha"]);
    assert.equal(storage.getItem("plainspoke-vault:p-asha"), null);
    // Switching to her reloads the page, which runs syncAll again.
    storage.setItem("plainspoke-people", JSON.stringify({ ...people, activeId: "p-asha" }));
    await syncAll(deps);
    assert.equal(JSON.parse(storage.getItem("plainspoke-vault:p-asha")!).facts[0].id, "x");
  });

  it("a page load syncs the people list and the active person only, whatever the number of people", async () => {
    const { server, deps, storage } = setup();
    const person = (id: string) => ({ id, name: id, addedAt: "2026-12-01T00:00:00.000Z" });
    storage.setItem("plainspoke-people", JSON.stringify({ version: 1, activeId: "p-a", people: [{ id: "me", name: "Me", addedAt: "" }, person("p-a"), person("p-b")] }));
    await syncAll(deps);
    const gets = server.calls.filter((c) => c.startsWith("GET"));
    assert.deepEqual(gets, [
      "GET /api/auth/status",
      "GET /api/sync/people?person=me",
      "GET /api/sync/vault?person=p-a",
      "GET /api/sync/voice?person=p-a",
    ]);
  });

  it("an active person who was removed elsewhere falls back to the author", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-people", JSON.stringify({ version: 1, activeId: "p-gone", people: [{ id: "me", name: "Me", addedAt: "" }] }));
    await syncAll(deps);
    assert.deepEqual(server.calls.filter((c) => c.startsWith("GET /api/sync/v")), ["GET /api/sync/vault?person=me", "GET /api/sync/voice?person=me"]);
  });

  it("local people removal replaces the server list when nothing else changed since last sync", async () => {
    const { server, deps, storage } = setup();
    const two = { version: 1, activeId: "me", people: [{ id: "me", name: "Me", addedAt: "" }, { id: "p-asha", name: "Asha", addedAt: "2026-12-01T00:00:00.000Z" }] };
    storage.setItem("plainspoke-people", JSON.stringify(two));
    await syncAll(deps);
    storage.setItem("plainspoke-people", JSON.stringify({ ...two, people: [two.people[0]] }));
    await syncAll(deps);
    assert.equal((server.blobs.get("people|me")?.body as { people: unknown[] }).people.length, 1);
  });

  it("changing only the active person does not count as a change", async () => {
    const { server, deps, storage } = setup();
    const list = { version: 1, activeId: "me", people: [{ id: "me", name: "Me", addedAt: "" }, { id: "p-asha", name: "Asha", addedAt: "2026-12-01T00:00:00.000Z" }] };
    storage.setItem("plainspoke-people", JSON.stringify(list));
    await syncAll(deps);
    storage.setItem("plainspoke-people", JSON.stringify({ ...list, activeId: "p-asha" }));
    server.calls.length = 0;
    await syncAll(deps);
    assert.equal(server.calls.some((c) => c.startsWith("PUT")), false);
  });

  it("a cleared voice profile deletes its server copy", async () => {
    const { server, deps, storage } = setup();
    const posts = ["We cut onboarding from nine steps to three for a Pune client.", "Our Monday call dropped to ten minutes after we moved updates to a doc."];
    const voice = buildVoiceProfile(posts, "2026-12-02T00:00:00.000Z", DEFAULT_VOICE_METRICS);
    storage.setItem("plainspoke-voice", JSON.stringify(voice));
    await syncAll(deps);
    assert.ok(server.blobs.has("voice|me"));
    storage.removeItem("plainspoke-voice");
    await syncAll(deps);
    assert.equal(server.blobs.has("voice|me"), false);
  });
});

describe("syncKey", () => {
  it("syncs only the target for a saved storage key", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-vault", vault(fact("a", "one")));
    await syncKey(deps, "plainspoke-vault");
    assert.deepEqual(server.calls.filter((c) => c.includes("/api/sync/")).map((c) => c.split("?")[0]), ["GET /api/sync/vault", "PUT /api/sync/vault"]);
  });
  it("ignores keys it does not own", async () => {
    const { server, deps } = setup();
    await syncKey(deps, "something-else");
    assert.deepEqual(server.calls, []);
  });
});

describe("saving while a sync request is on its way", () => {
  it("keeps a fact saved between the request and the answer", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-vault", vault(fact("a", "one")));
    server.blobs.set("vault|me", { version: 3, body: JSON.parse(vault(fact("b", "two"))) });
    const answer = deps.fetch;
    let saved = false;
    deps.fetch = async (url, init) => {
      const response = await answer(url, init);
      if (!saved && url.startsWith("/api/sync/vault")) {
        saved = true;
        storage.setItem("plainspoke-vault", vault(fact("a", "one"), fact("c", "three")));
      }
      return response;
    };
    await syncKey(deps, "plainspoke-vault");
    const ids = JSON.parse(storage.getItem("plainspoke-vault")!).facts.map((f: { id: string }) => f.id).sort();
    assert.deepEqual(ids, ["a", "b", "c"]);
  });
});

describe("telling the page that sync rewrote its data", () => {
  for (const [name, putStatus] of [["before the upload is answered", 200], ["when the upload fails", 500]] as const) {
    it(name, async () => {
      const { server, deps, storage } = setup();
      storage.setItem("plainspoke-vault", vault(fact("a", "one")));
      server.blobs.set("vault|me", { version: 3, body: JSON.parse(vault(fact("b", "two"))) });
      const written: string[] = [];
      deps.onWritten = (key) => written.push(key);
      const answer = deps.fetch;
      let toldBeforeUpload = false;
      deps.fetch = async (url, init) => {
        if (init?.method !== "PUT") return answer(url, init);
        toldBeforeUpload = written.includes("plainspoke-vault");
        return putStatus === 200 ? answer(url, init) : { status: putStatus, ok: false, json: async () => ({}) };
      };
      await syncKey(deps, "plainspoke-vault");
      assert.equal(toldBeforeUpload, true);
      assert.deepEqual(written, ["plainspoke-vault"]);
    });
  }

  it("a conflict after a merge still reports the rewrite", async () => {
    const { server, deps, storage } = setup();
    storage.setItem("plainspoke-vault", vault(fact("a", "one")));
    server.blobs.set("vault|me", { version: 3, body: JSON.parse(vault(fact("b", "two"))) });
    server.conflictOnce = true;
    assert.equal((await syncKey(deps, "plainspoke-vault")).reload, true);
  });
});

it("a slow answer older than what this device already synced does not bring a removed fact back", async () => {
  const { server, deps, storage } = setup();
  storage.setItem("plainspoke-vault", vault(fact("a", "one"), fact("b", "two")));
  await syncKey(deps, "plainspoke-vault");
  const answer = deps.fetch;
  let first = true;
  const slow: SyncDeps = {
    ...deps,
    fetch: async (url, init) => {
      const response = await answer(url, init);
      if (first) {
        first = false;
        storage.setItem("plainspoke-vault", vault(fact("a", "one")));
        await syncKey(deps, "plainspoke-vault");
      }
      return response;
    },
  };
  await syncKey(slow, "plainspoke-vault");
  assert.equal(storage.getItem("plainspoke-vault"), vault(fact("a", "one")));
  assert.deepEqual(server.blobs.get("vault|me")?.body, JSON.parse(vault(fact("a", "one"))));
});
