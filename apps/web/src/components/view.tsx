import { useState, type ReactNode } from "react";

import type { Stage } from "@intuition-box/core/dao/stage";
import { Button } from "@waveso/ui/button";
import { Skeleton } from "@waveso/ui/skeleton";

import { Peek } from "./peek";
import { usePeek } from "./use-peek";
import { useView } from "./use-view";
import { ViewBar } from "./view-bar";
import { ViewBoard, type ViewBoardProps } from "./view-board";
import {
  findItems,
  groupByStage,
  type ViewItem,
  type ViewType,
} from "./view-items";
import { ViewList } from "./view-list";
import type { ViewState } from "./view-state";

export interface ViewProps<T extends ViewItem> extends Omit<
  ViewBoardProps<T>,
  "groups"
> {
  type: ViewType<T>;
  items: readonly T[];
  isLoading: boolean;
  /** The visitor's address, for what is theirs. */
  me?: string;
  /** What to say of a stage with no item, or of a view with none at all (null). */
  empty: (stage: Stage | null) => ReactNode;
  /** An item's page, by its ID, for the peek. */
  peek: (id: string) => ReactNode;
}

/**
 * The one list of a content type's items (glossary, View): by stage, as a
 * list or a board, with a search and filters kept in the address. J and K move
 * through it, and Space peeks at an item beside it.
 */
export function View<T extends ViewItem>({
  type,
  items,
  isLoading,
  me,
  empty,
  peek,
  ...layout
}: ViewProps<T>) {
  const [asked, change] = useView();
  // a stage its items don't go through, or an order it doesn't offer, as in a
  // link made by hand, reads as the default
  const view: ViewState = {
    ...asked,
    stage: asked.stage && type.stages[asked.stage] ? asked.stage : null,
    order: type.orders[asked.order] ? asked.order : "next",
  };
  const { noun } = type;
  const found = findItems(items, view, me);
  const groups = groupByStage(found, view, type);
  const isFiltered = view.q.trim() !== "" || view.mine !== null;
  const hasNone = groups.every((group) => group.items.length === 0);
  const [folded, setFolded] = useState<ReadonlySet<Stage>>(new Set());
  const fold = (stage: Stage, isFolded: boolean) =>
    setFolded((prev) => {
      const next = new Set(prev);
      if (isFolded) next.add(stage);
      else next.delete(stage);
      return next;
    });

  const order = groups
    .filter(({ stage }) => view.layout === "board" || !folded.has(stage))
    .flatMap((group) => group.items.map((item) => item.id));
  const { content, peeked, onPeek, onClose } = usePeek({
    items,
    order,
    href: layout.href,
  });
  const peeking = { peeked: peeked?.id ?? "", onPeek };

  return (
    <div className="space-y-4">
      {/* with no item at all, there is nothing to search, filter or order */}
      {(isLoading || items.length > 0) && (
        <ViewBar type={type} view={view} onChange={change} hasWallet={!!me} />
      )}
      <div ref={content}>
        {isLoading ? (
          <ViewSkeleton layout={view.layout} />
        ) : hasNone && isFiltered ? (
          <ViewNote title={`No ${noun} match`}>
            <p>Try other words, or look at everyone’s, in every stage.</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => change({ q: "", mine: null, stage: null })}
            >
              Clear the filters
            </Button>
          </ViewNote>
        ) : hasNone ? (
          empty(items.length === 0 ? null : view.stage)
        ) : view.layout === "board" ? (
          <ViewBoard groups={groups} {...layout} {...peeking} />
        ) : (
          <ViewList
            groups={groups}
            hasDescriptions={type.hasDescriptions}
            folded={folded}
            onFold={fold}
            {...layout}
            {...peeking}
          />
        )}
      </div>
      <Peek
        item={
          peeked && {
            id: peeked.id,
            title: peeked.title,
            href: layout.href(peeked),
          }
        }
        order={order}
        onPeek={onPeek}
        onClose={onClose}
      >
        {peek}
      </Peek>
    </div>
  );
}

export interface ViewNoteProps {
  title: string;
  children: ReactNode;
}

/** What a view says when it has no item to show. */
export function ViewNote({ title, children }: ViewNoteProps) {
  return (
    <div className="rounded-lg border border-dashed border-edge px-6 py-14 text-center">
      <p className="text-lg font-semibold text-contrast">{title}</p>
      <div className="mt-1 text-sm text-muted">{children}</div>
    </div>
  );
}

/** The view's shape while its items are read. */
function ViewSkeleton({ layout }: { layout: "list" | "board" }) {
  if (layout === "board")
    return (
      <div className="flex gap-3 overflow-hidden">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-72 min-w-64 flex-1 rounded-lg" />
        ))}
      </div>
    );
  return (
    <div className="space-y-2">
      <Skeleton className="h-10 rounded-md" />
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-9 rounded-md" />
      ))}
    </div>
  );
}
