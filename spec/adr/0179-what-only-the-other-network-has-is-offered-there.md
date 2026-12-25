# 0179. What only the other network has is offered there

**Status:** Proposed (Claude, 2026-12-25), from
[#120](https://github.com/intuition-box/DAO/issues/120).
**Date:** 2026-12-25
**Extends:** 0107 (the visitor chooses the Intuition network)
**Details:** `apps/web/src/quests/use-quests-elsewhere.ts`, `apps/web/src/components/network-switch.tsx`

## Context

A first visit opens on testnet, and the quest with a reward runs on mainnet. The link of that quest said "No
quest at this address" to everyone who had never pressed Mainnet, and the quests and the entry form said that no
quest was live. Nothing on the page led to the network that has it.

## Decision

- **Testnet stays the default, and the visitor still chooses.** The page never changes network by itself: a
  button does what the switch in the top bar does, and the mainnet warning shows as before.
- **The app asks the other network where it finds no quest on this one**: at an address, and a live one on the
  quests and in the entry form. If the other network has it, the page says so, with "Open it on Mainnet".
- **It asks once.** The answer stays until the page reloads, and a failure or a silence counts as nothing there:
  the page keeps saying what it said. All that misses a quest shares one read of the other network's quests.
- **Values and budget lines don't ask.** The values have the same addresses on both networks today, and there is
  no budget line yet. Their page takes the same offer the day they differ.
- **It works both ways.** On mainnet, what only testnet has is said to be on Testnet, with the same button.
- **A page that couldn't be read on this network asks nothing**: it says so, not that there is nothing. The
  entry form reads a failure as no live quest, as it did, so it asks.

## Alternatives considered

- **Links that carry the network** (`?network=mainnet`). No second read, but the links already shared stay
  broken.
- **Mainnet as the default.** It takes real TRUST, and ADR 0107 decided against it.

## Consequences

- A quest that starts on the other network while the page stays open is offered after a reload.
- While this network has a live quest of its own, the quests and the entry form offer nothing.
- A quest there runs by the dates that network's own admins hold (ADR 0178).
- Both networks' default curve is the same one (1), which the dates' positions are read on. If one changes, the
  other network's has to be read too.
