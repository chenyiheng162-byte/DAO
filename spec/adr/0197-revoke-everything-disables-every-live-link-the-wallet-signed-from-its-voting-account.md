# 0197. "Revoke everything" disables every live link the wallet signed from its voting account

**Status:** Accepted (user, 2026-12-29): "Revoke everything" finds every live link of the member,
whatever its terms, and the setup says why it asks for a signature again. Which links count, the
sentence, that the setup stays open, and that the delegation account card offers the control to a
wallet the app reads as not set up are Claude's, reported to the user
**Date:** 2026-12-30
**Extends:** 0039 and 0060 ("revoke everything" disables the manager link)
**Follows:** 0036 (the live manager link names the active delegation account), 0053 (a manager
link is published under `has delegation account`), 0071 (the browser keeps the link it had
signed), 0080 and 0087 (the control sits in the delegation account card's danger zone), 0130 (the
manager link's three framework caveats), 0168 (the app accepts only the 224-byte terms)
**Details:** `packages/core/src/delegation/active-manager.ts` (`liveLinksOf`),
`published-delegations.ts` (`everyManagerLinkReader`);
`apps/web/src/delegation/use-manager-security.ts` (`revokeEverything`, `SecurityView`),
`use-delegation-env.ts` (`everyManagerLink`), `account-setup.tsx`;
`apps/web/src/profile/control-dashboard.tsx`

## Context

The app reads a wallet's manager link only when it is one the app signs today: the 224-byte terms,
then the framework's three caveats (ADRs 0130, 0168). `activeManager` drops every other link, and
the setup and "Revoke everything" both asked `activeManager`.

A link signed before those two decisions is still valid on chain: the `DelegationManager` has not
disabled it, and the enforcer it names still reads it. The link the tests keep as a reference is
one: signed on 13579 with 128-byte terms and `QuestVoteEnforcer` alone, and not disabled at block
10,584,220 (read on 2026-12-30). It is not alone. On 13579 at block 10,585,144, the manager links
published under the manifest's predicate name 20 wallets, and 19 of them hold one live link of
that shape, which the app reads as no link.

For the app, the wallet of such a link has none. The setup is offered again and gives no reason.
"Revoke everything" is not offered, since the delegation account card shows it only for a
delegation account the app reads. Two live links had the same result: the setup answers them with
"Revoke everything, then set up again", and the card offered no control.

Once the member has signed a new link, "Revoke everything" disables the new one alone and says
that their delegations no longer count. A delegate who holds a delegation under the earlier link
can still vote with the member's budget, from any software that builds the chain.

## Decision

- **"Revoke everything" disables every live link the wallet signed from its voting account,
  whatever its caveats.** A link counts when it is a root delegation (`ROOT_AUTHORITY`) whose
  delegator is the wallet's voting account, when it carries the wallet's signature, and when the
  `DelegationManager` has not disabled it. Its terms, its enforcer and its delegate are not read.
- **The candidates are the manager links published for the wallet** under `has delegation
  account`, by the wallet or by the Quest publisher holding a position (ADRs 0027, 0053), before
  any check of their format, and the link this browser keeps (ADR 0071).
- **The control is offered whenever one such link is live.** The delegation account card shows it
  in its danger zone also when the app reads no delegation account for the wallet: after a link of
  an earlier version, or with two live links. The card then asks for attention and says: "A
  manager link of your wallet is still live. Revoke everything, then set up again."
- **The setup says why it asks again.** When a live link of the wallet is not one the app accepts,
  the setup shows: "Your earlier manager link was signed for a previous version of the app and no
  longer counts here. It stays valid until you revoke everything: do that first, then set up
  again."
- **The setup stays open** under that sentence.
- **`activeManager` does not change.** A vote, a delegation and the setup still stand on a link
  the app accepts.

## Alternatives considered

- **Block the setup until the earlier link is revoked,** as two live links block it today: the
  safer order made a rule, at the cost of one more wallet popup before a member delegates again.
  The sentence gives that order and leaves the choice to the member. The user decides whether it
  becomes a rule.
- **Put the control in the setup, under the sentence:** the member would not have to look for it,
  and the setup opened from a vote would offer it too. The danger zone would then stand in two
  places, and its text speaks of the delegation account card (ADR 0087). The user decides.
- **Disable the earlier link inside the setup run:** a step that revokes without the member asking
  for it.
- **Ask each member who holds such a link to revoke before the app changes:** it depends on each
  of them acting in time.
- **Read the earlier terms in the app again:** the enforcer the app speaks to refuses them (ADR
  0186).
- **Check, in the security view, only the links `activeManager` did not accept:** it saves the
  second signature check of the accepted link. The view and "Revoke everything" would then follow
  two rules, and the control could be offered when there is nothing to disable, or the reverse.

## Consequences

- One more read of the wallet's published links per security view, the same rows without the check
  of their format, then one signature check and one `disabledDelegations` per candidate. The
  accepted link is checked by `activeManager` and once more here. `profile-rpc-load.test.tsx`
  measures it on its fixture: one profile load sends 39 JSON-RPC calls where it sent 38, in the
  same 17 HTTP requests, and 96 requests where it sent 93 over an unbatched client.
- "Revoke everything" sends one user operation per live link, each with its two wallet popups, as
  it already did for two links. When one fails after another landed, the security view is read
  again at once, so the member sees which link is left. The link this browser keeps is forgotten
  only once every link is revoked.
- After it, "your delegations and the voices entrusted to you no longer count" is true of the
  earlier links too.
- A member who set up again over an earlier link is told nothing of it: the setup, which carries
  the sentence, is no longer shown to them. "Revoke everything" disables both links.
- The earlier links are found under the `has delegation account` predicate the manifest names. A
  manifest that names another predicate hides the links published under the first one.
- A delegation the voting account gave straight to a delegate's wallet, in the model before the
  delegation account (ADR 0047), is not a manager link and is not found here.
