import { PEOPLE_LIMITS, DEFAULT_PERSON_ID, type People } from "@/lib/people/people";
import { factKey, type Vault } from "@/lib/vault/vault";
import type { VoiceProfile } from "@/lib/voice/fingerprint";

/**
 * How two copies of the same thing become one (spec 034 section 9). Pure. `local` is null when this browser has nothing yet.
 * Merging never drops a side's data; a true two-device conflict can bring back something deleted on the other device (accepted, no tombstones).
 */

/** Both sides' facts; the same question and answer (ignoring case and spacing) counts once. Local first. */
export function mergeVault(local: Vault | null, remote: Vault): Vault {
  if (!local) return remote;
  const seen = new Set(local.facts.map(factKey));
  const facts = [...local.facts];
  for (const fact of remote.facts) {
    const key = factKey(fact);
    if (seen.has(key)) continue;
    seen.add(key);
    facts.push(fact);
  }
  return { version: 1, facts };
}

/** The profile built last wins; a tie keeps this browser's. */
export function mergeVoice(local: VoiceProfile | null, remote: VoiceProfile): VoiceProfile {
  if (!local) return remote;
  return Date.parse(remote.createdAt) > Date.parse(local.createdAt) ? remote : local;
}

/** Everyone from both lists by id, local order first, up to the people limit. The active person stays this device's choice. */
export function mergePeople(local: People | null, remote: People): People {
  if (!local) return adoptPeople(null, remote);
  const known = new Set(local.people.map((person) => person.id));
  const people = [...local.people];
  for (const person of remote.people) {
    if (known.has(person.id) || people.length >= PEOPLE_LIMITS.people) continue;
    known.add(person.id);
    people.push(person);
  }
  return { version: 1, activeId: local.activeId, people };
}

/** Takes the server's list as it is, but keeps this device's active person when that person still exists there. */
export function adoptPeople(local: People | null, remote: People): People {
  const stillThere = local !== null && remote.people.some((person) => person.id === local.activeId);
  return { ...remote, activeId: stillThere ? local.activeId : DEFAULT_PERSON_ID };
}
