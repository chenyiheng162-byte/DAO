#!/usr/bin/env bash
# Run from a checkout of PR #132 with dependencies installed, after `git fetch upstream pull/129/head:pr129`.
# 1. the two formatters #129 adds, put next to #132's locale test: the test should fail.
set -u
for f in delegation-properties.tsx delegation-view.ts; do
  git show "pr129:apps/web/src/delegation/$f" > "apps/web/src/delegation/$f"
done
(cd apps/web && bunx vitest run lib/locale)
rm apps/web/src/delegation/delegation-properties.tsx apps/web/src/delegation/delegation-view.ts
# 2. forms the test does not see: it passes.
printf '%s\n' \
  'export const a = (d: Date) => d.toLocaleDateString([]);' \
  'export const b = (n: number) => n.toLocaleString(navigator.language);' \
  'export const c = new Intl.PluralRules();' > apps/web/src/lib/zz-probe.ts
echo 'export const d = (n: number) => n.toLocaleString();' > packages/ui/src/zz-probe.ts
(cd apps/web && bunx vitest run lib/locale)
rm apps/web/src/lib/zz-probe.ts packages/ui/src/zz-probe.ts
# 3. the whole web suite under a Spanish locale (run on dev too).
(cd apps/web && LANG=es_ES.UTF-8 LC_ALL=es_ES.UTF-8 bun run test)
