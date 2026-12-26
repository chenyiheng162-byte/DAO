import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";

import { useRestingParam } from "@/lib/use-resting-param";

import { linkOf, showItem, useViewKeys } from "./use-view-keys";
import { isSame } from "./view-items";

export interface PeekOptions<T extends { id: string }> {
  items: readonly T[];
  /** The ones shown, by ID, in their order: J and K go through them. */
  order: readonly string[];
  /** Where an item opens. */
  href: (item: T) => string;
}

/**
 * What a list peeks at (glossary, Peek), kept in the address, and the keys
 * that move through both. `content` is the list, whose items carry their ID
 * (`viewItem`); the rest goes to its links and to the `Peek` beside it.
 */
export function usePeek<T extends { id: string }>({
  items,
  order,
  href,
}: PeekOptions<T>) {
  const content = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [asksFor, onPeek] = useRestingParam("peek");
  const peeked = items.find((item) => isSame(item.id, asksFor));
  const peekedId = peeked?.id ?? "";
  useEffect(() => {
    if (peekedId) showItem(content.current, peekedId);
  }, [peekedId]);
  const onClose = () => {
    onPeek("");
    linkOf(content.current, peekedId)?.focus({ preventScroll: true });
  };
  useViewKeys(content, {
    order,
    peeked: peekedId,
    onPeek,
    onClose,
    onOpen: () => {
      if (peeked) void navigate(href(peeked));
    },
  });
  return { content, peeked, onPeek, onClose };
}
