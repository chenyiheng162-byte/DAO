# 0158 — The manager link requires the enforcer on the link below it

**Status:** Proposed (for finding I-1, issue #101)
**Date:** 2026-12-23
**Amends:** 0033 (the manager link sets no flag)

## Context

The manager link sets no flag, so "once per quest" rests on the enforcer each delegation the
delegation account signs carries. A delegation signed without it, under a manager link, votes
again (finding I-1).

The manager link's hook receives its own delegation hash, not the hash of the link below it, so a
flag written by the manager link alone cannot be keyed by delegation. Keyed by quest alone it
would allow one delegate per owner and quest; keyed by redeemer it still allows one vote for each
redeemer.

## Decision

The DelegationManager runs the hooks of a chain from the leaf to the root. A delegated link
records its delegator; the manager link requires the record of `terms.manager` and deletes it;
`afterHook` deletes a record no manager link consumed. A delegated vote through a manager link
therefore needs the enforcer on a link the delegation account signed.

## Consequences

- A delegation the delegation account signs without the enforcer casts no delegated vote, which is
  stricter than one vote per quest. A redelegation further down the chain may still omit it: the
  enforced link above it keeps the once-per-quest rule and the caps.
- One appended storage member, `checkedLink`; it reaches the proxy by an upgrade (ADR 0110).
- Each delegated link writes and clears one slot, which adds gas to every delegated vote.
- The record is per account, not per delegation: in a chain where the delegation account appears
  twice as a delegator, the deeper enforced link satisfies the manager link. It flags itself once
  per quest, and only the account can sign it.
- Own votes do not change. The app already puts the enforcer on every delegation it signs.
