# 0202. The sender adds the gas of posting a transaction's data to the gas the app sets

**Status:** Accepted (user, 2026-12-30): the app reads on the node what posting a transaction's
data takes, and counts it. Where it is read and added, what an empty answer and a failed read
mean, and which float checks count it are Claude's, reported to the user
**Date:** 2026-12-30
**Extends:** 0190 (its consequence that the gas of the browser key's transaction does not count
the gas of posting its data on 1155, left undecided there)
**Follows:** 0012 (the wallet sends its voting account's own operations), 0032 (the browser key
sends the delegation account's user operations itself), 0046 (the gas of the `handleOps`
transaction is a fixed sum), and finding N-12 of the reviewer's pass of the gas tests of the
launch's fork suite (`contracts/SECURITY_REVIEW.md`)
**Details:** `packages/core/src/delegation/user-operation.ts` (`postingGas`, `keySubmitter`,
`Submitter`); `packages/core/src/delegation/own-vote.ts` (`handleOpsGas`);
`apps/web/src/delegation/use-delegation-env.ts` (`send`)

## Context

The app sets the gas limit of every `handleOps` transaction it builds. No bundler estimates it,
and a wallet's estimate cannot see that the EntryPoint must forward the operation's full limits
(ADR 0046). For a delegation account's operation the limit is a fixed sum: the intrinsic gas of
the data, 300,000 to verify the operation, the call's gas and what the EntryPoint holds back for
it, 60,000 and 150,000. A voting account's own operation has a shorter sum of the same kind.

That sum counts what the transaction needs to run. On the chains the app runs on, a node also
takes out of a transaction's gas limit, before it runs, the gas of posting its data on the parent
chain. The node of 13579 takes nothing today. The node of 1155 does: on 2026-12-29 it estimated
9,721 for the transaction of an own vote on one entry and 38,254 for the largest voice's, and the
reviewer's pass measured that a call on that node loses about ten elevenths of the estimate
(finding N-12).

ADR 0190 recorded this and did not decide it. The fixed sum leaves 427,000 to 463,000 unused, so
the parent chain's price would have to rise about 11 times before the largest voice's transaction
ran short. When it does run short the browser key pays for a transaction that casts nothing.

A wallet that estimates a transaction's gas asks the node, and the node's estimate counts both
parts. Only a limit the app sets leaves the second part out.

## Decision

- **Whoever sends a transaction whose gas the app set first asks its node what posting the data
  takes, and adds it to that gas.** The read is the node's own estimate,
  `gasEstimateL1Component(to, false, data)` of the interface the nodes of both chains answer at
  `0x00000000000000000000000000000000000000C8`, by an `eth_call` from the sender. Its first value
  is the gas.
- **The browser key adds it to every transaction it sends** (`keySubmitter`). **The wallet's
  `send` adds it when the app gives the gas,** which is the `handleOps` of its voting account's
  own operations and every operation it submits for a delegation account. When the app gives no
  gas the wallet estimates, and nothing is added.
- **The gas a caller hands to a sender keeps its meaning: what the transaction needs to run.**
  `buildHandleOpsCall` and `runUserOp` do not change, so no caller has to know which chain it is
  on.
- **An empty answer is 0.** A node with no such interface, a local fork for one, posts no data. **A
  read that fails sends nothing:** the error reaches the member, since a limit without that gas
  could run short.
- **A reverted transaction is called again under the gas it was sent with,** to read its reason.
- **The float check of a vote counts it** (`handleOpsGas`), read for the operation before the key
  signs it. The other float checks do not.
- **The run of a vote under its call gas does not change** (ADR 0190).

## Measures

Read-only, through `postingGas` itself, with the EntryPoint as the transaction's target:

| Node | Block | Data | Posting gas |
|---|---|---|---|
| 1155 | 13,198,531 | none | 1,228 |
| 1155 | 13,198,531 | 2 bytes | 1,246 |
| 1155 | 13,198,531 | 2,000 zero bytes | 2,077 |
| 1155 | 13,198,531 | 2,000 bytes that do not compress | 18,568 |
| 1155 | 13,198,531 | 20,000 bytes that do not compress | 174,390 |
| 13579 | 10,592,586 | each of the five | 0 |
| A local fork of 1155 | 13,158,143 | each of the five | 0 |

The fork has no such interface and answers no data. The figures of real votes are ADR 0190's: 9,721
and 38,254 on 2026-12-29. No transaction was sent, so what a mined transaction is charged was not
checked.

## Alternatives considered

- **Count it in `buildHandleOpsCall`:** that sum is pure, and the launch's fork suite copies it to
  send each vote as the app does. It would need a client and a sender, and so would every caller.
  At the sender it is added once, for every transaction.
- **A fixed margin:** it holds only while the parent chain's price stays under it. The sum already
  has one, of 427,000 to 463,000, and this ADR exists because a price can outgrow a margin.
- **Estimate the whole transaction** (`eth_estimateGas`): the node counts both parts, but it
  searches for the least gas under which `handleOps` does not revert, by many runs, and would
  replace the sum the fork suite checks.
- **Compute it from the parent chain's price:** the node's estimate already holds its own rules,
  the data's compression among them. A copy in the app would follow them late.
- **Read a failed estimate as 0:** the transaction would go out with the limit this ADR means to
  correct.

## Consequences

- One more `eth_call` for each transaction a sender submits with a gas the app set, and one for
  each vote the app plans.
- The gas limit of those transactions grows on 1155 by what the node estimates, and the browser
  key's float has to cover it at the node's price. The operation still pays no fee.
- The estimate is the node's at the time of the read. The parent chain's price can move before the
  transaction is mined: the sum's unused gas still stands for that.
- A node that does not answer the read stops the send, where the transaction could have passed.
  The member reads the node's error and nothing is signed or sent.
- The float checks of a delegate's cast, of a save's revocations, of the follow and of the
  recovery compare the key's balance with sums that do not count the posting gas, and were round
  figures already. On 1155 such a check can pass a key that is short by that gas. Its node then
  refuses the transaction for lack of funds: nothing is sent.
- The app's run of a vote under its call gas still loses part of the posting gas on 1155, so it
  refuses a little before the chain would (ADR 0190, finding N-12). A vote that near its limit is
  refused, never lost.
- The sum itself is as ADR 0046 and ADR 0190 leave it, and so is the launch's fork suite, which
  runs on a fork where posting takes nothing.
