import type { QuotaKey } from "@/lib/quota/keys";
import type { AddedUse, QuotaStore } from "@/lib/studio/quota";

function reason(error: unknown): string {
  return error instanceof Error ? error.message : "unknown";
}

/**
 * Counts in `backup` whenever `primary` fails, so a broken store never blocks a customer (spec 009 ADR-004).
 * A memory backup counts per server, so until `primary` is back a visitor can get more than the limit.
 */
export class FallbackQuotaStore implements QuotaStore {
  private readonly primary: QuotaStore;
  private readonly backup: QuotaStore;
  private readonly log: (line: string) => void;

  constructor(primary: QuotaStore, backup: QuotaStore, log: (line: string) => void) {
    this.primary = primary;
    this.backup = backup;
    this.log = log;
  }

  async add(key: QuotaKey): Promise<AddedUse> {
    let added: AddedUse;
    try {
      added = await this.primary.add(key);
    } catch (error: unknown) {
      this.log(`[quota] counting in memory. ${reason(error)}`);
      return this.backup.add(key);
    }
    return {
      count: added.count,
      undo: async () => {
        try {
          await added.undo();
        } catch (error: unknown) {
          this.log(`[quota] a use was not given back. ${reason(error)}`);
        }
      },
    };
  }

  /**
   * The real store only. A memory count is per server, so showing it as "rewrites left" would be a made-up
   * number; the caller says it can't tell right now instead.
   */
  async peek(key: QuotaKey): Promise<number> {
    try {
      return await this.primary.peek(key);
    } catch (error: unknown) {
      this.log(`[quota] a count could not be read. ${reason(error)}`);
      throw error;
    }
  }
}
