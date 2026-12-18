/**
 * People one browser writes for (spec 033): the author, plus clients for a consultant running sessions or a
 * ghostwriter. Each person's facts, voice and drafts sit under their own storage keys, so one person's facts can never
 * reach another person's post. Pure: storage, clock and ids are passed in.
 */

/** The author. Their data keeps the keys it had before people existed, so nothing moves for current users. */
export const DEFAULT_PERSON_ID = "me";
export const PEOPLE_STORAGE_KEY = "plainspoke-people";

export const PEOPLE_LIMITS = {
  nameMax: 40,
  /** The author included. Ample for one consultant's clients; stops a runaway list. */
  people: 25,
} as const;

export interface Person {
  id: string;
  name: string;
  /** ISO time it was added. */
  addedAt: string;
}

export interface People {
  version: 1;
  activeId: string;
  /** The author first, then in the order added. */
  people: Person[];
}

export type AddPersonProblem = "empty" | "tooLong" | "taken" | "full";

/** Ids become part of storage keys: only these characters, so a key can't be bent into another person's. */
const ID_PATTERN = /^[a-z0-9-]{1,64}$/;

export function defaultPeople(authorName: string): People {
  return { version: 1, activeId: DEFAULT_PERSON_ID, people: [{ id: DEFAULT_PERSON_ID, name: authorName, addedAt: "" }] };
}

function cleanName(name: string): string {
  return name.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
}

/** The key one person's copy of `base` lives under. The author keeps `base` itself. */
export function personKey(base: string, personId: string): string {
  return personId === DEFAULT_PERSON_ID ? base : `${base}:${personId}`;
}

export function activePerson(people: People): Person {
  return people.people.find((person) => person.id === people.activeId) ?? people.people[0]!;
}

export function addPerson(
  people: People,
  rawName: string,
  id: string,
  now: string,
): { people: People; person: Person } | { problem: AddPersonProblem } {
  const name = cleanName(rawName);
  if (name === "") return { problem: "empty" };
  if (name.length > PEOPLE_LIMITS.nameMax) return { problem: "tooLong" };
  if (people.people.some((person) => person.name.toLowerCase() === name.toLowerCase())) return { problem: "taken" };
  if (people.people.length >= PEOPLE_LIMITS.people) return { problem: "full" };
  if (!ID_PATTERN.test(id) || id === DEFAULT_PERSON_ID) throw new Error("addPerson: unusable id");
  const person: Person = { id, name, addedAt: now };
  return { people: { ...people, activeId: id, people: [...people.people, person] }, person };
}

/** The author can't be removed. Removing the active person makes the author active. */
export function removePerson(people: People, id: string): People {
  if (id === DEFAULT_PERSON_ID) return people;
  const rest = people.people.filter((person) => person.id !== id);
  return { ...people, people: rest, activeId: people.activeId === id ? DEFAULT_PERSON_ID : people.activeId };
}

/** An unknown id leaves the list as it is. */
export function switchPerson(people: People, id: string): People {
  return people.people.some((person) => person.id === id) ? { ...people, activeId: id } : people;
}

/** Stored data is untrusted: anything off loads as null and the caller starts from defaultPeople. */
export function parsePeople(raw: unknown): People | null {
  if (typeof raw !== "object" || raw === null) return null;
  const value = raw as Record<string, unknown>;
  if (value.version !== 1 || !Array.isArray(value.people) || typeof value.activeId !== "string") return null;
  const people: Person[] = [];
  for (const item of value.people.slice(0, PEOPLE_LIMITS.people)) {
    if (typeof item !== "object" || item === null) return null;
    const { id, name, addedAt } = item as Record<string, unknown>;
    if (typeof id !== "string" || !ID_PATTERN.test(id) || typeof name !== "string" || typeof addedAt !== "string") return null;
    const clean = cleanName(name).slice(0, PEOPLE_LIMITS.nameMax);
    if (clean === "" || people.some((person) => person.id === id)) return null;
    people.push({ id, name: clean, addedAt });
  }
  if (people[0]?.id !== DEFAULT_PERSON_ID) return null;
  const activeId = people.some((person) => person.id === value.activeId) ? value.activeId : DEFAULT_PERSON_ID;
  return { version: 1, activeId, people };
}

/** The active person's id straight from storage, for hooks that pick their keys once on mount. */
export function readActivePersonId(storage: { getItem(key: string): string | null }): string {
  try {
    const raw = storage.getItem(PEOPLE_STORAGE_KEY);
    return raw === null ? DEFAULT_PERSON_ID : (parsePeople(JSON.parse(raw))?.activeId ?? DEFAULT_PERSON_ID);
  } catch {
    return DEFAULT_PERSON_ID;
  }
}
