# 0180. An admin can set how many entries share a reward

**Status:** Proposed (chenyiheng162-byte, written with Claude Code, 2026-12-25).
**Date:** 2026-12-25
**Details:** `packages/core/src/quests/winners.ts`, `packages/core/src/quests/score-standings.ts`,
`packages/core/src/quests/resolution.ts`, `apps/web/src/quests/schedule-quest.tsx`

## Context

Three entries share the reward of every quest, by a constant in the code. That suits a weekly quest of
$250. The 1,200 USDC of Mission 11 are to be split by the members' votes in this app too
([the mission's update](https://github.com/intuition-box/Liquid-Democracy/issues/2#issuecomment-7744553370)),
between about ten contributors. With the constant, the fourth one and those after get nothing, whatever
the members vote.

## Decision

- **A quest can say how many entries win,** with the claim `(quest, number of winners, "10")`. Without
  it, three do, so no quest already scheduled changes.
- **Only an admin's claim counts, and only one made before the quest ends.** When there are several, the
  first one made counts. A claim made later never moves a result.
- **An admin sets it once, when scheduling,** beside the reward. The form publishes nothing for three.
- **The split doesn't change** (ADR 0007): the winners share the reward by their scores, and an entry at
  zero or below never wins. With 10 and six entries above zero, six share it.
- **The app and the resolution script read it with one function.** In the script's file `top3` becomes
  `winners`, beside `winnersMax`, and its version is 2.

## Alternatives considered

- **Every entry above zero wins, on every quest.** No claim to make, but the weekly quest promises three
  winners, and one small stake would then be enough for a part of any reward.
- **A constant or a build variable per quest.** The rule would not be on the graph, where the dates and
  the reward are, and each change would need a release.
- **The number inside the reward's label, "1200 USDC, 10 winners".** Older versions of the app would
  read the currency as "USDC, 10 winners".

## Consequences

- The first quest with another number creates the `number of winners` atom, and that number's.
- Like the reward (ADR 0171), it can't be changed from the app once set.
- Anyone can make the claim for a number before an admin does, and it then can't count. The form refuses
  that number, so the admin sets another one. A claim the graph hasn't indexed yet isn't caught.
- "Top 3" on a delegate's past votes still marks the first three entries, whatever the quest's number.
