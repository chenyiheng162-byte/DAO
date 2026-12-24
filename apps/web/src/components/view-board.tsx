import { Badge } from "@waveso/ui/badge";
import {
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemHeader,
} from "@waveso/ui/item";

import { StageIcon } from "./stage-icon";
import type { ViewItem } from "./view-items";
import { ViewLink } from "./view-link";
import type { PeekingProps, ViewLayoutProps } from "./view-list";

export interface ViewBoardProps<T extends ViewItem> extends ViewLayoutProps<T> {
  /** An item's own picture; without one its card starts with the title. */
  cover?: (item: T) => string | undefined;
}

/**
 * A view as a board: a column for each stage, from proposed to ended, and a
 * card for each item. Narrower than its columns, it scrolls sideways. A
 * column on its own has the page's width, and lays its cards side by side.
 */
export function ViewBoard<T extends ViewItem>({
  groups,
  href,
  properties,
  media,
  stageAction,
  cover,
  peeked,
  onPeek,
}: ViewBoardProps<T> & PeekingProps) {
  return (
    // out to the page's edges, so a card scrolls off the screen and not off a line in it;
    // the peek covers its end, so it scrolls that much further while one is open
    <div
      data-peeking={peeked ? "" : undefined}
      className="relative -mx-4 flex snap-x scroll-px-4 items-start gap-3 overflow-x-auto px-4 pb-4 data-peeking:scroll-pr-132 data-peeking:after:absolute data-peeking:after:left-full data-peeking:after:h-px data-peeking:after:w-132"
    >
      {groups.map((group) => (
        <section
          key={group.stage}
          aria-label={group.label}
          // its cards lay out by the column's width, not the page's
          className="@container flex min-w-64 flex-1 snap-start flex-col gap-2 rounded-lg bg-secondary/50 p-2"
        >
          <div className="flex min-h-8 flex-wrap items-center gap-2">
            <div className="flex flex-1 items-center gap-2 pl-1.5">
              <StageIcon stage={group.stage} />
              <h2 className="text-sm font-medium text-contrast">
                {group.label}{" "}
                <span className="font-normal text-muted tabular-nums">
                  {group.items.length}
                </span>
              </h2>
            </div>
            {/* on a line of its own in a column too narrow for the name and it */}
            <div className="flex *:grow empty:hidden @max-xs:w-full">
              {stageAction?.(group)}
            </div>
          </div>
          {group.items.length === 0 ? (
            <p className="px-1.5 pb-2 text-sm text-muted">None right now.</p>
          ) : (
            <ul className="grid gap-2 @2xl:grid-cols-2 @5xl:grid-cols-3">
              {group.items.map((item) => {
                const image = cover?.(item);
                return (
                  <ViewLink
                    key={item.id}
                    item={item}
                    href={href(item)}
                    peeked={peeked}
                    onPeek={onPeek}
                    variant="outline"
                    className="bg-surface"
                  >
                    {image && (
                      <ItemHeader>
                        <img
                          src={image}
                          alt=""
                          loading="lazy"
                          className="aspect-video w-full rounded-sm object-cover"
                        />
                      </ItemHeader>
                    )}
                    <ItemContent className="gap-1">
                      <span className="flex items-center gap-2 leading-snug font-medium text-contrast">
                        {media?.(item)}
                        <span
                          className={`min-w-0 ${item.isTitleData ? "font-mono" : ""}`}
                        >
                          {item.title}
                        </span>
                        {item.tag && (
                          <Badge variant="outline">{item.tag}</Badge>
                        )}
                      </span>
                      {item.description && (
                        <ItemDescription>{item.description}</ItemDescription>
                      )}
                    </ItemContent>
                    <ItemFooter className="flex-wrap justify-start gap-x-3 gap-y-1 text-xs text-muted">
                      {properties(item)}
                    </ItemFooter>
                  </ViewLink>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
