import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { adoptPeople, mergePeople, mergeVault, mergeVoice } from "@/lib/sync/merge";
import type { Fact } from "@/lib/vault/vault";
import type { People } from "@/lib/people/people";
import type { VoiceProfile } from "@/lib/voice/fingerprint";

const fact = (id: string, text: string, question = "What happened?"): Fact => ({ id, text, question, givenAt: "2026-12-01T00:00:00.000Z" });

describe("mergeVault", () => {
  it("keeps both sides and drops a duplicate by question and text", () => {
    const local = { version: 1 as const, facts: [fact("a", "Cut churn 4%"), fact("b", "Won Acme")] };
    const remote = { version: 1 as const, facts: [fact("z", "  cut churn   4% "), fact("c", "Hired two")] };
    const merged = mergeVault(local, remote);
    assert.deepEqual(merged.facts.map((f) => f.id), ["a", "b", "c"]);
  });
  const vault = (...facts: Fact[]) => ({ version: 1 as const, facts });
  const editedOn = (f: Fact, day: string): Fact => ({ ...f, editedAt: `2026-12-${day}T00:00:00.000Z` });
  it("a fact edited on one device stays one fact, with the later text, whichever side it is on", () => {
    const old = fact("a", "Cut churn 4%");
    const edited = editedOn(fact("a", "Cut churn 5%"), "20");
    const later = editedOn(fact("a", "Cut churn 6%"), "21");
    const added = fact("b", "Won Acme");
    assert.deepEqual(mergeVault(vault(edited), vault(old, added)).facts, [edited, added]);
    assert.deepEqual(mergeVault(vault(old, added), vault(edited)).facts, [edited, added]);
    assert.deepEqual(mergeVault(vault(edited), vault(later)).facts, [later]);
    assert.deepEqual(mergeVault(vault(later), vault(edited)).facts, [later]);
  });
  it("two texts of one fact with no edit times both stay, each with its own id", () => {
    const merged = mergeVault(vault(fact("a", "New")), vault(fact("a", "Old"), fact("a-2", "Other")));
    assert.deepEqual(merged.facts.map((f) => [f.id, f.text]), [["a", "New"], ["a-3", "Old"], ["a-2", "Other"]]);
  });
  it("a remote fact that says what an edited fact used to say is kept", () => {
    const merged = mergeVault(vault(fact("a", "Won Acme")), vault(editedOn(fact("a", "Won Acme twice"), "20"), fact("b", "Won Acme")));
    assert.deepEqual(merged.facts.map((f) => f.id), ["a", "b"]);
  });
  it("with nothing local returns the remote vault", () => {
    const remote = { version: 1 as const, facts: [fact("c", "Hired two")] };
    assert.deepEqual(mergeVault(null, remote), remote);
  });
});

describe("mergeVoice", () => {
  const voice = (createdAt: string): VoiceProfile => ({ version: 1, createdAt, exemplars: [createdAt], stats: {} as VoiceProfile["stats"] });
  it("keeps the profile with the later createdAt", () => {
    assert.equal(mergeVoice(voice("2026-12-02T00:00:00.000Z"), voice("2026-12-03T00:00:00.000Z")).createdAt, "2026-12-03T00:00:00.000Z");
    assert.equal(mergeVoice(voice("2026-12-04T00:00:00.000Z"), voice("2026-12-03T00:00:00.000Z")).createdAt, "2026-12-04T00:00:00.000Z");
  });
  it("with nothing local returns the remote profile", () => {
    assert.equal(mergeVoice(null, voice("2026-12-03T00:00:00.000Z")).createdAt, "2026-12-03T00:00:00.000Z");
  });
});

describe("mergePeople", () => {
  const people = (ids: string[], activeId = "me"): People => ({
    version: 1,
    activeId,
    people: ids.map((id) => ({ id, name: id === "me" ? "Me" : id, addedAt: "2026-12-01T00:00:00.000Z" })),
  });
  it("unions by id, local first, and keeps this device's active person", () => {
    const merged = mergePeople(people(["me", "p-a"], "p-a"), people(["me", "p-b"]));
    assert.deepEqual(merged.people.map((p) => p.id), ["me", "p-a", "p-b"]);
    assert.equal(merged.activeId, "p-a");
  });
  it("stops at the 25-people limit", () => {
    const many = Array.from({ length: 24 }, (_, i) => `p-${i}`);
    const merged = mergePeople(people(["me", ...many]), people(["me", "p-x", "p-y"]));
    assert.equal(merged.people.length, 25);
  });
  it("adopting a remote list keeps the local active person only if it still exists there", () => {
    assert.equal(adoptPeople(people(["me", "p-a"], "p-a"), people(["me", "p-a", "p-b"])).activeId, "p-a");
    assert.equal(adoptPeople(people(["me", "p-a"], "p-a"), people(["me", "p-b"])).activeId, "me");
  });
});

