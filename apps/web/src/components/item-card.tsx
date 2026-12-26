import type { ReactNode } from "react";

import { Badge } from "@waveso/ui/badge";
import {
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemHeader,
} from "@waveso/ui/item";

import type { RowItem } from "./item-row";
import { ViewLink } from "./view-link";

export interface ItemCardProps {
  item: RowItem;
  /** Its page. */
  href: string;
  /** What stands before its title, a person's face. */
  media?: ReactNode;
  /** What tells it from another of the same name, under its title: a person's address. */
  subtitle?: string;
  /** Its own picture; without one the card starts with the title. */
  cover?: string;
  /** What there is to say of it, in place of its description. */
  body?: ReactNode;
  /** What is shown of it at its foot. */
  children: ReactNode;
}

/** An item of a view as a card, on a board or among cards. */
export function ItemCard({
  item,
  href,
  media,
  subtitle,
  cover,
  body,
  children,
}: ItemCardProps) {
  return (
    <ViewLink
      item={item}
      href={href}
      variant="outline"
      // as tall as the ones beside it, with its foot at the bottom
      className="h-full flex-col flex-nowrap items-stretch bg-surface"
    >
      {cover && (
        <ItemHeader className="basis-auto">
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
          <span className="min-w-0">
            <span className={item.isTitleData ? "font-mono" : undefined}>
              {item.title}
            </span>
            {subtitle && (
              <span className="block font-mono text-xs font-normal text-subtle">
                {subtitle}
              </span>
            )}
          </span>
          {item.tag && <Badge variant="outline">{item.tag}</Badge>}
        </span>
        {body ??
          (item.description && (
            <ItemDescription>{item.description}</ItemDescription>
          ))}
      </ItemContent>
      <ItemFooter className="basis-auto flex-wrap justify-start gap-x-3 gap-y-1 text-xs text-muted">
        {children}
      </ItemFooter>
    </ViewLink>
  );
}
