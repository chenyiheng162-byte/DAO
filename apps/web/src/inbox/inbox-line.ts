import type { InboxItem, InboxLine } from "@intuition-box/core/dao/inbox";

import { isSame } from "@/components/view-items";
import { claimHref } from "@/dao/claim-words";

/** The inbox's own page. */
export const INBOX_PATH = "/inbox";

/** Where a line leads: the page of its item, at the part its news is about. */
export function lineHref({ item, news }: InboxLine): string {
  switch (item.kind) {
    case "quest":
      if (news.kind === "ended") return `/quests/${item.id}#results`;
      return ["opened", "voted-for-you", "delegates-vote", "last-day"].includes(
        news.kind,
      )
        ? `/quests/${item.id}#entries`
        : `/quests/${item.id}`;
    case "entry":
      return `/quests/${item.questId}#entries`;
    case "member":
      return `/members/${item.id}#membership`;
    case "voice":
      return "/profile?tab=voices";
    default:
      return claimHref(item.kind, item.id);
  }
}

/** Whether an address of the app is the page a line leads to, whatever the part of it. */
export function leadsTo(
  line: InboxLine,
  { pathname, search }: { pathname: string; search: string },
): boolean {
  const { pathname: path, searchParams } = new URL(
    lineHref(line),
    "https://dao",
  );
  const here = new URLSearchParams(search);
  return (
    path.toLowerCase() === pathname.toLowerCase() &&
    [...searchParams].every(([name, value]) => here.get(name) === value)
  );
}

/** What the sentences are told with. */
export interface InboxWords {
  /** The visitor, by address. */
  me: string;
  /** Someone's name, or their short address. */
  nameOf: (address: string) => string;
  /** A quest's name, by its ID. */
  questOf: (id: string) => string | undefined;
}

/** Whether a line is about someone else, by whom it is then titled. */
export const isPerson = ({ kind, id }: InboxItem, me: string) =>
  kind === "voice" || (kind === "member" && !isSame(id, me));

/** What a line is about. */
export const titleOf = (item: InboxItem, { me, nameOf }: InboxWords): string =>
  isPerson(item, me)
    ? nameOf(item.id)
    : item.kind === "member"
      ? "Your membership"
      : item.title;
