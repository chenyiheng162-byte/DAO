import type { ReactNode } from "react";

import { Badge } from "@waveso/ui/badge";
import {
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@waveso/ui/item";

import { RowEnd } from "./row-end";
import { StageIcon } from "./stage-icon";
import type { ViewItem } from "./view-items";
import { ViewLink } from "./view-link";

/** What a row says of an item. Its stage only shows without a face or an icon of its own. */
export type RowItem = Pick<ViewItem, "id" | "title" | "isTitleData" | "tag"> &
  Partial<Pick<ViewItem, "description" | "stage">>;

export interface ItemRowProps {
  item: RowItem;
  /** Its page. */
  href: string;
  /** What stands before its title, a person's face; its stage's circle by default. */
  media?: ReactNode;
  /** Whether it says what it is, under its title. */
  hasDescription?: boolean;
  /** What is shown of it beside its title. */
  children: ReactNode;
}

/** An item of a content type in a list. */
export function ItemRow({
  item,
  href,
  media,
  hasDescription = false,
  children,
}: ItemRowProps) {
  return (
    <ViewLink item={item} href={href}>
      <ItemMedia className="size-5">
        {media ?? (item.stage && <StageIcon stage={item.stage} />)}
      </ItemMedia>
      <ItemContent>
        <ItemTitle
          title={item.title}
          className={item.isTitleData ? "font-mono" : undefined}
        >
          {item.title}
          {item.tag && (
            <Badge variant="outline" className="font-sans">
              {item.tag}
            </Badge>
          )}
        </ItemTitle>
        {hasDescription && item.description && (
          <ItemDescription className="@2xl:line-clamp-1">
            {item.description}
          </ItemDescription>
        )}
      </ItemContent>
      <RowEnd>{children}</RowEnd>
    </ViewLink>
  );
}
