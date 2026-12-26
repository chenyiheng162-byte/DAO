import {
  useMutation,
  useMutationState,
  useQueryClient,
} from "@tanstack/react-query";
import type { Hex } from "viem";

import { txErrorMessage } from "@/components/use-tx-action";
import { useAuth } from "@/lib/use-auth";

/**
 * Passing a carried voice on, and how it goes. The query client keeps it, since
 * the voice's line may leave the page while its relays are signed, to a search,
 * a fold or another tab. Offered again there, they would be signed twice.
 */
export function usePassOn(hash: Hex, passOn: (hash: Hex) => Promise<void>) {
  const { authenticated, login } = useAuth();
  const queryClient = useQueryClient();
  const mutationKey = ["pass-on", hash];
  const { mutate } = useMutation({
    mutationKey,
    mutationFn: () => passOn(hash),
    // without a connection it fails at once, and doesn't sign later by itself
    networkMode: "always",
    onError: (error) => console.error(error),
  });
  const last = useMutationState({
    filters: { mutationKey },
    select: ({ state }) => state,
  }).at(-1);

  const start = () => {
    if (!authenticated) return login();
    // read there and not from `last`, which a second press may come before
    if (queryClient.isMutating({ mutationKey }) === 0) mutate();
  };

  return {
    start,
    isBusy: last?.status === "pending",
    /** Why the last try failed, in a sentence. */
    error: last?.status === "error" ? txErrorMessage(last.error) : null,
  };
}
