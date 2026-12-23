#!/usr/bin/env bash
# Runs Slither on src/ and compares every result, at every severity, with slither/baseline.json,
# which lists the results already triaged in SECURITY_REVIEW.md and why each one stands. No
# detector is switched off. A result the baseline does not list fails the check, and so does a
# listed one that Slither no longer reports.
#
# A result is compared by its detector and Slither's description without the source locations, so
# moving code changes nothing, while editing a reported name or expression asks for a new review.
#
# Usage, from anywhere: contracts/slither/check.sh (exits 1 and prints the diff on a difference).
# Needs forge, jq and the Slither of slither/requirements.txt.
set -euo pipefail
cd "$(dirname "$0")/.."

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# Slither reads every build info under out/, and `forge test` leaves partial ones.
forge build --force --build-info
# --fail-none: the comparison below decides; Slither still exits non-zero if it cannot analyze.
slither . --ignore-compile --filter-paths "dependencies|test|script" --fail-none \
  --json "$tmp/results.json"

jq -r 'if .success then .results.detectors[] else error("Slither failed: \(.error)") end
  | [.check, (.description
      | gsub(" \\([^()]*\\.sol#[0-9]+(-[0-9]+)?\\)"; "")
      | gsub("[[:space:]]+"; " ") | sub(" $"; ""))]
  | @tsv' "$tmp/results.json" | LC_ALL=C sort >"$tmp/found"
jq -r '.[] | .detector as $detector | .findings[] | [$detector, .] | @tsv' slither/baseline.json |
  LC_ALL=C sort >"$tmp/baseline"

if ! diff -u --label slither/baseline.json --label "this run" "$tmp/baseline" "$tmp/found"; then
  echo "Slither's results differ from slither/baseline.json: see the diff above." >&2
  echo "Fix a new result, or add it to the baseline with the reason it stands." >&2
  exit 1
fi
echo "Slither reports only the results listed in slither/baseline.json"
