"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FixAnswer } from "@/lib/fix/schema";
import { LocalJsonStore, type JsonStore } from "@/lib/storage/local";
import {
  addFacts,
  deleteFact,
  editFact,
  emptyVault,
  factsFromAnswers,
  parseVault,
  VAULT_LIMITS,
  type AddFactsResult,
  type EditFactProblem,
  type Fact,
  type Vault,
} from "@/lib/vault/vault";

const VAULT_STORAGE_KEY = "plainspoke-vault";

/** Counts from the latest save or import (data-model UI state `lastSave`). */
export type VaultSaveCounts = Omit<AddFactsResult, "vault">;

export interface FactVaultState {
  /** Newest first. */
  facts: Fact[];
  /** Saves the answered questions as facts; free keeps up to VAULT_LIMITS.freeFacts. */
  saveAnswers(answers: readonly FixAnswer[]): VaultSaveCounts;
  /** The browser refused the last write; the facts are kept for this visit only (FR-012). */
  /** Replaces a fact's text; returns why it was refused, or null when saved (US3 #1, #3). */
  edit(id: string, text: string): EditFactProblem | null;
  /** Deletes a fact (US3 #2). */
  remove(id: string): void;
  storageRefused: boolean;
  lastSave: VaultSaveCounts | null;
}

/** The author's facts in localStorage. Pro (an access code) has no fact limit. */
export function useFactVault(pro: boolean): FactVaultState {
  const storeRef = useRef<JsonStore<Vault> | null>(null);
  const [vault, setVault] = useState<Vault>(emptyVault);
  const [storageRefused, setStorageRefused] = useState(false);
  const [lastSave, setLastSave] = useState<VaultSaveCounts | null>(null);
  const limit = pro ? Infinity : VAULT_LIMITS.freeFacts;

  // Created after mount: window does not exist during server rendering. Damaged data loads empty.
  useEffect(() => {
    storeRef.current = new LocalJsonStore(window.localStorage, VAULT_STORAGE_KEY, parseVault);
    setVault(storeRef.current.load() ?? emptyVault());
  }, []);

  const saveAnswers = useCallback(
    (answers: readonly FixAnswer[]): VaultSaveCounts => {
      const incoming = factsFromAnswers(answers, new Date().toISOString(), () => crypto.randomUUID());
      const { vault: next, ...counts } = addFacts(vault, incoming, { limit });
      setVault(next);
      setLastSave(counts);
      if (counts.added > 0) setStorageRefused(!storeRef.current?.save(next));
      return counts;
    },
    [vault, limit],
  );

  const persist = useCallback((next: Vault): void => {
    setVault(next);
    setStorageRefused(!storeRef.current?.save(next));
  }, []);

  const edit = useCallback(
    (id: string, text: string): EditFactProblem | null => {
      const result = editFact(vault, id, text);
      if ("problem" in result) return result.problem;
      persist(result.vault);
      return null;
    },
    [vault, persist],
  );

  const remove = useCallback((id: string): void => persist(deleteFact(vault, id)), [vault, persist]);

  const facts = useMemo(() => [...vault.facts].reverse(), [vault]);

  return { facts, saveAnswers, edit, remove, storageRefused, lastSave };
}
