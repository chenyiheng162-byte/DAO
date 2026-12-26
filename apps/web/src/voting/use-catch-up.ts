import {
  useMutation,
  useMutationState,
  useQueryClient,
} from "@tanstack/react-query";
import type { Hex } from "viem";

import { refreshAfterTx } from "@/intuition/indexer";
import { useMultivault } from "@/intuition/multivault";

/** A transaction that changes what a wallet holds. */
export interface SentStake {
  hash: Hex;
  /** The wallet that sent it: another account has nothing to wait for. */
  by: string;
  /** The terms it stakes on, or redeems from. */
  termIds: Hex[];
}

const SENT_STAKE = ["sent-stake"];

/**
 * What a wallet has sent and the page doesn't show yet. The page shows what the
 * indexer has, a few seconds after the chain, and longer when the indexer is
 * slow or can't be reached. Until then what it says is held is old, and the
 * same stake would be offered again. The query client keeps it, so it holds on
 * every page that shows the claim, and after leaving the one it was sent from.
 */
export function useCatchUp(account: string | undefined) {
  const queryClient = useQueryClient();
  const { settle } = useMultivault();

  const { mutate: follow } = useMutation({
    mutationKey: SENT_STAKE,
    // pending until the page has read what it changed, or it can't land any more
    mutationFn: async ({ hash }: SentStake) => {
      const outcome = await settle(hash);
      if (outcome.kind === "landed")
        await refreshAfterTx(queryClient, [outcome.hash], Infinity);
    },
  });

  const sent = useMutationState({
    filters: { mutationKey: SENT_STAKE, status: "pending" },
    // only `follow` has this key
    select: ({ state }) => state.variables as SentStake,
  });
  const behind: ReadonlySet<string> = new Set(
    sent.flatMap(({ by, termIds }) => (by === account ? termIds : [])),
  );

  return {
    /** The terms it changes the stake on, which the page still shows as it was. */
    behind,
    /** Call it as soon as something is sent. */
    follow,
  };
}
