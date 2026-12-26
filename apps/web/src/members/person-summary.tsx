import type { AtlasSignals } from "@intuition-box/core/delegation/atlas-signals";
import { Badge } from "@waveso/ui/badge";
import { Skeleton } from "@waveso/ui/skeleton";

import { Faces } from "@/delegation/faces";
import { isAttested } from "@/delegation/is-attested";
import { RELATION_LABEL, RELATION_ORDER } from "@/delegation/relations";
import type { DelegateReputation } from "@/delegation/use-delegate-reputation";

/** Skills and tools named, the most endorsed of each, before the rest is counted. */
const SKILLS = 3;
const TOOLS = 2;

export interface PersonSummaryProps {
  reputation: DelegateReputation;
  isLoading: boolean;
}

/**
 * What others say of someone on Atlas, as a card has room for: how many trust
 * them and who, the rest in a line, then what they are good at. The whole of
 * it is on their page (person-reputation.tsx), which also says when it is
 * nothing.
 */
export function PersonSummary({ reputation, isLoading }: PersonSummaryProps) {
  const { atlas } = reputation;
  if (!atlas && isLoading) return <Skeleton className="mt-2 h-16 rounded-sm" />;
  return isAttested(atlas) ? <Said atlas={atlas} /> : null;
}

function Said({ atlas }: { atlas: AtlasSignals }) {
  const [first, ...others] = RELATION_ORDER.filter(
    (relation) => atlas[relation].accounts.length > 0,
  );
  const named = [
    ...atlas.skills.slice(0, SKILLS),
    ...atlas.tools.slice(0, TOOLS),
  ];
  const more = atlas.skills.length + atlas.tools.length - named.length;
  return (
    <div className="mt-2 space-y-2 text-xs text-muted">
      {first && (
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-contrast">
            {RELATION_LABEL[first]} {atlas[first].accounts.length}
            <Faces who={atlas[first]} />
          </p>
          {others.length > 0 && (
            <p>
              {others
                .map(
                  (relation, i) =>
                    `${i === 0 ? RELATION_LABEL[relation] : RELATION_LABEL[relation].toLowerCase()} ${atlas[relation].accounts.length}`,
                )
                .join(", ")}
            </p>
          )}
        </div>
      )}
      {named.length > 0 && (
        <p className="flex flex-wrap items-center gap-1.5">
          <span className="sr-only">Skills and tools: </span>
          {named.map(({ label }) => (
            <Badge key={label} variant="outline" className="max-w-full">
              <span className="truncate">{label}</span>
            </Badge>
          ))}
          {more > 0 && <span>+{more}</span>}
        </p>
      )}
    </div>
  );
}
