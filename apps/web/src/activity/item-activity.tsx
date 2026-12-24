import { Skeleton } from "@waveso/ui/skeleton";

import { WhenNear } from "@/components/when-near";

import { ActivityFeed, type ActivityFeedProps } from "./activity-feed";
import { ACTIVITY_SECTION } from "./activity-section";

/** Lines shown before one asks for the rest. */
const PREVIEW = 10;

export type ItemActivityProps = Pick<
  ActivityFeedProps,
  "questId" | "claimId" | "account" | "ended"
>;

/**
 * The activity that closes an item's page, read as one gets near it: a quest's
 * (`questId`, and itself in `ended` once it has), a value's or a budget line's
 * (`claimId`), or someone's, what they did (`account`) and what was done about
 * their membership (`claimId`).
 */
export function ItemActivity(item: ItemActivityProps) {
  return (
    // its heading says whether it is live, so it is the feed's own
    <div id={ACTIVITY_SECTION.id} className="scroll-mt-6">
      <WhenNear fallback={<Skeleton className="h-72 rounded-lg" />}>
        <ActivityFeed
          {...item}
          title={ACTIVITY_SECTION.title}
          isOwn={false}
          limit={100}
          preview={PREVIEW}
        />
      </WhenNear>
    </div>
  );
}
