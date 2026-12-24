"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LocalJsonStore, type JsonStore } from "@/lib/storage/local";
import { notifySaved } from "@/features/sync/notifySaved";
import { onSynced } from "@/features/sync/onSynced";
import { browserSyncDeps } from "@/features/sync/deps";
import { removePersonRemote } from "@/lib/sync/client";
import { HOME_DRAFT_STORAGE_KEY } from "@/lib/flow/keptDraft";
import { FLOW_STORAGE_KEY } from "@/lib/flow/persist";
import { BRIEF_DRAFT_STORAGE_KEY } from "@/lib/brief/draft";
import {
  activePerson,
  addPerson,
  defaultPeople,
  parsePeople,
  PEOPLE_STORAGE_KEY,
  personKey,
  removePerson,
  switchPerson,
  type AddPersonProblem,
  type People,
  type Person,
} from "@/lib/people/people";
import { PICKED_FACTS_STORAGE_KEY } from "@/features/home/usePickedFacts";
import { UNSAVED_FACTS_STORAGE_KEY } from "@/lib/vault/unsaved";
import { VAULT_STORAGE_KEY } from "@/features/vault/useFactVault";
import { VOICE_STORAGE_KEY } from "@/features/voice/useVoiceProfile";
import { RECENT_POSTS_STORAGE_KEY } from "@/features/posts/useRecentPosts";
import { PEOPLE_COPY } from "@/features/people/copy";

/** Every store that holds one person's data. A new per-person store must be listed here so Remove deletes it. */
export const PERSON_LOCAL_KEYS =[VAULT_STORAGE_KEY, VOICE_STORAGE_KEY, RECENT_POSTS_STORAGE_KEY] as const;
export const PERSON_TAB_KEYS = [
  FLOW_STORAGE_KEY,
  HOME_DRAFT_STORAGE_KEY,
  BRIEF_DRAFT_STORAGE_KEY,
  PICKED_FACTS_STORAGE_KEY,
  UNSAVED_FACTS_STORAGE_KEY,
] as const;

export interface PeopleState {
  people: Person[];
  active: Person;
  /** False until the browser's list has been read. */
  loaded: boolean;
  /** Adds and switches to the new person (the page reloads), or says why not. */
  add(name: string): AddPersonProblem | "notStored" | null;
  /** Switches person; the page reloads so no hook keeps the previous person's data. */
  switchTo(id: string): void;
  /** Deletes the person and everything stored for them on this browser. The author can't be removed. */
  remove(id: string): void;
}

function clearKeys(storage: Storage, bases: readonly string[], id: string): void {
  for (const base of bases) {
    try {
      storage.removeItem(personKey(base, id));
    } catch {
      // Storage unavailable: nothing was stored there either.
    }
  }
}

/** The people this browser writes for (spec 033). Switching reloads rather than re-keying live hooks. */
export function usePeople(): PeopleState {
  const storeRef = useRef<JsonStore<People> | null>(null);
  const [people, setPeople] = useState<People>(() => defaultPeople(PEOPLE_COPY.author));
  const [loaded, setLoaded] = useState(false);
  const activeRef = useRef(people.activeId);
  activeRef.current = people.activeId;

  useEffect(() => {
    try {
      storeRef.current = new LocalJsonStore(window.localStorage, PEOPLE_STORAGE_KEY, parsePeople, notifySaved);
      setPeople(storeRef.current.load() ?? defaultPeople(PEOPLE_COPY.author));
    } catch {
      storeRef.current = null;
    }
    setLoaded(true);
    return onSynced(PEOPLE_STORAGE_KEY, () => {
      const stored = storeRef.current?.load();
      if (!stored) return;
      const mine = activeRef.current;
      // This tab's person was removed elsewhere: its other hooks still hold that person's facts, so start over.
      if (!stored.people.some((person) => person.id === mine)) window.location.reload();
      // Another tab may have switched person; this tab's hooks hold their own person's data, so it keeps its choice.
      else setPeople({ ...stored, activeId: mine });
    });
  }, []);

  /** Saves, then reloads so every hook picks its keys for the new active person. */
  const commit = useCallback((next: People): boolean => {
    if (!storeRef.current?.save(next)) return false;
    window.location.reload();
    return true;
  }, []);

  const add = useCallback(
    (name: string): AddPersonProblem | "notStored" | null => {
      const result = addPerson(people, name, `p-${crypto.randomUUID()}`, new Date().toISOString());
      if ("problem" in result) return result.problem;
      return commit(result.people) ? null : "notStored";
    },
    [people, commit],
  );

  const switchTo = useCallback(
    (id: string): void => {
      if (id === people.activeId) return;
      const next = switchPerson(people, id);
      if (next !== people) commit(next);
    },
    [people, commit],
  );

  const remove = useCallback(
    (id: string): void => {
      const next = removePerson(people, id);
      if (next === people) return;
      clearKeys(window.localStorage, PERSON_LOCAL_KEYS, id);
      clearKeys(window.sessionStorage, PERSON_TAB_KEYS, id);
      // Best effort and a no-op when signed out (the server answers 401); "delete everything" is the backstop.
      void removePersonRemote(browserSyncDeps(), id);
      if (next.activeId !== people.activeId) {
        commit(next);
        return;
      }
      setPeople(next);
      // Another tab may have switched person since: its choice is the stored one, and this tab only removed someone.
      const stored = storeRef.current?.load();
      storeRef.current?.save(stored ? switchPerson(next, stored.activeId) : next);
    },
    [people, commit],
  );

  return { people: people.people, active: activePerson(people), loaded, add, switchTo, remove };
}
