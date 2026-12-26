import { useEffect } from "react";

import type { InboxItem, InboxLine } from "@intuition-box/core/dao/inbox";
import { Button } from "@waveso/ui/button";
import { Skeleton } from "@waveso/ui/skeleton";

import { PageHeader } from "@/components/page-header";
import { Peek } from "@/components/peek";
import { usePeek } from "@/components/use-peek";
import { ViewNote } from "@/components/view";
import { isSame } from "@/components/view-items";
import { ViewPeekContext } from "@/components/view-peek-context";
import { PageOf } from "@/dao/page-of";
import type { PageRef } from "@/dao/page-ref";
import { useAuth } from "@/lib/use-auth";
import { useNow } from "@/lib/use-now";
import { useAccountNames } from "@/members/use-account-names";
import { useQuestMembers } from "@/quests/standings";

import { useInbox } from "./inbox-context";
import { lineHref, titleOf, type InboxWords } from "./inbox-line";
import { InboxRow } from "./inbox-row";

export interface InboxPageProps {
  userAddress?: string;
}

/** What happened to what is the visitor's, one line per item, the newest first (glossary, Inbox). */
export function InboxPage({ userAddress }: InboxPageProps) {
  const { wallet, lines, error, unread, markRead } = useInbox();
  const { ready, authenticated, login } = useAuth();
  return (
    <div className="w-full py-6">
      <PageHeader
        title="Inbox"
        aside={
          unread > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => markRead(lines ?? [])}
            >
              Mark all as read
            </Button>
          )
        }
      >
        What happened to what is yours, and what you can still do about it.
      </PageHeader>
      <div className="mt-6">
        {/* a wallet known from the last visit is shown while it reconnects */}
        {!wallet || (ready && !authenticated) ? (
          <ViewNote title="Connect your wallet">
            <p>
              Your inbox is about what your wallet proposed, backed and voted
              on.
            </p>
            <Button className="mt-4" onClick={login}>
              Connect wallet
            </Button>
          </ViewNote>
        ) : error ? (
          <ViewNote title="Your inbox couldn’t be loaded">
            Check your connection and refresh the page.
          </ViewNote>
        ) : !lines ? (
          <InboxSkeleton />
        ) : lines.length === 0 ? (
          <ViewNote title="Nothing new">
            When a quest you vote on opens or ends, a delegate votes for you, or
            someone backs what you proposed, it shows here for a month.
          </ViewNote>
        ) : (
          <InboxList me={wallet} lines={lines} userAddress={userAddress} />
        )}
      </div>
    </div>
  );
}

/** Everyone a line names. */
const peopleIn = ({ item, news }: InboxLine): Array<string | null> => [
  item.kind === "member" || item.kind === "voice" ? item.id : null,
  "by" in news ? news.by : null,
  "from" in news ? news.from : null,
  ...("people" in news ? news.people.slice(0, 2) : []),
  ...("delegates" in news ? news.delegates.slice(0, 2) : []),
];

interface InboxListProps {
  me: string;
  lines: readonly InboxLine[];
  userAddress?: string;
}

function InboxList({ me, lines, userAddress }: InboxListProps) {
  const { quests, isUnread, markRead } = useInbox();
  const { nameOf } = useAccountNames(lines.flatMap(peopleIn));
  const { members } = useQuestMembers();
  const now = useNow(60_000);
  const order = lines.map((line) => line.id);
  const { content, peeked, onPeek, onClose } = usePeek({
    items: lines,
    order,
    href: lineHref,
  });
  useEffect(() => {
    if (peeked && isUnread(peeked)) markRead([peeked]);
  }, [peeked, isUnread, markRead]);

  const words: InboxWords = {
    me,
    nameOf,
    questOf: (id) => quests.find((quest) => isSame(quest.id, id))?.title,
  };
  return (
    <div ref={content}>
      <ViewPeekContext value={{ peeked: peeked?.id ?? "", onPeek }}>
        <ul className="-mx-3">
          {lines.map((line) => (
            <InboxRow
              key={line.id}
              line={line}
              words={words}
              isUnread={isUnread(line)}
              isMember={(address) => members.some((m) => m === address)}
              now={now}
            />
          ))}
        </ul>
      </ViewPeekContext>
      <Peek
        item={
          peeked && {
            id: peeked.id,
            title: titleOf(peeked.item, words),
            href: lineHref(peeked),
          }
        }
        order={order}
        onPeek={onPeek}
        onClose={onClose}
      >
        {(id) => {
          const line = lines.find((l) => l.id === id);
          return (
            line && <PageOf {...pageOf(line.item)} userAddress={userAddress} />
          );
        }}
      </Peek>
    </div>
  );
}

/** What has the page a line is about, for the peek: an entry is on its quest's. */
function pageOf({ kind, id, questId }: InboxItem): PageRef {
  switch (kind) {
    case "quest":
    case "value":
    case "budgetLine":
      return { kind, id };
    case "entry":
      return { kind: "quest", id: questId ?? "" };
    default:
      return { kind: "person", id };
  }
}

/** The inbox's shape while it is read. */
function InboxSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Reading your inbox">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3 pl-3">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-48 max-w-full rounded-sm" />
            <Skeleton className="h-4 w-80 max-w-full rounded-sm" />
          </div>
        </div>
      ))}
    </div>
  );
}
