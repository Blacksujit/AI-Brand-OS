import { test } from "node:test";
import assert from "node:assert/strict";
import {
  activePerson,
  addPerson,
  DEFAULT_PERSON_ID,
  defaultPeople,
  parsePeople,
  PEOPLE_LIMITS,
  PEOPLE_STORAGE_KEY,
  personKey,
  readActivePersonId,
  removePerson,
  switchPerson,
  type People,
} from "@/lib/people/people";

const NOW = "2026-12-18T10:00:00.000Z";

function withClient(name = "Asha Rao", id = "p-1"): People {
  const result = addPerson(defaultPeople("Me"), name, id, NOW);
  if ("problem" in result) throw new Error(result.problem);
  return result.people;
}

test("the author keeps the keys used before people existed; others get their own", () => {
  assert.equal(personKey("plainspoke-vault", DEFAULT_PERSON_ID), "plainspoke-vault");
  assert.equal(personKey("plainspoke-vault", "p-1"), "plainspoke-vault:p-1");
  assert.notEqual(personKey("plainspoke-vault", "p-1"), personKey("plainspoke-vault", "p-2"));
});

test("adding a person makes them active and keeps the author first", () => {
  const people = withClient();
  assert.equal(people.activeId, "p-1");
  assert.deepEqual(people.people.map((person) => person.id), [DEFAULT_PERSON_ID, "p-1"]);
  assert.equal(activePerson(people).name, "Asha Rao");
});

test("names are tidied and refused when empty, too long, taken or the list is full", () => {
  const start = defaultPeople("Me");
  const tidy = addPerson(start, "  Asha \n  Rao ", "p-1", NOW);
  assert.ok(!("problem" in tidy) && tidy.person.name === "Asha Rao");
  assert.deepEqual(addPerson(start, "   ", "p-1", NOW), { problem: "empty" });
  assert.deepEqual(addPerson(start, "x".repeat(PEOPLE_LIMITS.nameMax + 1), "p-1", NOW), { problem: "tooLong" });
  assert.deepEqual(addPerson(withClient(), "asha rao", "p-2", NOW), { problem: "taken" });
  assert.deepEqual(addPerson(start, "me", "p-2", NOW), { problem: "taken" });

  let full = start;
  for (let n = 1; n < PEOPLE_LIMITS.people; n += 1) {
    const next = addPerson(full, `Client ${n}`, `p-${n}`, NOW);
    assert.ok(!("problem" in next));
    full = next.people;
  }
  assert.deepEqual(addPerson(full, "One more", "p-x", NOW), { problem: "full" });
});

test("an id that could bend a storage key is refused", () => {
  assert.throws(() => addPerson(defaultPeople("Me"), "Asha", "../vault", NOW));
  assert.throws(() => addPerson(defaultPeople("Me"), "Asha", DEFAULT_PERSON_ID, NOW));
});

test("removing the active person falls back to the author; the author can't be removed", () => {
  const people = withClient();
  const removed = removePerson(people, "p-1");
  assert.equal(removed.activeId, DEFAULT_PERSON_ID);
  assert.equal(removed.people.length, 1);
  assert.equal(removePerson(people, DEFAULT_PERSON_ID), people);
});

test("switching to an unknown id changes nothing", () => {
  const people = withClient();
  assert.equal(switchPerson(people, DEFAULT_PERSON_ID).activeId, DEFAULT_PERSON_ID);
  assert.equal(switchPerson(people, "nobody"), people);
});

test("stored data round-trips; damaged or tampered data loads as null", () => {
  const people = withClient();
  assert.deepEqual(parsePeople(JSON.parse(JSON.stringify(people))), people);
  assert.equal(parsePeople(null), null);
  assert.equal(parsePeople({ ...people, version: 2 }), null);
  assert.equal(parsePeople({ ...people, people: [people.people[1]] }), null, "author missing");
  assert.equal(parsePeople({ ...people, people: [people.people[0], { id: "a:b", name: "x", addedAt: NOW }] }), null);
  assert.equal(parsePeople({ ...people, people: [people.people[0], people.people[0]] }), null, "duplicate id");
  assert.equal(parsePeople({ ...people, activeId: "gone" })?.activeId, DEFAULT_PERSON_ID);
});

test("the active id read from storage falls back to the author on anything odd", () => {
  const store = (value: string | null) => ({ getItem: (key: string) => (key === PEOPLE_STORAGE_KEY ? value : null) });
  assert.equal(readActivePersonId(store(null)), DEFAULT_PERSON_ID);
  assert.equal(readActivePersonId(store("{not json")), DEFAULT_PERSON_ID);
  assert.equal(readActivePersonId(store(JSON.stringify(withClient()))), "p-1");
  assert.equal(
    readActivePersonId({
      getItem: () => {
        throw new Error("blocked");
      },
    }),
    DEFAULT_PERSON_ID,
  );
});
