import type { ReactNode } from "react";

import type { Stage } from "@intuition-box/core/dao/stage";
import { Columns3, List } from "lucide-react";

import { ItemCard } from "./item-card";
import { ItemRow } from "./item-row";
import { StageIcon } from "./stage-icon";
import { useView } from "./use-view";
import { View } from "./view";
import { viewChoice } from "./view-choice";
import {
  findItems,
  groupByStage,
  LIST_STAGES,
  type StageGroup,
  type ViewItem,
  type ViewType,
} from "./view-items";
import { STAGE_VIEW, type StageViewState } from "./view-state";

const LAYOUTS = [
  { value: "list", label: "List", icon: List },
  { value: "board", label: "Board", icon: Columns3 },
] as const;

/** The orders, as the menu lists them. */
const ORDERS: StageViewState["order"][] = [
  "next",
  "support",
  "members",
  "newest",
];

export interface StageViewProps<T extends ViewItem> {
  type: ViewType<T>;
  items: readonly T[];
  isLoading: boolean;
  /** The visitor's address, for what is theirs. */
  me?: string;
  /** What to say of a stage with no item, or of a view with none at all (null). */
  empty: (stage: Stage | null) => ReactNode;
  /** Where an item opens. */
  href: (item: T) => string;
  /** An item's page, by its ID, for the peek. */
  peek: (id: string) => ReactNode;
  /** What is shown of an item beside its title. */
  properties: (item: T) => ReactNode;
  /** What stands before a title, a person's face; the stage's circle by default. */
  media?: (item: T) => ReactNode;
  /** An item's own picture, on a board. */
  cover?: (item: T) => string | undefined;
  /** A stage's own action, beside its name. */
  stageAction?: (group: StageGroup<T>) => ReactNode;
  /** Under a title of its own on the page. */
  isSection?: boolean;
}

/**
 * The view of a content type's items, by the stage each is at: quests,
 * people, values, budget lines.
 */
export function StageView<T extends ViewItem>({
  type,
  items,
  isLoading,
  me,
  empty,
  href,
  peek,
  properties,
  media,
  cover,
  stageAction,
  isSection,
}: StageViewProps<T>) {
  const { view: asked, change, q, search } = useView(STAGE_VIEW);
  const { noun } = type;
  // a stage its items don't go through, or an order it doesn't offer, as in a
  // link made by hand, reads as the default
  const view: StageViewState = {
    ...asked,
    stage: asked.stage && type.stages[asked.stage] ? asked.stage : null,
    order: type.orders[asked.order] ? asked.order : "next",
  };
  const isBoard = view.layout === "board";
  const found = findItems(items, { q, mine: view.mine }, me);
  const stages = LIST_STAGES.flatMap((value) => {
    const named = type.stages[value];
    return named ? [{ value, label: named.label }] : [];
  });

  return (
    <View
      noun={noun}
      bar={
        // with no item at all, there is nothing to search, filter or order
        isLoading || items.length > 0
          ? {
              // a content type with one stage leaves nothing to pick
              tabs:
                stages.length > 1
                  ? viewChoice<Stage | null>({
                      label: `Stage of the ${noun}`,
                      value: view.stage,
                      options: [{ value: null, label: "All" }, ...stages],
                      onPick: (stage) => change({ stage }),
                    })
                  : undefined,
              q,
              onSearch: search,
              filter:
                me || view.mine
                  ? viewChoice({
                      label: `Whose ${noun}`,
                      value: view.mine,
                      options: [
                        { value: null, label: "Everyone’s" },
                        { value: "proposed", label: type.mine.proposed },
                        { value: "backed", label: type.mine.backed },
                      ],
                      onPick: (mine) => change({ mine }),
                    })
                  : undefined,
              display: {
                layout: viewChoice({
                  label: "Layout",
                  value: view.layout,
                  options: LAYOUTS,
                  onPick: (layout) => change({ layout }),
                }),
                order: viewChoice({
                  label: "Order",
                  value: view.order,
                  options: ORDERS.flatMap((value) => {
                    const label = type.orders[value];
                    return label ? [{ value, label }] : [];
                  }),
                  onPick: (order) => change({ order }),
                }),
              },
            }
          : undefined
      }
      items={items}
      groups={groupByStage(found, view, type).map((group) => ({
        id: group.stage,
        label: group.label,
        icon: <StageIcon stage={group.stage} />,
        items: group.items,
        action: stageAction?.(group),
      }))}
      layout={view.layout}
      isLoading={isLoading}
      empty={empty(items.length === 0 ? null : view.stage)}
      narrowed={
        q.trim() !== "" || view.mine !== null
          ? {
              title: `No ${noun} match`,
              hint: "Try other words, or look at everyone’s, in every stage.",
              onClear: () => {
                search("");
                change({ mine: null, stage: null });
              },
            }
          : undefined
      }
      page={(item) => ({ href: href(item), title: item.title })}
      peek={peek}
      isSection={isSection}
    >
      {(item) =>
        isBoard ? (
          <ItemCard
            item={item}
            href={href(item)}
            media={media?.(item)}
            cover={cover?.(item)}
          >
            {properties(item)}
          </ItemCard>
        ) : (
          <ItemRow
            item={item}
            href={href(item)}
            media={media?.(item)}
            hasDescription={type.hasDescriptions}
          >
            {properties(item)}
          </ItemRow>
        )
      }
    </View>
  );
}
