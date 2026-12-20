import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mayReload, RELOAD_MIN_GAP_MS } from "@/lib/sync/reloadGuard";

const T = 1_766_000_000_000;

class FakeStorage {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}

describe("mayReload", () => {
  it("allows one reload per person per minute", () => {
    const storage = new FakeStorage();
    assert.equal(mayReload(storage, "me", T), true);
    assert.equal(mayReload(storage, "me", T + RELOAD_MIN_GAP_MS - 1), false);
    assert.equal(mayReload(storage, "me", T + RELOAD_MIN_GAP_MS), true);
  });

  it("switching to another person right after a reload may still reload once", () => {
    const storage = new FakeStorage();
    assert.equal(mayReload(storage, "me", T), true);
    assert.equal(mayReload(storage, "p-asha", T + 1_000), true);
    assert.equal(mayReload(storage, "p-asha", T + 2_000), false);
  });

  it("storage that throws means no reload", () => {
    const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => {}, removeItem: () => {} };
    assert.equal(mayReload(broken, "me", T), false);
  });
});
