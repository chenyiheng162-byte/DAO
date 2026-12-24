import { useSearchParams } from "react-router";

import { useRestingParam } from "@/lib/use-resting-param";

import { readView, writeView, type ViewState } from "./view-state";

/**
 * The view the page's address asks for, and a way to change it. The search
 * answers each letter and reaches the address once the typing rests. Picking
 * a stage adds to the browser's history, so Back returns to the one before;
 * the rest replaces the entry.
 */
export function useView(): [ViewState, (change: Partial<ViewState>) => void] {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useRestingParam("q");

  const change = ({ q: typed, ...rest }: Partial<ViewState>) => {
    if (typed !== undefined) setQ(typed);
    if (Object.keys(rest).length > 0)
      setParams((prev) => writeView(prev, rest), {
        replace: rest.stage === undefined,
        preventScrollReset: true,
      });
  };

  return [{ ...readView(params), q }, change];
}
