import { useEffect, useEffectEvent, type RefObject } from "react";

import { isTyping } from "@/lib/is-typing";
import { isPageKey, singleKeyOf } from "@/lib/single-keys";

/** What a view's items carry, so the keys find the one in focus, or under the pointer. */
export const viewItem = (id: string) => ({ "data-view-item": id }) as const;

/** What opens an item: the link to its page, or the button that unfolds it. The keys land on it. */
export const VIEW_OPENER = { "data-view-opener": "" } as const;

/** What the peek's panel carries: the page's keys work from it too. */
export const PEEK_PANEL = { "data-peek": "" } as const;

/** What the search of a view carries, for `/` to find it. */
export const VIEW_SEARCH = { "data-view-search": "" } as const;

const SEARCH = "[data-view-search]";
/** The search of the view on the page; none where there is no view, or nothing in it. */
export const viewSearch = () =>
  document.querySelector<HTMLInputElement>(SEARCH);

/** The controls that answer Space themselves. A link doesn't: Space scrolls the page there. */
const ANSWERS_SPACE = "button, input, select, textarea, summary, [role]";

export interface ViewKeys {
  /** The items shown, by ID, in their order. */
  order: readonly string[];
  /** The ones among them the peek can show. */
  peekOrder: readonly string[];
  /** The item in the peek; empty while it is closed. */
  peeked: string;
  onPeek: (id: string) => void;
  onClose: () => void;
  /** Goes to the page of the item in the peek. */
  onOpen: () => void;
}

/** An item's row or card in a view. */
const placeOf = (view: HTMLElement | null, id: string) =>
  view?.querySelector<HTMLElement>(`[data-view-item="${id}"]`);

/** What opens an item in a view (`VIEW_OPENER`). */
export const openerOf = (view: HTMLElement | null, id: string) =>
  placeOf(view, id)?.querySelector<HTMLElement>("[data-view-opener]");

/** The item a step from another, in their order; from none of them, the first or the last. */
export const stepFrom = (
  order: readonly string[],
  id: string,
  step: 1 | -1,
): string | undefined => {
  const at = order.indexOf(id);
  return at === -1 ? order.at(step > 0 ? 0 : -1) : order[at + step];
};

/** Moves the page, or a board, just enough to show an item. */
export const showItem = (view: HTMLElement | null, id: string) =>
  placeOf(view, id)?.scrollIntoView({ block: "nearest", inline: "nearest" });

/**
 * A view from the keyboard, as in Linear. J and K move through its items and
 * Enter opens the one in focus, as any link. Space peeks at the one in focus or
 * under the pointer; while the peek is open, J and K move it, Enter goes to
 * the item's page, and Space or Escape closes it. `/` goes to the search, and
 * Enter or the down arrow from there to the first item found.
 */
export function useViewKeys(
  view: RefObject<HTMLElement | null>,
  { order, peekOrder, peeked, onPeek, onClose, onOpen }: ViewKeys,
) {
  const itemOf = (element: Element | null | undefined) =>
    (view.current?.contains(element ?? null) &&
      element?.closest<HTMLElement>("[data-view-item]")?.dataset.viewItem) ||
    "";

  const move = (step: 1 | -1) => {
    const from = peeked || itemOf(document.activeElement);
    const next = stepFrom(peeked ? peekOrder : order, from, step);
    if (!next) return false;
    if (peeked) onPeek(next);
    else openerOf(view.current, next)?.focus();
    return true;
  };

  const toggle = () => {
    if (peeked) {
      onClose();
      return true;
    }
    const focused = itemOf(document.activeElement);
    const pointed = itemOf(
      view.current?.querySelector("[data-view-item]:hover"),
    );
    // the keyboard's place comes first, unless it is only where a click left it
    const isByKeys = !!document.activeElement?.matches(":focus-visible");
    const id = isByKeys ? focused || pointed : pointed || focused;
    const canPeek = peekOrder.includes(id);
    if (canPeek) onPeek(id);
    return canPeek;
  };

  const search = () => {
    const field = viewSearch();
    // the peek may stand over it
    if (field && peeked) onClose();
    field?.focus();
    field?.select();
    return !!field;
  };

  const leaveSearch = () => {
    const first = openerOf(view.current, order[0] ?? "");
    first?.focus();
    return !!first;
  };

  /** Whether the key was the view's. */
  const answer = (e: KeyboardEvent, target: Element | null) => {
    const { key, repeat } = e;
    const single = singleKeyOf(e);
    if (single === "j") return move(1);
    if (single === "k") return move(-1);
    if (single === "/") return search();
    if (target?.matches(SEARCH) && ["Enter", "ArrowDown"].includes(key))
      return leaveSearch();
    const isInPeek = !!target?.closest("[data-peek]");
    // letters are typed, and Escape clears the search; from a field of the peek it closes the peek
    if (isTyping(target) && !(key === "Escape" && isInPeek)) return false;
    if (key === " ") {
      if (target?.matches(ANSWERS_SPACE)) return false;
      // held down, it would open and close it over and over
      return repeat ? !!peeked : toggle();
    }
    if (!peeked) return false;
    if (key === "Escape") onClose();
    // from the panel itself, not from a link or a button in it
    else if (key === "Enter" && target?.matches("body, [data-peek]")) onOpen();
    else return false;
    return true;
  };

  const handleKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (!isPageKey(e)) return;
    if (answer(e, e.target instanceof Element ? e.target : null))
      e.preventDefault();
  });
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") handleKeyDown(e);
    };
    // on its way down: a tooltip open in the peek would keep it for itself
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleKeyDown(e);
    };
    window.addEventListener("keydown", handleKey);
    window.addEventListener("keydown", handleEscape, true);
    return () => {
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("keydown", handleEscape, true);
    };
  }, []);
}
