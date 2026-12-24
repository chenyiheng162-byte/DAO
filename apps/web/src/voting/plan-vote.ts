import { formatEther, type Hex } from "viem";

import { fmtTrust, parseAmount } from "@/components/amount";

import type { OpLine } from "./pending-operations-panel";
import { ClaimPosition, type ClaimSide, type VoteItem } from "./types";

/**
 * What a vote sends, as plain functions: the withdrawals and the deposits that
 * take what someone holds on a list of claims to the vote the form shows.
 */

/** A vote on a list of claims, as the form shows it. */
export interface Vote {
  /** What to hold on the list in all, in TRUST, as typed. */
  total: string;
  /** Each claim's share of it, by its term ID, from -100 (AGAINST) to 100 (FOR). */
  split: Record<string, number>;
}

/** The vote someone holds. */
export interface HeldVote extends Vote {
  /** Changes with the shares held, and not with what they are worth. */
  key: string;
}

export type VoteNoteKind = "withdraw" | "flip" | "add" | "too-small";

export interface VotePlan {
  /** Sent first: they free the funds, and clear the old side of a flip. */
  redeems: Array<{
    termId: Hex;
    shares: bigint | "max";
    /** What those shares are worth, in wei. */
    assets: bigint;
    label: string;
    line: Omit<OpLine, "label">;
  }>;
  deposits: Array<{
    termId: Hex;
    side: ClaimSide;
    assets: bigint;
    label: string;
    line: Omit<OpLine, "label">;
  }>;
  withdrawals: number;
  flips: number;
  /** The stakes MultiVault would refuse, by claim. One holds back the whole vote. */
  tooSmall: Array<{ id: string; isHeld: boolean }>;
  /** The smallest total with which it would refuse none, in wei. */
  needed: bigint;
  /** Shares are set, of a total that can't be read: nothing is sent. */
  isAmountMissing: boolean;
  /** What happens to each claim, by its term ID. */
  notes: Record<string, { text: string; kind: VoteNoteKind }>;
}

/** The total a vote starts at while nothing is staked, in TRUST. */
const FIRST_TOTAL = 0.01;

/** The whole parts a total is shared in: fine enough for the smallest stake beside the largest. */
const PARTS = 1_000_000_000n;
const partsOf = (share: number) => BigInt(Math.round(Math.abs(share) * 1e7));

const divideUp = (a: bigint, b: bigint) => (a + b - 1n) / b;
/** Up to the 4 decimals `fmtTrust` shows. */
const roundUp = (wei: bigint) => divideUp(wei, 10n ** 14n) * 10n ** 14n;

/** The vote someone holds on these claims, as the form shows it. */
export function heldVote(items: readonly VoteItem[]): HeldVote {
  const held = items.flatMap(
    ({ id, userPosition, userShares, positionDirection }) => {
      const worth = Number(formatEther(BigInt(userPosition ?? "0")));
      if (!worth) return [];
      const isAgainst = positionDirection === ClaimPosition.claimAgainst;
      return [{ id, stake: isAgainst ? -worth : worth, shares: userShares }];
    },
  );
  const staked = held.reduce((sum, { stake }) => sum + Math.abs(stake), 0);
  // 6 decimals, to be read in the field
  const total = Number(staked.toFixed(6)) || FIRST_TOTAL;
  const split: Vote["split"] = {};
  for (const { id, stake } of held) split[id] = (stake / total) * 100;
  return {
    total: String(total),
    split,
    key: held
      .map(({ id, stake, shares }) => `${id}${stake > 0 ? "+" : "-"}${shares}`)
      .join(),
  };
}

/** One claim's part in a vote. */
interface Stake {
  /** What is held on the side voted for, which only the difference is added to. */
  kept: bigint;
  parts: bigint;
  /** A difference this small is nobody's choice. */
  noise: bigint;
}

const addedBy = ({ kept, parts }: Stake, total: bigint) =>
  (total * parts) / PARTS - kept;

/** Whether what it adds is under what MultiVault takes at once. */
const isRefused = (stake: Stake, total: bigint, minDeposit: bigint) => {
  const added = addedBy(stake, total);
  return added > stake.noise && added < minDeposit;
};

/** The smallest total, from this one up, with which none of the stakes is refused. */
function neededTotal(stakes: Stake[], from: bigint, minDeposit: bigint) {
  let total = from;
  // raising it for one can turn what another withdrew into too small a stake;
  // each turn settles one of them for good
  for (;;) {
    const refused = stakes.filter((s) => isRefused(s, total, minDeposit));
    if (refused.length === 0) return total;
    for (const { kept, parts } of refused) {
      const enough = roundUp(divideUp((kept + minDeposit) * PARTS, parts));
      if (enough > total) total = enough;
    }
  }
}

export interface PlanVoteOptions {
  items: readonly VoteItem[];
  vote: Vote;
  /** The held vote the form opened on, while it shows one's own. */
  from?: Vote;
  /** The least MultiVault takes at once, in wei. */
  minDeposit: bigint;
}

