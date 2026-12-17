#!/usr/bin/env bash
# Builds a PR description from the branch itself and opens or updates the PR.
#
#   What and why  <- commit subjects + bodies (trailers dropped), oldest first
#   Spec          <- specs/<NNN>-*/ when the branch is named NNN-...
#   Files         <- git diff --stat against the base
#   How I tested  <- real output of npm test / lint / typecheck, run only when frontend/ changed
#   Notes         <- optional --notes FILE for things git can't know (manual steps, settings to change)
#
# Usage: scripts/pr.sh [--dry-run] [--ready] [--title "type(scope): summary"] [--notes FILE] [--base REF]
# Does not push: push first (git push is slow/hangy here, run it separately). Fails if gates fail.
set -euo pipefail

base="origin/main"; title=""; notes=""; dry=0; ready=0
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) dry=1 ;;
    --ready) ready=1 ;;
    --title) title="$2"; shift ;;
    --notes) notes="$2"; shift ;;
    --base) base="$2"; shift ;;
    -h|--help) sed -n 2,13p "$0"; exit 0 ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done

root="$(git rev-parse --show-toplevel)"; cd "$root"
branch="$(git branch --show-current)"
commits="$(git rev-list --reverse "$base"..HEAD)"
[ -n "$commits" ] || { echo "no commits ahead of $base" >&2; exit 1; }

if [ "$dry" -eq 0 ]; then
  upstream="$(git rev-parse --verify -q '@{u}' || true)"
  [ "$upstream" = "$(git rev-parse HEAD)" ] || { echo "push $branch first (remote is behind HEAD)" >&2; exit 1; }
fi

count="$(echo "$commits" | wc -l | tr -d ' ')"
[ -n "$title" ] || title="$(git log -1 --format=%s "$(echo "$commits" | head -1)")"
[ "${#title}" -le 72 ] || { echo "title is ${#title} chars; max 72" >&2; exit 1; }
# Same rule as the PR Title job in .github/workflows/ci.yml.
echo "$title" | grep -Eq '^(feat|fix|docs|test|refactor|perf|chore|ci|build|style|revert)(\([a-z0-9-]+\))?!?: .+' \
  || { echo "title must look like type(scope): summary (see ci.yml PR Title)" >&2; exit 1; }

body="$(mktemp)"; trap 'rm -f "$body"' EXIT
strip_trailers() { { grep -v -E '^(Co-[Aa]uthored-[Bb]y|Signed-off-by):' || true; } | sed -e :a -e '/^\n*$/{$d;N;ba' -e '}'; }

{
  echo "## What and why"; echo
  for c in $commits; do
    if [ "$count" -gt 1 ]; then echo "### $(git log -1 --format=%s "$c")"; echo; fi
    git log -1 --format=%b "$c" | strip_trailers
    echo
  done

  num="${branch%%-*}"
  if [[ "$num" =~ ^[0-9]{3}$ ]]; then
    spec_dir="$(ls -d specs/"$num"-*/ 2>/dev/null | head -1 || true)"
    repo_url="$(git remote get-url origin | sed -e 's#^git@github.com:#https://github.com/#' -e 's#\.git$##')"
    [ -n "$spec_dir" ] && { echo "Spec: [\`${spec_dir%/}\`]($repo_url/blob/$branch/${spec_dir%/}/spec.md)"; echo; }
  fi

  echo "## Files"; echo; echo '```'
  git diff --stat=100 "$base"...HEAD | tail -n 40
  echo '```'; echo

  echo "## How I tested it"; echo
  if git diff --name-only "$base"...HEAD | grep -q '^frontend/'; then
    pushd frontend >/dev/null
    run_gate() { # name, command...
      local name="$1"; shift; local out
      if out="$("$@" 2>&1)"; then echo "- \`$name\`: pass"; else echo "- \`$name\`: **FAIL**"; echo "$out" | tail -n 30 >&2; return 1; fi
      [ "$name" = "npm test" ] && echo "$out" | grep -E '^ℹ (tests|pass|fail) ' | sed 's/^ℹ /  - /'
      return 0
    }
    run_gate "npm test" npm test
    run_gate "npm run lint" npm run lint
    run_gate "npm run typecheck" npm run typecheck
    popd >/dev/null
  else
    echo "No code under \`frontend/\` changed, so the frontend gates weren't run."
  fi
  echo

  if [ -n "$notes" ]; then cat "$notes"; echo; fi
} > "$body"

if [ "$dry" -eq 1 ]; then echo "TITLE: $title"; echo; cat "$body"; exit 0; fi

# Only an OPEN PR is reused: gh pr view <branch> also finds a merged one and would rewrite its history.
open_pr=$(gh pr list --head "$branch" --state open --json number -q '.[0].number' 2>/dev/null || true)
if [ -n "$open_pr" ]; then
  gh pr edit "$open_pr" --title "$title" --body-file "$body"
  [ "$ready" -eq 1 ] && gh pr ready "$open_pr"
  gh pr view "$open_pr" --json url -q .url
else
  draft="--draft"; [ "$ready" -eq 1 ] && draft=""
  gh pr create $draft --base "${base#origin/}" --head "$branch" --title "$title" --body-file "$body"
fi
