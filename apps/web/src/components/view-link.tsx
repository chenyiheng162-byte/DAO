import type { MouseEvent, ReactNode } from "react";
import { Link } from "react-router";

import { Button } from "@waveso/ui/button";
import { Item, type ItemProps } from "@waveso/ui/item";
import { Kbd } from "@waveso/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@waveso/ui/tooltip";
import { PanelRightOpen } from "lucide-react";

import { cn } from "@/lib/misc";

import { viewItem } from "./use-view-keys";
import type { ViewItem } from "./view-items";

export interface ViewLinkProps {
  item: Pick<ViewItem, "id" | "title">;
  /** Its page. */
  href: string;
  /** The item in the peek, by ID; empty while it is closed. */
  peeked: string;
  onPeek: (id: string) => void;
  variant?: ItemProps["variant"];
  className?: string;
  children: ReactNode;
}

/**
 * An item in a view: a link to its page, and a button to peek at it, which
 * shows where one points. While the peek is open a click moves it there, and
 * a second one goes to the page. ⌥ (Alt) and a click peek from anywhere.
 */
export function ViewLink({
  item,
  href,
  peeked,
  onPeek,
  variant,
  className,
  children,
}: ViewLinkProps) {
  const isPeeked = item.id === peeked;
  const handleClick = (e: MouseEvent) => {
    // a new tab, or a new window
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (!e.altKey && (!peeked || isPeeked)) return;
    e.preventDefault();
    onPeek(item.id);
  };
  return (
    <li
      {...viewItem(item.id)}
      className="group/view-item @container relative scroll-my-4"
    >
      <Item
        size="xs"
        variant={variant}
        render={
          <Link
            to={href}
            onClick={handleClick}
            aria-current={isPeeked ? "true" : undefined}
          />
        }
        // from the button too, which is over it and not in it
        className={cn(
          className,
          "group-hover/view-item:bg-highlighted aria-[current=true]:bg-highlighted",
        )}
      >
        {children}
      </Item>
      <Tooltip>
        <TooltipTrigger>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={`Peek at ${item.title}`}
            aria-expanded={isPeeked}
            onClick={() => onPeek(item.id)}
            className="absolute top-1.5 right-2 opacity-0 group-hover/view-item:opacity-100 focus-visible:opacity-100 pointer-coarse:hidden"
          >
            <PanelRightOpen aria-hidden className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          Peek <Kbd>Space</Kbd>
        </TooltipContent>
      </Tooltip>
    </li>
  );
}
