import { DEFAULT_WINNERS, META } from "./constants";

/** What of a quest's claim says how many entries share its reward. */
export interface WinnersClaim {
  creator_id: string;
  created_at: string;
  predicate: { label: string | null } | null;
  object: { label: string | null } | null;
}

/** "10" → 10; null for anything but a whole number above 0. */
export function parseWinners(label: string | null | undefined): number | null {
  if (!label || !/^[1-9]\d{0,3}$/.test(label)) return null;
  return Number(label);
}

/**
 * How many entries share a quest's reward, from its claims (ADR 0180), or
 * null while no admin has said.
 *
 * Only an admin's claim made before the quest ends counts, and the first one
 * made wins, so nothing claimed later moves a result.
 */
export function claimedWinners(
  claims: readonly WinnersClaim[] | null | undefined,
  { admins, end }: { admins: readonly string[]; end: Date | null | undefined },
): number | null {
  const isAdmin = new Set(admins.map((a) => a.toLowerCase()));
  const [first] = (claims ?? [])
    .flatMap((c) => {
      const winners = parseWinners(c.object?.label);
      const at = Date.parse(c.created_at);
      return c.predicate?.label === META.winners &&
        winners !== null &&
        isAdmin.has(c.creator_id.toLowerCase()) &&
        (!end || at <= end.getTime())
        ? [{ winners, at }]
        : [];
    })
    // two in the same block: the smaller number, so every reader agrees
    .sort((a, b) => a.at - b.at || a.winners - b.winners);
  return first?.winners ?? null;
}

/** `claimedWinners`, and the usual three when no admin has said. */
export const winnersCount = (
  ...args: Parameters<typeof claimedWinners>
): number => claimedWinners(...args) ?? DEFAULT_WINNERS;
