# How a PR gets merged

1. Open the PR as a draft (`bash scripts/pr.sh --title "type(scope): summary"`).
2. `auto-ready.yml` marks an owner-authored, same-repo draft ready and turns on squash auto-merge.
3. GitHub merges it only when every check the `main: CI must pass` ruleset requires is green: PR Title, Lint Frontend (eslint + tsc), Test Frontend, Build Frontend (`next build`).
4. `branch-sweep.yml` deletes the merged branch.

These checks catch broken code, not wrong copy, prices or legal wording. A change that needs a human yes first: open it with `gh pr create --draft --label no-automerge`. Removing the label releases it.

Events made with the workflow token do not start other workflows, so ready and auto-merge are done in the same job.
