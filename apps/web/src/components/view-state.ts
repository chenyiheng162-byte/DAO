import { STAGES } from "@intuition-box/core/dao/stage";
import { z } from "zod";

/**
 * What a view shows and how, all of it in the page's address, so a view can
 * be shared as a link. A value the address doesn't have, or that no view
 * knows, reads as the default.
 */
const VIEW = z.object({
  /** One stage, or all of them. */
  stage: z.enum(STAGES).nullable().catch(null),
  /** The visitor's own: what they proposed, or hold a stake on. */
  mine: z.enum(["proposed", "backed"]).nullable().catch(null),
  /** The words searched. */
  q: z.string().catch(""),
  layout: z.enum(["list", "board"]).catch("list"),
  /** `next`: what comes next in each stage (view-items.ts). `members`: by the members' vote. */
  order: z.enum(["next", "support", "members", "newest"]).catch("next"),
});

export type ViewState = z.infer<typeof VIEW>;

const KEYS = VIEW.keyof().options;

export const readView = (params: URLSearchParams): ViewState =>
  VIEW.parse(Object.fromEntries(KEYS.map((key) => [key, params.get(key)])));

const DEFAULT = readView(new URLSearchParams());

/** The address with some of the view changed: defaults are left out, and so are other params left alone. */
export function writeView(
  params: URLSearchParams,
  change: Partial<ViewState>,
): URLSearchParams {
  const next = new URLSearchParams(params);
  const view = { ...readView(params), ...change };
  for (const key of KEYS) {
    const value = view[key];
    if (value === null || value === DEFAULT[key]) next.delete(key);
    else next.set(key, value);
  }
  return next;
}
