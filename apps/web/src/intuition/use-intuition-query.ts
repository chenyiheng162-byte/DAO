import { useEffect } from "react";

import {
  gqlRequest,
  gqlSubscribe,
  toLiveSubscriptions,
} from "@intuition-box/core/intuition/graphql";
import { INTUITION } from "@intuition-box/core/intuition/network";
import {
  useQuery,
  useQueryClient,
  type Query,
  type QueryKey,
  type UseQueryOptions,
} from "@tanstack/react-query";

/** How the key of an indexer read starts, to find in the cache what others have read. */
export const intuitionKey = (...key: QueryKey): QueryKey => [
  "intuition",
  INTUITION.key,
  ...key,
];

/** Whether a part of the page besides the one that asks reads it too, and so keeps it live. */
const isKeptLive = ({ observers }: Pick<Query, "observers">) =>
  // one that waits, as the command menu does while it is closed, keeps nothing live
  observers.filter(({ options }) => options.enabled !== false).length > 1;

/**
 * react-query wrapper around gqlRequest.
 * `live`: after the first load, keep the data current with GraphQL
 * subscriptions (browser only), so changes made by anyone show up. Another
 * part of the page that needs it then has it, and doesn't ask again.
 * `isOwn`: what the visitor's wallet holds is in it, and a stake is planned
 * from that. It is read again for each part that needs it, since a live
 * update can be lost.
 */
export function useIntuitionQuery<TData, TVars = Record<string, unknown>>(
  key: QueryKey,
  query: string,
  variables?: TVars,
  options?: Omit<UseQueryOptions<TData, Error>, "queryKey" | "queryFn"> & {
    live?: boolean;
    isOwn?: boolean;
  },
) {
  const { live, isOwn, ...queryOptions } = options ?? {};
  const queryKey = intuitionKey(...key, variables);
  const queryClient = useQueryClient();
  const enabled = queryOptions.enabled ?? true;
  const keyHash = JSON.stringify(queryKey);

  useEffect(() => {
    if (!live || !enabled || typeof window === "undefined") return;
    const parts = toLiveSubscriptions(
      query,
      (variables ?? {}) as Record<string, unknown>,
    );
    const stops = parts.map((part) =>
      gqlSubscribe<Partial<TData>>(part.query, part.variables, {
        next: (data) =>
          queryClient.setQueryData<TData>(
            queryKey,
            // only patch a full first load: before it, a partial result
            // (e.g. just the count) would break readers expecting every field
            (prev) =>
              prev === undefined ? prev : ({ ...prev, ...data } as TData),
          ),
        error: (e) => console.warn("[intuition] live update failed", e),
      }),
    );
    return () => stops.forEach((stop) => stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, enabled, keyHash, query]);

  return useQuery<TData, Error>({
    queryKey,
    queryFn: () => gqlRequest<TData, TVars>(query, variables),
    refetchOnMount: (read) => !live || !!isOwn || !isKeptLive(read),
    ...queryOptions,
  });
}
