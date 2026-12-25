import { Link } from "react-router";

import type { Stage } from "@intuition-box/core/dao/stage";
import { Alert } from "@waveso/ui/alert";

import { ButtonLink } from "@/components/button-link";
import { OnOtherNetwork } from "@/components/network-switch";
import { useComposerHref } from "@/components/use-composer-href";
import { ViewNote } from "@/components/view";
import { useAccountNames } from "@/members/use-account-names";
import { StakeView } from "@/voting/stake-view";

import { QuestPage } from "./quest-page";
import { QuestProperties } from "./quest-properties";
import { QUEST_VIEW, type QuestItem } from "./quest-view";
import { PROPOSAL_CLAIM, useQuestSupport } from "./use-quest-support";
import { useQuests } from "./use-quests";
import { useLiveQuestElsewhere } from "./use-quests-elsewhere";

/** Weighing the proposals against each other. */
const STAKES = {
  proposed: {
    title: "Stake on several proposals",
    intro:
      "Split one amount between them, FOR the ones you want to see next and AGAINST the ones you don’t. The most supported get scheduled.",
    back: "Back to the proposals",
  },
};

export interface QuestsPageProps {
  userAddress?: string;
}

/** Every quest, from the proposals to the ones that ended, by stage. */
export function QuestsPage({ userAddress }: QuestsPageProps) {
  const { quests, isLoading, error } = useQuests();
  const hasNoLive =
    !isLoading && !error && quests.every((quest) => quest.stage !== "live");
  const support = useQuestSupport(userAddress);
  const { nameOf } = useAccountNames(quests.map((quest) => quest.proposer));
  const items: QuestItem[] = quests.map((quest) => ({
    ...quest,
    support: support.supportOf(quest.id),
  }));

  return (
    <div className="w-full py-6">
      <h1 className="text-3xl font-semibold tracking-tight text-contrast">
        Quests
      </h1>
      <p className="mt-2 max-w-prose text-base leading-relaxed text-muted">
        One quest every week, $250 for three winners. Take it on, and let the
        community decide who wins.{" "}
        <Link
          to="/docs/guide/a-week"
          className="text-contrast underline underline-offset-4"
        >
          How a week goes
        </Link>
      </p>

      {hasNoLive && <LiveElsewhere />}

      <div className="mt-6">
        {error ? (
          <ViewNote title="Quests couldn’t be loaded">
            Check your connection and refresh the page.
          </ViewNote>
        ) : (
          <StakeView
            type={QUEST_VIEW}
            items={items}
            isLoading={isLoading}
            me={userAddress}
            href={(quest) => `/quests/${quest.id}`}
            peek={(id) => <QuestPage id={id} userAddress={userAddress} />}
            properties={(quest) => (
              <QuestProperties
                quest={quest}
                proposer={nameOf(quest.proposer)}
              />
            )}
            cover={(quest) => quest.image}
            empty={(stage) => <NoQuest stage={stage} />}
            claims={support.claims}
            itemOf={(claim) => claim.subject?.term_id}
            isLoadingClaims={support.isLoading}
            hasClaimsError={!!support.error}
            stakes={STAKES}
            claimHint={PROPOSAL_CLAIM}
          />
        )}
      </div>
    </div>
  );
}

/** With no live quest here, the way to the one the other network has. */
function LiveElsewhere() {
  const quest = useLiveQuestElsewhere();
  return (
    quest && (
      <Alert className="mt-6">
        <div>
          <OnOtherNetwork {...quest} href={`/quests/${quest.id}`} />
        </div>
      </Alert>
    )
  );
}

const NONE: Record<Stage, { title: string; body: string }> = {
  proposed: {
    title: "No proposal is waiting",
    body: "Propose the next quest, and link its brief.",
  },
  upcoming: {
    title: "No quest is scheduled",
    body: "The most supported proposals are scheduled next.",
  },
  live: {
    title: "No quest is live right now",
    body: "The next one opens when its week starts.",
  },
  ended: {
    title: "No quest has ended yet",
    body: "Each one stays here with its results.",
  },
};

/** What an empty stage says, or the whole view before the first quest (null). */
function NoQuest({ stage }: { stage: Stage | null }) {
  const proposeHref = useComposerHref("quest");
  const { title, body } = stage
    ? NONE[stage]
    : {
        title: "No quest yet",
        body: "Propose the first one, and link its brief.",
      };
  return (
    <ViewNote title={title}>
      <p>{body}</p>
      {(stage === null || stage === "proposed") && (
        <ButtonLink to={proposeHref} variant="outline" className="mt-4">
          Propose a quest
        </ButtonLink>
      )}
    </ViewNote>
  );
}
