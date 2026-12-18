/**
 * The vault export file (spec 001 US4, contracts/vault-file.md): the one file Plainspoke writes for
 * the user to keep. Pure: the clock is passed in, and the file size is checked by the caller.
 */

import { parseFactFields, type FactFields, type Vault } from "@/lib/vault/vault";

const FILE_HEADER = { app: "plainspoke", kind: "fact-vault", version: 1 } as const;

/** Why an import was refused. One reason: the user sees one message (contracts/vault-file.md). */
export type VaultFileProblem = "unreadable";

/** The vault as an export file: header, export time and every fact, with 2-space indents. */
export function buildVaultFile(vault: Vault, exportedAt: string): string {
  return JSON.stringify({ ...FILE_HEADER, exportedAt, facts: vault.facts }, null, 2);
}

/**
 * An export file's facts, without ids (the caller gives fresh ones), or a problem. All or nothing:
 * one bad fact refuses the whole file (FR-009, ADR-007). Other versions are refused until a later
 * version defines a migration.
 */
export function parseVaultFile(text: string): { facts: FactFields[] } | { problem: VaultFileProblem } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { problem: "unreadable" };
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { problem: "unreadable" };
  const file = raw as Record<string, unknown>;
  if (file.app !== FILE_HEADER.app || file.kind !== FILE_HEADER.kind || file.version !== FILE_HEADER.version) {
    return { problem: "unreadable" };
  }
  if (!Array.isArray(file.facts)) return { problem: "unreadable" };
  const facts: FactFields[] = [];
  for (const item of file.facts) {
    const fact = parseFactFields(item);
    if (fact === null) return { problem: "unreadable" };
    facts.push(fact);
  }
  return { facts };
}

/** `plainspoke-facts-YYYY-MM-DD.json`, in the user's local date. */
/** `who` names a client's file (spec 033) so it isn't imported into someone else's vault; the author's has none. */
export function exportFileName(date: Date, who?: string): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  const slug = (who ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return `plainspoke-facts-${slug ? `${slug}-` : ""}${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}
