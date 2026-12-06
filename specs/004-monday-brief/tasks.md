# Tasks: Monday Brief

**Input**: spec.md, plan.md (ADR-001…006), contracts/api.md, quickstart.md. Paths are under
`frontend/`. Tests are written first and must fail first.

- [x] T001 Commit these documents on `004-monday-brief`
- [x] T002 Move the draft, check, retry and attribute loop to `lib/fix/grounded.ts` (ADR-001)
  **AC**: `lib/fix/fix.test.ts` passes unedited
- [x] T003 [US3] Tests, then `lib/brief/questions.ts` and the bank in `lib/prompts/brief.ts` (ADR-002)
  **AC**: empty vault → first of each kind; saved answers → three different ones; all answered → oldest
- [x] T004 [US1] Tests, then `lib/brief/schema.ts`, the brief prompt and `lib/brief/coach.ts`
  **AC**: invented name and number retried once, then flagged; no `post` source; two calls at most
- [x] T005 [US2] Tests, then `lib/brief/service.ts` and `lib/brief/copy.ts` (ADR-003)
  **AC**: each row of contracts/api.md "Server order"; model never called and nothing charged on refusal
- [x] T006 [US2] `app/api/_shared/fixQuota.ts`, `app/api/brief/route.ts` (ADR-004)
  **AC**: quickstart §2
- [x] T007 [US1] [US2] `/brief` page, `features/brief`, optional copy on `RewriteResult` and `Paywall` (ADR-006)
  **AC**: quickstart §3.1–3.6
- [x] T008 Header link, pricing list and FAQ, README line
  **AC**: every sentence is true of the code
- [x] T009 Real-model runs read against SC-003; fix the prompt where they fall short
- [x] T010 Gates, quickstart §3 locally and on the deploy preview, self-review of the whole diff