/**
 * Compares each claim's share of the total with what is held on it.
 *
 *  - no share, with a stake held → withdraws it all
 *  - the side held, lower        → withdraws the difference
 *  - the side held, higher       → stakes the difference
 *  - the other side, a flip      → withdraws it all, then stakes the share,
 *    since MultiVault forbids holding both sides at once
 *
 * A vote is sent as it is shown, or not at all (ADRs 0052, 0175). Shares of a
 * total that can't be read send nothing, and never read as a withdrawal; one
 * stake under the minimum holds back the others.
 *
 * Someone's own vote opens on what they hold, so a claim left as it was is
 * left alone, whatever its price did since, and any other difference is
 * theirs, down to a thousandth of the stake. Without `from` the vote was never
 * quite what is held, and 2% covers what a fee or a price moves by itself.
 */
export function planVote({
  items,
  vote,
  from,
  minDeposit,
}: PlanVoteOptions): VotePlan {
  const { wei: total, problem } = parseAmount(vote.total);
  const plan: VotePlan = {
    redeems: [],
    deposits: [],
    withdrawals: 0,
    flips: 0,
    tooSmall: [],
    needed: 0n,
    isAmountMissing:
      !!problem && Object.values(vote.split).some((share) => share !== 0),
    notes: {},
  };
  if (plan.isAmountMissing) return plan;

  const stakes: Stake[] = [];
  for (const item of items) {
    const { id, subject: label } = item;
    const share = vote.split[id] ?? 0;
    const parts = partsOf(share);
    const target = (total * parts) / PARTS;
    const side =
      target === 0n
        ? null
        : share > 0
          ? ClaimPosition.claimFor
          : ClaimPosition.claimAgainst;
    const current = BigInt(item.userPosition ?? "0");
    const shares = BigInt(item.userShares ?? "0");
    const heldSide = shares > 0n ? (item.positionDirection ?? null) : null;
    const termOf = (of: ClaimSide) =>
      of === ClaimPosition.claimAgainst ? item.counterTermId : id;

    const isFlip = !!heldSide && !!side && heldSide !== side;
    const kept = isFlip ? 0n : current;
    const stake: Stake = { kept, parts, noise: kept / (from ? 1000n : 50n) };
    if (side) stakes.push(stake);

    const isAsHeld = vote.total === from?.total && share === from.split[id];
    if (heldSide && isAsHeld) continue;

    if (!side) {
      if (!heldSide) continue;
      const held = heldSide.toUpperCase();
      plan.redeems.push({
        termId: termOf(heldSide),
        shares: "max",
        assets: current,
        label,
        line: {
          kind: "withdraw",
          text: `withdraw all ${held} (${fmtTrust(current)})`,
        },
      });
      plan.withdrawals++;
      plan.notes[id] = {
        kind: "withdraw",
        text: `Pending withdrawal: your whole ${held} position (${fmtTrust(current)})`,
      };
      continue;
    }

    const to = side.toUpperCase();
    const added = addedBy(stake, total);
    if (isRefused(stake, total, minDeposit)) {
      plan.tooSmall.push({ id, isHeld: !!heldSide });
      plan.notes[id] = {
        kind: "too-small",
        text: `${kept ? "Adds less than" : "Under"} the ${fmtTrust(minDeposit)} minimum`,
      };
    } else if (isFlip) {
      const was = heldSide.toUpperCase();
      plan.redeems.push({
        termId: termOf(heldSide),
        shares: "max",
        assets: current,
        label,
        line: {
          kind: "flip",
          text: `withdraw all ${was} (${fmtTrust(current)}) to flip`,
        },
      });
      plan.deposits.push({
        termId: termOf(side),
        side,
        assets: target,
        label,
        line: { kind: "flip", text: `stake ${fmtTrust(target)} ${to} to flip` },
      });
      plan.flips++;
      plan.notes[id] = {
        kind: "flip",
        text: `Pending flip: withdraw ${fmtTrust(current)} ${was}, then stake ${fmtTrust(target)} ${to}`,
      };
    } else if (added > 0n && added >= minDeposit) {
      plan.deposits.push({
        termId: termOf(side),
        side,
        assets: added,
        label,
        line: {
          kind: "add",
          text: `${heldSide ? "add" : "stake"} ${fmtTrust(added)} ${to}`,
        },
      });
      plan.notes[id] = {
        kind: "add",
        text: heldSide
          ? `Adding ${fmtTrust(added)} ${to} (total ${fmtTrust(target)})`
          : `Staking ${fmtTrust(added)} ${to}`,
      };
    } else if (-added > stake.noise) {
      plan.redeems.push({
        termId: termOf(side),
        // the same part of the shares as of what they are worth
        shares: (shares * -added) / current,
        assets: -added,
        label,
        line: {
          kind: "withdraw",
          text: `withdraw ${fmtTrust(-added)} of ${fmtTrust(current)} ${to}`,
        },
      });
      plan.withdrawals++;
      plan.notes[id] = {
        kind: "withdraw",
        text: `Pending withdrawal: ${fmtTrust(-added)} of your ${fmtTrust(current)} ${to} position`,
      };
    }
  }

  if (plan.tooSmall.length > 0)
    plan.needed = neededTotal(stakes, total, minDeposit);
  return plan;
}
