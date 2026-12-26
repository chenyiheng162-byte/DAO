import type { ReactNode } from "react";

import { Badge } from "@waveso/ui/badge";
import {
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemHeader,
} from "@waveso/ui/item";

import type { ViewItem } from "./view-items";
import { ViewLink } from "./view-link";

export interface ItemCardProps {
  item: ViewItem;
  /** Its page. */
  href: string;
  /** What stands before its title, a person's face. */
  media?: ReactNode;
  /** Its own picture; without one the card starts with the title. */
  cover?: string;
  /** What is shown of it under its title. */
  children: ReactNode;
}

/** An item of a content type on a board. */
export function ItemCard({
  item,
  href,
  media,
  cover,
  children,
}: ItemCardProps) {
  return (
    <ViewLink item={item} href={href} variant="outline" className="bg-surface">
      {cover && (
        <ItemHeader>
          <img
            src={cover}
            alt=""
            loading="lazy"
            className="aspect-video w-full rounded-sm object-cover"
          />
        </ItemHeader>
      )}
      <ItemContent className="gap-1">
        <span className="flex items-center gap-2 leading-snug font-medium text-contrast">
          {media}
          <span className={`min-w-0 ${item.isTitleData ? "font-mono" : ""}`}>
            {item.title}
          </span>
          {item.tag && <Badge variant="outline">{item.tag}</Badge>}
        </span>
        {item.description && (
          <ItemDescription>{item.description}</ItemDescription>
        )}
      </ItemContent>
      <ItemFooter className="flex-wrap justify-start gap-x-3 gap-y-1 text-xs text-muted">
        {children}
      </ItemFooter>
    </ViewLink>
  );
}
