import { DailyLimitError, type CompletionRequest, type LlmClient } from "@/lib/llm/types";

/** What BudgetedLlm needs from a budget: ModelBudget fits, and so does a test double. */
export interface CallBudget {
  take(): Promise<boolean>;
}

/**
 * Counts every model call against a shared daily cap (spec 035 S1). Wrap the outermost client, after any
 * backup, so one call is one count. A spent budget throws DailyLimitError, which every route already handles.
 */
export class BudgetedLlm implements LlmClient {
  private readonly inner: LlmClient;
  private readonly budget: CallBudget;

  constructor(inner: LlmClient, budget: CallBudget) {
    this.inner = inner;
    this.budget = budget;
  }

  async complete(request: CompletionRequest): Promise<string> {
    if (!(await this.budget.take())) throw new DailyLimitError("model budget for today is spent");
    return this.inner.complete(request);
  }
}
