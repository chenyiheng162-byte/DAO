import { getAddress } from "viem";

import { PersonPage } from "@/members/person-page";
import { QuestPage } from "@/quests/quest-page";

import { BudgetLinePage } from "./budget-line-page";
import type { PageRef } from "./page-ref";
import { ValuePage } from "./value-page";

export interface PageOfProps extends PageRef {
  userAddress?: string;
}

/** The page of anything that has one, for the peek of a list that mixes them. */
export function PageOf({ kind, id, userAddress }: PageOfProps) {
  switch (kind) {
    case "quest":
      return <QuestPage id={id} userAddress={userAddress} />;
    case "value":
      return <ValuePage id={id} userAddress={userAddress} />;
    case "budgetLine":
      return <BudgetLinePage id={id} userAddress={userAddress} />;
    case "person":
      return <PersonPage address={getAddress(id)} userAddress={userAddress} />;
  }
}
