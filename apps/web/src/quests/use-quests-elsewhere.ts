import { gqlRequest } from "@intuition-box/core/intuition/graphql";
import { otherNetwork } from "@intuition-box/core/intuition/network";
import {
  GET_TRIPLES_DETAILED,
  type GetTriplesDetailedData,
  type GetTriplesDetailedVars,
} from "@intuition-box/core/intuition/queries";
import { useQuery } from "@tanstack/react-query";

import type { Elsewhere } from "@/components/network-switch";
import { useCurveId } from "@/intuition/multivault";

import { formatEnd } from "./quest-dates";
import { questClaims, questSchedule, UNNAMED_QUEST } from "./use-quests";

/** A quest the other network has. */
export interface QuestElsewhere extends Elsewhere {
  id: string;
}

/**
 * The other network's quests, the soonest end first, for a part of the page
 * that shows only once this network is known to miss one (ADR 0179). They are
 * asked for once until the page reloads, whatever the answer: a failure reads
 * as nothing there, since the page already says what is missing.
 */
function useQuestsElsewhere(): QuestElsewhere[] {
  // the default curve is the same one on both networks
  const curveId = useCurveId();
  const { key, graphqlUrl } = otherNetwork();
  const { data } = useQuery({
    // apart from the "intuition" reads, which every transaction reads again
    queryKey: ["other-network", key, "quests"],
    queryFn: () =>
      gqlRequest<GetTriplesDetailedData, GetTriplesDetailedVars>(
        GET_TRIPLES_DETAILED,
        questClaims(curveId, key),
        graphqlUrl,
      ).catch((e: unknown) => {
        console.warn(`[quest] ${key} couldn’t be asked`, e);
        return null;
      }),
    staleTime: Infinity,
    gcTime: Infinity,
  });
  // its own admins say when a quest runs there (ADR 0178)
  return (data?.triples ?? [])
    .flatMap(({ subject }) =>
      subject
        ? [
            {
              subject,
              ...questSchedule(subject.as_subject_triples, undefined, key),
            },
          ]
        : [],
    )
    .sort((a, b) => (a.end?.getTime() ?? 0) - (b.end?.getTime() ?? 0))
    .map(({ subject, stage, end, timeZone }) => ({
      id: subject.term_id,
      title: subject.label || UNNAMED_QUEST,
      liveUntil:
        stage === "live" && end ? formatEnd(end, { timeZone }) : undefined,
    }));
}

/** The other network's quest at an address this one doesn't know. */
export const useQuestElsewhere = (id: string): QuestElsewhere | undefined =>
  useQuestsElsewhere().find((quest) => quest.id === id);

/** The quest that runs now on the other network, when none does on this one. */
export const useLiveQuestElsewhere = (): QuestElsewhere | undefined =>
  useQuestsElsewhere().find((quest) => quest.liveUntil);
