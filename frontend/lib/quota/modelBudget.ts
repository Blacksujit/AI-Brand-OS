import type { QuotaKeys } from "@/lib/quota/keys";
import type { QuotaStore } from "@/lib/studio/quota";

/** The one shared subject: the cap counts every model call from every visitor together. */
const ALL = "all";

/**
 * A global daily cap on model calls (spec 035 S1), so an open launch cannot run up the model bill.
 * A call is counted before it starts and never given back: a failed call may still have cost tokens.
 */
export class ModelBudget {
  private readonly store: QuotaStore;
  private readonly keys: QuotaKeys;
  private readonly cap: number;

  constructor(store: QuotaStore, keys: QuotaKeys, cap: number) {
    this.store = store;
    this.keys = keys;
    this.cap = cap;
  }

  /** True when this call fits in today's cap. A refusal leaves the count as it was. */
  async take(now: Date = new Date()): Promise<boolean> {
    const { count, undo } = await this.store.add(this.keys.daily(ALL, now));
    if (count > this.cap) {
      await undo();
      return false;
    }
    return true;
  }
}
