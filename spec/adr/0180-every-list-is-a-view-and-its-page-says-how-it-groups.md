# 0180. Every list is a view, and its page says how it groups

**Status:** Accepted (Saulo, 2026-12-26).
**Date:** 2026-12-26
**Extends:** 0143, 0144 (the view of the content types), 0170 (the activity), 0173 (the peek)
**Details:** `apps/web/src/components/view.tsx` and the `view-*.ts(x)` beside it,
`apps/web/src/components/stage-view.tsx`, `apps/web/src/components/page-header.tsx`,
`apps/web/src/activity/activity-view.tsx`, `apps/web/src/activity/activity-line.ts`,
`apps/web/src/inbox/inbox-page.tsx`, `apps/web/src/inbox/inbox-line.ts`,
`apps/web/src/delegation/delegations-page.tsx`, `apps/web/src/delegation/delegation-view.ts`,
`apps/web/src/treasury/transfers.tsx`, `packages/core/src/treasury/transfer-lines.ts`

## Context

The quests, the members, the values and the budget lines share one view, with the same bars that fold, the
same search and display, the same keys and the same peek. It could only group by stage, so everything else the
app lists had grown a list of its own: the activity, the History, the inbox, the delegations, the treasury's
transfers and the delegates one picks. Learning one page taught little of the next.

Saulo asked for one component, used everywhere, since "if a user gets used to the uxui of quests and members
then they will use well all other sections of the app".

## Decision

- **There is one view, and it knows nothing of what it lists.** It has the controls, the bars that fold, the
  list and the board, the keys and the peek. Its page gives it groups, each with a name, an icon and its items,
  and says what a row or a card shows.
- **A content type's items are grouped by stage** (`StageView`), as they were. The activity and the History are
  grouped by day, or by person, which Display changes. The inbox is grouped by how recent its lines are (today,
  yesterday, the previous 7 days, the previous 30), since it has few of them for each day. The delegations are
  grouped by who gives them, and the treasury's transfers by month, with what entered the DAO and what left it at
  the end of each bar.
- **The controls stand in the same place on every page.** Tabs narrow the view first. Then come the search, a
  filter, and Display, which holds the layout, the groups and the order. What has nothing to pick isn't there.
- **A page may draw what it lists**, in place of the list and under the same controls. The graph of the
  delegations is one of their displays, and a search lights up what it finds in it.
- **A row opens what it is about.** `ViewLink` is a row that is all one link. `ViewLine` is a sentence with
  links of its own, who did it and in which transaction. The link to what it is about covers the line, and the
  others stay over it. A line about several things unfolds onto them instead.
- **A line can lead out of the app**, in a new tab, as a transfer does to its transaction. It has no page here, so
  nothing to peek at.
- **What a view shows is in the address**, under the params its page names (`viewAddress`).
- **Every page starts with the same header** (`PageHeader`), its name and what it is for.

The other lists move over one at a time, in [the plan](../plan/one-view.md).

What isn't a list isn't a view. The home page, the path of the money on the treasury, the accounts of a profile
and the voting sliders stay as they are.

## Alternatives considered

- **A look shared by classes, with each list keeping its code.** They would drift apart again, and each would
  write its own folding, keys and peek.
- **A line of the activity as one link**, like the other rows. The person, the quest and the transaction it
  names would be lost.
- **One link that covers the row on every list.** It would hide what a row says when one points at a figure,
  such as how many members voted. Rows that need no other link stay all one link.
- **Every way to group on every list**, the quests by who proposed them for example. It can come when someone
  asks for it, as a group its page names.

## Consequences

- A new list is a `View`. Its page writes the groups and a row, and has the rest.
- The activity has a search, `J` and `K`, and the peek. The search goes through what the page has read, the
  last 100 events, and says so when it finds nothing.
- While one points at a line, an arrow to its transaction stands in place of its time, beside the button that
  peeks, as the button takes the place of the date on the other lists.
- The peek goes past a line that has no page to show, one about several things.
- The treasury's list has everything the two Safes did, once. A swap is one line, and so is what a stream pays
  someone in a month, which unfolds onto its payments. Before, a transfer between the two Safes was in two tables,
  a swap took two rows, and the streams were in none, so no total could be right.
- The inbox has a tab for what is unread, and a line read there stays until one leaves the tab. The peek reads the
  line it shows, which would otherwise leave the list and take `J` and `K` with it.
- The bars of a list under a title of its own are a level lower for a screen reader (`isSection`).
