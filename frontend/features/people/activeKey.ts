import { activePerson, DEFAULT_PERSON_ID, parsePeople, PEOPLE_STORAGE_KEY, personKey, readActivePersonId } from "@/lib/people/people";

/** The active person's id in this browser; the author where storage is blocked. Browser only. */
export function activePersonId(): string {
  try {
    return readActivePersonId(window.localStorage);
  } catch {
    return DEFAULT_PERSON_ID;
  }
}

/**
 * The key the active person's copy of `base` lives under. Hooks call this once on mount: switching person reloads the
 * page (usePeople), so a key never changes under a mounted hook and one person's data never lands in another's.
 */
export function activePersonKey(base: string): string {
  return personKey(base, activePersonId());
}

/** The active client's name; undefined for the author or where storage is blocked. */
export function activePersonName(): string | undefined {
  try {
    const raw = window.localStorage.getItem(PEOPLE_STORAGE_KEY);
    const people = raw === null ? null : parsePeople(JSON.parse(raw));
    const person = people ? activePerson(people) : null;
    return person && person.id !== DEFAULT_PERSON_ID ? person.name : undefined;
  } catch {
    return undefined;
  }
}
