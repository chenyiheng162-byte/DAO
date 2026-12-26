import { useId } from "react";

import type { Stage } from "@intuition-box/core/dao/stage";
import { Button } from "@waveso/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@waveso/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@waveso/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@waveso/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@waveso/ui/toggle-group";
import { Columns3, List, Search, SlidersHorizontal } from "lucide-react";

import { VIEW_SEARCH } from "./use-view-keys";
import { LIST_STAGES, type ViewItem, type ViewType } from "./view-items";
import type { ViewState } from "./view-state";

const LAYOUTS = [
  { value: "list", label: "List", icon: List },
  { value: "board", label: "Board", icon: Columns3 },
] as const;

/** The orders, as the menu lists them. */
const ORDERS: ViewState["order"][] = ["next", "support", "members", "newest"];

export interface ViewBarProps<T extends ViewItem> {
  type: ViewType<T>;
  view: ViewState;
  onChange: (change: Partial<ViewState>) => void;
  /** Whether anything can be the visitor's: a wallet is connected. */
  hasWallet: boolean;
}

/** The controls above a view: its stage, its search, whose items, and how they are laid out. */
export function ViewBar<T extends ViewItem>({
  type,
  view,
  onChange,
  hasWallet,
}: ViewBarProps<T>) {
  const orderId = useId();
  const { noun } = type;
  const stages: { value: Stage | "all"; label: string }[] = [
    { value: "all", label: "All" },
    ...LIST_STAGES.flatMap((value) => {
      const named = type.stages[value];
      return named ? [{ value, label: named.label }] : [];
    }),
  ];
  // a content type with one stage leaves nothing to pick
  const hasStages = stages.length > 2;
  const mine: { value: ViewState["mine"]; label: string }[] = [
    { value: null, label: "Everyone’s" },
    { value: "proposed", label: type.mine.proposed },
    { value: "backed", label: type.mine.backed },
  ];
  const orders = ORDERS.flatMap((value) => {
    const label = type.orders[value];
    return label ? [{ value, label }] : [];
  });
  return (
    <div className="flex flex-col gap-3 @4xl:flex-row @4xl:items-center @4xl:justify-between">
      {hasStages && (
        // wider than a phone: the stages scroll sideways, out to the page's edges;
        // the vertical padding leaves room for the focus ring
        <div className="-mx-4 -my-1 [scrollbar-width:none] overflow-x-auto px-4 py-1">
          <ToggleGroup
            aria-label={`Stage of the ${noun}`}
            size="sm"
            spacing={1}
            value={[view.stage ?? "all"]}
            // pressing the current stage again would leave none: it stays on
            onValueChange={([next]) => {
              const stage = stages.find((s) => s.value === next)?.value;
              if (stage) onChange({ stage: stage === "all" ? null : stage });
            }}
          >
            {stages.map((s) => (
              <ToggleGroupItem key={s.value} value={s.value}>
                {s.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}

      {/* without the stages, the search starts the line and the rest ends it */}
      <div
        className={`flex flex-wrap items-center gap-2 ${hasStages ? "" : "@4xl:flex-1"}`}
      >
        <div
          className={`min-w-32 flex-1 @4xl:w-52 @4xl:flex-none ${hasStages ? "" : "@4xl:mr-auto"}`}
        >
          <InputGroup size="sm">
            <InputGroupAddon>
              <Search aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              {...VIEW_SEARCH}
              type="search"
              placeholder={`Search ${noun}…`}
              aria-label={`Search ${noun}`}
              value={view.q}
              onChange={(e) => onChange({ q: e.target.value })}
            />
          </InputGroup>
        </div>

        {(hasWallet || view.mine) && (
          <Select
            items={mine}
            value={view.mine}
            onValueChange={(next) => onChange({ mine: next })}
          >
            <SelectTrigger size="sm" aria-label={`Whose ${noun}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {mine.map((m) => (
                <SelectItem key={m.label} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Popover>
          <PopoverTrigger render={<Button variant="outline" size="sm" />}>
            <SlidersHorizontal aria-hidden />
            {/* on a phone the three controls share a line */}
            <span className="sr-only @xl:not-sr-only">Display</span>
          </PopoverTrigger>
          <PopoverContent align="end" className="flex w-64 flex-col gap-4">
            <PopoverTitle className="sr-only">Display</PopoverTitle>
            <ToggleGroup
              aria-label="Layout"
              variant="outline"
              size="sm"
              className="w-full"
              value={[view.layout]}
              onValueChange={([next]) => {
                const layout = LAYOUTS.find((l) => l.value === next)?.value;
                if (layout) onChange({ layout });
              }}
            >
              {LAYOUTS.map(({ value, label, icon: Icon }) => (
                <ToggleGroupItem key={value} value={value} className="flex-1">
                  <Icon aria-hidden />
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <div className="flex items-center justify-between gap-3 text-sm text-muted">
              <span id={orderId}>Order</span>
              <Select
                items={orders}
                value={view.order}
                onValueChange={(order) => {
                  if (order) onChange({ order });
                }}
              >
                <SelectTrigger size="sm" aria-labelledby={orderId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {orders.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
