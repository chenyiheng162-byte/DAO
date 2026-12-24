import { useSearchParams } from "react-router";

import { ITEM_KINDS, type ItemKind } from "@intuition-box/core/dao/activity";
import { ToggleGroup, ToggleGroupItem } from "@waveso/ui/toggle-group";

import { useEndedQuests } from "@/quests/use-quests";

import { ActivityFeed } from "./activity-feed";

/** What the page can be narrowed to, in the sidebar's order. A quest's entries go with it. */
const TYPES: ReadonlyArray<{
  /** As `?type=` says it; none for all of them. */
  value: string;
  label: string;
  kinds: readonly ItemKind[];
}> = [
  { value: "all", label: "All", kinds: ITEM_KINDS },
  { value: "quests", label: "Quests", kinds: ["quest", "entry"] },
  { value: "values", label: "Values", kinds: ["value"] },
  { value: "members", label: "Members", kinds: ["member"] },
  { value: "budget", label: "Budget", kinds: ["budgetLine"] },
];

const PARAM = "type";

/** Everything people do in the DAO, newest first, or what they do on one content type. */
export function ActivityPage() {
  const [params, setParams] = useSearchParams();
  // a type the page doesn't know, as in a link made by hand, reads as all of them
  const type = TYPES.find((t) => t.value === params.get(PARAM)) ?? TYPES[0];
  const ended = useEndedQuests();

  const pick = (value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === TYPES[0].value) next.delete(PARAM);
        else next.set(PARAM, value);
        return next;
      },
      { preventScrollReset: true },
    );

  return (
    <div className="w-full py-6">
      <ActivityFeed
        title="Activity"
        page={{
          intro:
            "What people propose, back and vote on in the DAO, as it happens on the graph.",
          controls: (
            // wider than a phone: the types scroll sideways, out to the page's edges;
            // the vertical padding leaves room for the focus ring
            <div className="-mx-4 -my-1 [scrollbar-width:none] overflow-x-auto px-4 py-1">
              <ToggleGroup
                aria-label="Show the activity of"
                size="sm"
                spacing={1}
                value={[type.value]}
                // pressing the current type again would leave none: it stays on
                onValueChange={([next]) => {
                  if (next) pick(next);
                }}
              >
                {TYPES.map(({ value, label }) => (
                  <ToggleGroupItem key={value} value={value}>
                    {label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          ),
        }}
        kinds={type.kinds}
        ended={type.kinds.includes("quest") ? ended : undefined}
        limit={100}
      />
    </div>
  );
}
