"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LocalJsonStore, type JsonStore } from "@/lib/storage/local";
import { notifySaved } from "@/features/sync/notifySaved";
import { onSynced } from "@/features/sync/onSynced";
import { activePersonKey, activePersonName } from "@/features/people/activeKey";
import {
  addFacts,
  deleteFact,
  editFact,
  emptyVault,
  factsFromAnswers,
  parseVault,
  VAULT_LIMITS,
  type AddFactsResult,
  type AskedAnswer,
  type EditFactProblem,
  type Fact,
  type Vault,
} from "@/lib/vault/vault";
import { mergeVault } from "@/lib/sync/merge";
import { buildVaultFile, exportFileName, parseVaultFile, type VaultFileProblem } from "@/lib/vault/file";

export const VAULT_STORAGE_KEY = "plainspoke-vault";

/** Counts from the latest save or import (data-model UI state `lastSave`). */
export type VaultSaveCounts = Omit<AddFactsResult, "vault">;

export interface FactVaultState {
  /** Newest first. */
  facts: Fact[];
  /** False until the browser's saved facts have been read. */
  loaded: boolean;
  /** Saves the answered questions as facts; free keeps up to VAULT_LIMITS.freeFacts. */
  saveAnswers(answers: readonly AskedAnswer[]): VaultSaveCounts;
  /** Replaces a fact's text; returns why it was refused, or null when saved (US3 #1, #3). */
  edit(id: string, text: string): EditFactProblem | null;
  /** Deletes a fact (US3 #2). */
  remove(id: string): void;
  /** Downloads every fact as plainspoke-facts-YYYY-MM-DD.json (US4 #1). */
  exportFile(): void;
  /** Adds the facts of an exported file; a bad file changes nothing (US4 #2-#4, FR-009). */
  importFile(file: File): Promise<VaultSaveCounts | VaultFileProblem>;
  /** The browser refused the last write; the facts are kept for this visit only (FR-012). */
  storageRefused: boolean;
  lastSave: VaultSaveCounts | null;
}

/** The author's facts in localStorage. Pro (an access code) has no fact limit. */
export function useFactVault(pro: boolean): FactVaultState {
  const storeRef = useRef<JsonStore<Vault> | null>(null);
  const [vault, setVault] = useState<Vault>(emptyVault);
  const [loaded, setLoaded] = useState(false);
  const [storageRefused, setStorageRefused] = useState(false);
  const [lastSave, setLastSave] = useState<VaultSaveCounts | null>(null);
  // The newest values, for callbacks that run later than the render they were made in.
  const now = useRef({ vault, storageRefused });
  now.current = { vault, storageRefused };
  const limit = pro ? Infinity : VAULT_LIMITS.freeFacts;

  // Created after mount: window does not exist during server rendering. Damaged data loads empty.
  useEffect(() => {
    const key = activePersonKey(VAULT_STORAGE_KEY);
    const store = new LocalJsonStore(window.localStorage, key, parseVault, notifySaved);
    storeRef.current = store;
    setVault(store.load() ?? emptyVault());
    setLoaded(true);
    return onSynced(key, () => {
      const stored = store.load() ?? emptyVault();
      // Facts the browser refused to store exist only here: keep them beside the new ones.
      setVault(now.current.storageRefused ? mergeVault(now.current.vault, stored) : stored);
    });
  }, []);

  const saveAnswers = useCallback(
    (answers: readonly AskedAnswer[]): VaultSaveCounts => {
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
      const result = editFact(vault, id, text, new Date().toISOString());
      if ("problem" in result) return result.problem;
      persist(result.vault);
      return null;
    },
    [vault, persist],
  );

  const remove = useCallback((id: string): void => persist(deleteFact(vault, id)), [vault, persist]);

  const exportFile = useCallback((): void => {
    const blob = new Blob([buildVaultFile(vault, new Date().toISOString())], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFileName(new Date(), activePersonName());
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [vault]);

  const importFile = useCallback(
    async (file: File): Promise<VaultSaveCounts | VaultFileProblem> => {
      if (file.size > VAULT_LIMITS.fileBytesMax) return "unreadable";
      const parsed = parseVaultFile(await file.text());
      if ("problem" in parsed) return parsed.problem;
      const incoming = parsed.facts.map((fact) => ({ id: crypto.randomUUID(), ...fact }));
      const { vault: next, ...counts } = addFacts(now.current.vault, incoming, { limit });
      setLastSave(counts);
      if (counts.added > 0) persist(next);
      return counts;
    },
    [limit, persist],
  );

  const facts = useMemo(() => [...vault.facts].reverse(), [vault]);

  return { facts, loaded, saveAnswers, edit, remove, exportFile, importFile, storageRefused, lastSave };
}
