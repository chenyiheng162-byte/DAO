import { MemoryRouter, useLocation } from "react-router";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setSingleKeys } from "@/lib/single-keys";

import { Composer } from "./composer";

// each has its own tests, and reaches the wallet and the graph
vi.mock("@/quests/propose-quest-form", () => ({
  ProposeQuestForm: () => <p>A quest proposal</p>,
}));
vi.mock("@/quests/submit-entry", () => ({ SubmitEntry: () => null }));
vi.mock("@/members/nominate-form", () => ({ NominateForm: () => null }));
vi.mock("@/dao/propose-claim-form", () => ({ ProposeClaimForm: () => null }));
vi.mock("./use-tx-action", () => ({
  useTxAction: () => ({ state: { kind: "idle" }, authenticated: false }),
}));

const Address = () => {
  const { pathname, search } = useLocation();
  return <output>{pathname + search}</output>;
};
const open = (page = <p>Any page</p>) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/values?q=open"]}>
        {page}
        <Address />
        <Composer />
      </MemoryRouter>
    </QueryClientProvider>,
  );
/** Presses a key where the focus is, and says whether it was taken. */
const press = (key: string, init: KeyboardEventInit = {}) =>
  !fireEvent.keyDown(document.activeElement ?? document.body, { key, ...init });
const address = () => screen.getByRole("status", { hidden: true }).textContent;

beforeEach(() => setSingleKeys(true));

describe("C", () => {
  it("opens the composer on a quest proposal, over the page as it is", () => {
    open();
    expect(press("c")).toBe(true);
    expect(address()).toBe("/values?q=open&new=quest");
    expect(screen.getByText("A quest proposal")).toBeTruthy();
    // there it is a letter
    expect(press("c")).toBe(false);
  });

  it("is a letter in a field, and copies with ⌘ or Ctrl", () => {
    open(<input aria-label="Search" />);
    expect(press("c", { metaKey: true })).toBe(false);
    expect(press("c", { ctrlKey: true })).toBe(false);
    screen.getByLabelText("Search").focus();
    expect(press("c")).toBe(false);
    expect(address()).toBe("/values?q=open");
  });

  it("finds an option in an open list, and does nothing once turned off", () => {
    const { unmount } = open(<div role="listbox" />);
    expect(press("c")).toBe(false);
    unmount();
    setSingleKeys(false);
    open();
    expect(press("c")).toBe(false);
    expect(address()).toBe("/values?q=open");
  });
});
