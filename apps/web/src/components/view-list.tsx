import { Fragment, type ReactNode } from "react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@waveso/ui/collapsible";
import { ChevronRight } from "lucide-react";

import type { ViewEntry, ViewGroup } from "./view-groups";

export interface ViewListProps<T extends ViewEntry> {
  groups: readonly ViewGroup<T>[];
  /** The groups that are folded, by ID. */
  folded: ReadonlySet<string>;
  onFold: (group: string, isFolded: boolean) => void;
  /** Under a title of its own on the page, whose groups' names come a level lower. */
  isSection?: boolean;
  /** An item's row. */
  children: (item: T) => ReactNode;
}

/** A view as a list, as in Linear: a compact row for each item, under the bar of its group, which folds. */
export function ViewList<T extends ViewEntry>({
  groups,
  folded,
  onFold,
  isSection = false,
  children,
}: ViewListProps<T>) {
  const Name = isSection ? "h3" : "h2";
  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <Collapsible
          key={group.id}
          open={!folded.has(group.id)}
          onOpenChange={(isOpen) => onFold(group.id, !isOpen)}
        >
          <div className="flex items-center gap-2 rounded-md bg-secondary/50 pr-1.5">
            <Name className="min-w-0 flex-1">
              <CollapsibleTrigger className="group/bar flex h-10 w-full items-center gap-2 rounded-md px-3 text-sm font-medium text-contrast focus-visible:ring-3 focus-visible:ring-focus/50 focus-visible:outline-hidden">
                <ChevronRight
                  aria-hidden
                  className="size-4 shrink-0 text-muted transition-transform duration-(--duration-sm) group-data-panel-open/bar:rotate-90"
                />
                {group.icon}
                <span className="truncate">{group.label}</span>
                <span className="font-normal text-muted tabular-nums">
                  {group.items.length}
                </span>
              </CollapsibleTrigger>
            </Name>
            {group.summary && (
              <span className="shrink-0 pr-1.5 text-xs text-muted tabular-nums">
                {group.summary}
              </span>
            )}
            {group.action}
          </div>
          <CollapsibleContent>
            <ul className="py-1">
              {group.items.map((item) => (
                <Fragment key={item.id}>{children(item)}</Fragment>
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      ))}
    </div>
  );
}
