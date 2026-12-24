#!/usr/bin/env bash
# Deploys frontend/ to Fly.io on one Machine (spec 050). Extra arguments go to `fly deploy`.
# Public build values come from frontend/.env.fly.local (NAME=value lines). Server secrets go in with `fly secrets`.
set -euo pipefail
cd "$(dirname "$0")/../frontend"

values=.env.fly.local
[ -f "$values" ] || { echo "Missing frontend/$values: add NEXT_PUBLIC_SITE_URL and the other public values." >&2; exit 1; }
grep -qE '^NEXT_PUBLIC_SITE_URL=https://' "$values" || { echo "NEXT_PUBLIC_SITE_URL in frontend/$values must be an https address." >&2; exit 1; }

fly=$(command -v fly || command -v flyctl || echo "$HOME/.fly/bin/flyctl.exe")
args=()
while IFS= read -r line || [ -n "$line" ]; do
  line=${line%$'\r'}
  case $line in
    '' | '#'*) ;;
    NEXT_PUBLIC_*=* | WAITLIST_ONLY=*) args+=(--build-arg "$line") ;;
    # Build arguments are readable in the image history, so a secret here would leak.
    *) echo "frontend/$values may only hold NEXT_PUBLIC_* and WAITLIST_ONLY. Found: ${line%%=*}" >&2; exit 1 ;;
  esac
done < "$values"

exec "$fly" deploy --remote-only --ha=false "${args[@]}" "$@"
