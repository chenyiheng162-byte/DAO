import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";

import { useRestingParam } from "@/lib/use-resting-param";

import { openerOf, showItem, useViewKeys } from "./use-view-keys";
import type { ViewEntry } from "./view-groups";
import { isSame } from "./view-items";

export interface PeekOptions<T extends ViewEntry> {
  items: readonly T[];
  /** The ones shown, by ID, in their order: J and K go through them. */
  order: readonly string[];
  /** Where an item opens. One that has no page can't be peeked at. */
  href: (item: T) => string | undefined;
}

/**
 * What a list peeks at (glossary, Peek), kept in the address, and the keys
 * that move through both. `content` is the list, whose items carry their ID
 * (`viewItem`); the rest goes to its links and to the `Peek` beside it.
 */
export function usePeek<T extends ViewEntry>({
  items,
  order,
  href,
}: PeekOptions<T>) {
  const content = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [asksFor, onPeek] = useRestingParam("peek");
  const pages = new Map(items.map((item) => [item.id, href(item)]));
  const canPeek = (id: string) => !!pages.get(id);
  const peeked = items.find(({ id }) => isSame(id, asksFor) && canPeek(id));
  const peekedId = peeked?.id ?? "";
  const peekOrder = order.filter(canPeek);
  useEffect(() => {
    if (peekedId) showItem(content.current, peekedId);
  }, [peekedId]);
  const onClose = () => {
    onPeek("");
    openerOf(content.current, peekedId)?.focus({ preventScroll: true });
  };
  useViewKeys(content, {
    order,
    peekOrder,
    peeked: peekedId,
    onPeek,
    onClose,
    onOpen: () => {
      const page = pages.get(peekedId);
      if (page) void navigate(page);
    },
  });
  return { content, peeked, peekOrder, canPeek, onPeek, onClose };
}
