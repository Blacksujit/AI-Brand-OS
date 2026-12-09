import { isBusy } from "@/lib/llm/busy";
import { DailyLimitError, LlmError, type CompletionRequest, type LlmClient } from "@/lib/llm/types";

/** With less time than this left, the backup could not answer anyway. */
const MIN_BACKUP_MS = 1_000;

export interface BackupOptions {
  primary: LlmClient;
  backup: LlmClient;
  /** Time for every call of one request together, waits included. Starts when the object is made. */
  totalMs: number;
  /** Longest a single backup call may take. */
  backupMs: number;
  /** Also ask the backup when the first model gives no answer in time. Off by default: rewrites keep their budget. */
  alsoOnTimeout?: boolean;
  /** Told when the backup is used or fails; never given the author's text. */
  onEvent: (message: string) => void;
  /** Clock in ms; replaced in tests. */
  now?: () => number;
}

function reason(error: unknown): string {
  return error instanceof Error ? error.message : "unknown";
}

/**
 * Asks `backup` when `primary` refuses because of load or a limit. Any other failure is the caller's to handle, as
 * without a backup. Make one per request: it holds the time budget and remembers which model answered.
 */
export class BackupLlm implements LlmClient {
  private readonly options: BackupOptions;
  private readonly now: () => number;
  private readonly deadline: number;
  private onBackup = false;

  constructor(options: BackupOptions) {
    this.options = options;
    this.now = options.now ?? Date.now;
    this.deadline = this.now() + options.totalMs;
  }

  async complete(request: CompletionRequest): Promise<string> {
    if (this.onBackup) {
      try {
        return await this.askBackup(request);
      } catch {
        this.onBackup = false;
        return this.askPrimary(request);
      }
    }
    try {
      return await this.askPrimary(request);
    } catch (error: unknown) {
      const timedOut = this.options.alsoOnTimeout === true && error instanceof LlmError && error.timedOut;
      const refused = isBusy(error) || error instanceof DailyLimitError || timedOut;
      if (!refused || this.left() < MIN_BACKUP_MS) throw error;
      return this.replace(request, error);
    }
  }

  private async replace(request: CompletionRequest, refusal: unknown): Promise<string> {
    try {
      const text = await this.askBackup(request);
      this.onBackup = true;
      this.options.onEvent(`backup model used: ${reason(refusal)}`);
      return text;
    } catch (error: unknown) {
      // "Try again tomorrow" would be wrong while the backup is only busy for a moment.
      throw refusal instanceof DailyLimitError && isBusy(error) ? error : refusal;
    }
  }

  private askPrimary(request: CompletionRequest): Promise<string> {
    return this.options.primary.complete({ ...request, timeoutMs: this.left() });
  }

  private async askBackup(request: CompletionRequest): Promise<string> {
    const { backup, backupMs, onEvent } = this.options;
    try {
      return await backup.complete({ ...request, timeoutMs: Math.min(backupMs, this.left()) });
    } catch (error: unknown) {
      onEvent(`backup model failed: ${reason(error)}`);
      throw error;
    }
  }

  private left(): number {
    return Math.max(1, this.deadline - this.now());
  }
}
