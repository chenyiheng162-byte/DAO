import {
  readItemClaims,
  type ItemClaim,
} from "@intuition-box/core/dao/activity";
import { INTUITION } from "@intuition-box/core/intuition/network";
import { useQuery } from "@tanstack/react-query";

import { indexerRequest } from "@/delegation/use-delegation-env";

const NONE: readonly ItemClaim[] = [];

/**
 * Every claim members decide something on, read once for all the feeds that
 * need them. `settled` is false while the read is pending.
 */
export function useItemClaims(enabled: boolean): {
  settled: boolean;
  claims: readonly ItemClaim[];
  error: unknown;
} {
  const query = useQuery({
    // under the graph's key, so a transaction of the visitor's refreshes it
    queryKey: ["intuition", INTUITION.key, "item-claims"],
    queryFn: () => readItemClaims(indexerRequest),
    enabled,
    staleTime: 60_000,
  });
  return {
    settled: query.isSuccess,
    claims: query.data ?? NONE,
    error: query.error,
  };
}
