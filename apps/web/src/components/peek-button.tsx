import { Button } from "@waveso/ui/button";
import { Kbd } from "@waveso/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@waveso/ui/tooltip";
import { PanelRightOpen } from "lucide-react";

import { useViewPeek } from "./view-peek-context";

export interface PeekButtonProps {
  id: string;
  /** What it peeks at, by its name. */
  title: string;
}

/** The button at the end of a row that peeks at it, which shows where one points. Out of a view there is none. */
export function PeekButton({ id, title }: PeekButtonProps) {
  const peek = useViewPeek();
  if (!peek) return null;
  return (
    <Tooltip>
      <TooltipTrigger>
        <Button
          variant="ghost"
          size="icon-xs"
          data-view-peek=""
          aria-label={`Peek at ${title}`}
          aria-expanded={peek.peeked === id}
          onClick={() => peek.onPeek(id)}
          className="absolute top-2 right-2 opacity-0 group-hover/view-item:opacity-100 focus-visible:opacity-100 pointer-coarse:hidden"
        >
          <PanelRightOpen aria-hidden className="size-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        Peek <Kbd>Space</Kbd>
      </TooltipContent>
    </Tooltip>
  );
}
