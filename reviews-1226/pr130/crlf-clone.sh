#!/usr/bin/env bash
# Usage: crlf-clone.sh <repo> <commit> <new empty dir>
# A checkout as Git for Windows makes it by default, simulated on Linux.
set -eu
git init -q "$3" && cd "$3"
git config core.autocrlf true
git config core.eol crlf
git fetch -q --update-shallow "$1" "$2"
git checkout -q FETCH_HEAD
echo "CRLF files: $(git ls-files --eol | grep -c w/crlf || true)"
bun install --frozen-lockfile
bun run format:check
