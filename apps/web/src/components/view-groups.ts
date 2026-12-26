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
  /** At the end of its bar, its own action. */
  action?: ReactNode;
}

/** Whether every word searched is in a text. */
export function isFoundIn(text: string, search: string): boolean {
  const found = text.toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => found.includes(word));
}
