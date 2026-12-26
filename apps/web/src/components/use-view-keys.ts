import { useEffect, useEffectEvent, useRef, type RefObject } from "react";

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
 * under the pointer, whichever moved last; while the peek is open, J and K move
 * it, Enter goes to the item's page, and Space or Escape closes it. `/` goes to
 * the search, and Enter or the down arrow from there to the first item found.
 */
export function useViewKeys(
  view: RefObject<HTMLElement | null>,
  { order, peekOrder, peeked, onPeek, onClose, onOpen }: ViewKeys,
) {
  const itemOf = (element: Element | null | undefined) =>
    (view.current?.contains(element ?? null) &&
      element?.closest<HTMLElement>("[data-view-item]")?.dataset.viewItem) ||
    "";
  const pointed = () =>
    itemOf(view.current?.querySelector("[data-view-item]:hover"));

  /** Whether the pointer moved last, and not the keys. One looks where the last of them went. */
  const isPointing = useRef(false);
  /** Whether the keys put the focus where it is. A click leaves it on what it pressed, and one may look elsewhere since. */
  const isFocusByKeys = useRef(false);
  const goByKeys = () => {
    isPointing.current = false;
    isFocusByKeys.current = true;
  };
  /** Space went down for the view, and is still down. */
  const isSpaceTaken = useRef(false);

  /** Lands on the item a step from another, past the ones that open nothing, which can't take the focus. */
  const land = (from: string, step: 1 | -1) => {
    goByKeys();
    let next = stepFrom(order, from, step);
    while (next && !openerOf(view.current, next))
      next = stepFrom(order, next, step);
    if (next) openerOf(view.current, next)?.focus();
    return !!next;
  };

  const move = (step: 1 | -1) => {
    if (!peeked) return land(itemOf(document.activeElement), step);
    isPointing.current = false;
    const next = stepFrom(peekOrder, peeked, step);
    if (next) onPeek(next);
    return !!next;
  };

  const toggle = () => {
    if (peeked) {
      onClose();
      return true;
    }
    const focused = itemOf(document.activeElement);
    const id = isPointing.current ? pointed() || focused : focused || pointed();
    const canPeek = peekOrder.includes(id);
    if (canPeek) onPeek(id);
    return canPeek;
  };

  /**
   * Whether Space is for the box or the button in focus: the keys went to it,
   * it is in the peek, or there is no item to look at.
   */
  const isForControl = (target: Element | null) =>
    !!target?.matches(ANSWERS_SPACE) &&
    (isFocusByKeys.current ||
      !!target.closest("[data-peek]") ||
      (!peeked && !pointed()));

  const search = () => {
    const field = viewSearch();
    // the peek may stand over it
    if (field && peeked) onClose();
    field?.focus();
    field?.select();
    return !!field;
  };

  /** Whether the key was the view's. */
  const answer = (e: KeyboardEvent, target: Element | null) => {
    const { key, repeat } = e;
    const single = singleKeyOf(e);
    if (single === "j") return move(1);
    if (single === "k") return move(-1);
    if (single === "/") return search();
    if (target?.matches(SEARCH) && ["Enter", "ArrowDown"].includes(key))
      return land("", 1);
    const isInPeek = !!target?.closest("[data-peek]");
    // letters are typed, and Escape clears the search; from a field of the peek it closes the peek
    if (isTyping(target) && !(key === "Escape" && isInPeek)) return false;
    if (key === " ")
      // held down, it would open and close it over and over
      return repeat ? isSpaceTaken.current : !isForControl(target) && toggle();
    if (!peeked) return false;
    if (key === "Escape") onClose();
    // from the panel itself, not from a link or a button in it
    else if (key === "Enter" && target?.matches("body, [data-peek]")) onOpen();
    else return false;
    return true;
  };

  const handleKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Tab") goByKeys();
    const isTaken =
      isPageKey(e) && answer(e, e.target instanceof Element ? e.target : null);
    if (e.key === " ") isSpaceTaken.current = isTaken;
    if (isTaken) e.preventDefault();
  });
  useEffect(() => {
    // on their way down: a tooltip open in the peek would keep Escape for
    // itself, and a box Space
    const isEarly = ({ key }: KeyboardEvent) => ["Escape", " "].includes(key);
    const handleKey = (e: KeyboardEvent) => {
      if (!isEarly(e)) handleKeyDown(e);
    };
    const handleEarlyKey = (e: KeyboardEvent) => {
      if (isEarly(e)) handleKeyDown(e);
    };
    // a box is ticked as Space comes up, even one that got the focus after it went down
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === " " && isSpaceTaken.current) e.preventDefault();
    };
    const handlePointerMove = ({ movementX, movementY }: PointerEvent) => {
      // a page that scrolls under a still pointer may say that it moved
      if (movementX !== 0 || movementY !== 0) isPointing.current = true;
    };
    const handlePointerDown = () => {
      isPointing.current = true;
      isFocusByKeys.current = false;
    };
    window.addEventListener("keydown", handleKey);
    window.addEventListener("keydown", handleEarlyKey, true);
    window.addEventListener("keyup", handleKeyUp, true);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerdown", handlePointerDown, true);
    return () => {
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("keydown", handleEarlyKey, true);
      window.removeEventListener("keyup", handleKeyUp, true);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, []);
}
