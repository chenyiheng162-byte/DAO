import type { ReactNode } from "react";

/** What a view needs of anything it lists. */
export interface ViewEntry {
  id: string;
}

/** Some of what a view lists, together under a bar: a stage, a day, a person. */
export interface ViewGroup<T extends ViewEntry> {
  id: string;
  label: string;
  /** What stands before its name: a stage's circle, a calendar, a face. */
  icon: ReactNode;
  items: readonly T[];
  /** Every one of them by ID, in their order, while its items are only some: the rest shows as one scrolls. */
  all?: readonly string[];
  /** At the end of its bar in a list, what its items come to: a month's total. */
  summary?: ReactNode;
  /** At the end of its bar, its own action. */
  action?: ReactNode;
}

/** Items in the groups a view shows, each group where its first item is. */
export function groupBy<T extends ViewEntry, G extends { id: string }>(
  items: readonly T[],
  groupOf: (item: T) => G,
): Array<G & { items: T[] }> {
  const groups = new Map<string, G & { items: T[] }>();
  for (const item of items) {
    const group = groupOf(item);
    const known = groups.get(group.id);
    if (known) known.items.push(item);
    else groups.set(group.id, { ...group, items: [item] });
  }
  return [...groups.values()];
}

/** Whether every word searched is in a text. */
export function isFoundIn(text: string, search: string): boolean {
  const found = text.toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => found.includes(word));
}
