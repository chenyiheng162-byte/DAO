import { useState } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";

import { fireEvent, render, screen, within } from "@testing-library/react";
import type { Address } from "viem";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ChooseDelegates } from "./choose-delegates";

const account = (n: number) =>
  `0x${n.toString(16).padStart(40, "0")}` as Address;
/** The first people listed, three of them members. */
const people = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    account: account(i + 1),
    label: `p${i + 1}.box`,
    quests: count - i,
    member: i < 3,
  }));

const candidates = vi.hoisted(() => ({ now: [] as unknown[] }));
beforeEach(() => {
  candidates.now = people(12);
});
afterEach(() => vi.unstubAllGlobals());
vi.mock("@/delegation/use-delegate-candidates", () => ({
  useDelegateCandidates: () => ({
    candidates: candidates.now,
    memberCount: 3,
    isLoading: false,
    error: null,
  }),
}));
vi.mock("@/delegation/use-delegate-reputation", () => ({
  useDelegateReputation: () => ({
    of: (a: string) => ({
      // the first one carries two of the three members' voices
      carried: a.endsWith("1") ? { voices: 2, members: 2 } : undefined,
      atlas: undefined,
      names: {},
    }),
    isLoading: false,
  }),
}));
vi.mock("@/members/use-account-names", () => ({
  useAccountNames: () => ({ nameOf: (a: string) => a, hasName: () => false }),
}));
// it is tested where it lives
vi.mock("@/members/person-page", () => ({
  PersonPage: ({ address }: { address: string }) => (
    <p>the page of {address}</p>
  ),
}));
vi.mock("@/components/account-picker", () => ({
  AccountPicker: ({
    id,
    value,
    onChange,
  }: {
    id: string;
    value: string;
    onChange: (v: string) => void;
  }) => (
    <input id={id} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));

function Harness({
  onContinue = () => {},
  wallet,
  first = [],
}: {
  onContinue?: () => void;
  wallet?: Address;
  /** Whom one chose on an earlier visit. */
  first?: Address[];
}) {
  const [chosen, setChosen] = useState(first);
  return (
    <ChooseDelegates
      chosen={chosen}
      onChange={setChosen}
      wallet={wallet}
      onContinue={onContinue}
      onBack={() => {}}
    />
  );
}

const open = (props: Parameters<typeof Harness>[0] = {}, at = "/") =>
  render(
    <RouterProvider
      router={createMemoryRouter(
        [{ path: "/", element: <Harness {...props} /> }],
        { initialEntries: [at] },
      )}
    />,
  );
const card = (name: string) => screen.getByRole("checkbox", { name });
const search = (value: string) =>
  fireEvent.change(screen.getByRole("searchbox", { name: "Search people" }), {
    target: { value },
  });
const listed = () => screen.queryAllByRole("checkbox").length;
const isChosen = (name: string) =>
  card(name).getAttribute("aria-checked") === "true";
const pointAt = (name: string) => {
  const item = card(name).closest("li");
  if (!item) throw new Error("a card is a list item");
  fireEvent.mouseOver(item);
  fireEvent.pointerMove(item);
};
const pointAway = () => fireEvent.mouseOut(document.body);
/** Presses someone's card with the pointer, which leaves the focus on their box. */
const click = (name: string) => {
  pointAt(name);
  fireEvent.pointerDown(card(name));
  card(name).focus();
  fireEvent.click(card(name));
};
/** Presses a key and lets it go, each where the focus is by then. */
const press = (key: string) => {
  fireEvent.keyDown(document.activeElement ?? document.body, { key });
  fireEvent.keyUp(document.activeElement ?? document.body, { key });
};
const peekedAt = () =>
  screen.queryByRole("complementary", { name: /box$/ })?.ariaLabel;

describe("ChooseDelegates", () => {
  it("lists the candidates, members marked, and cannot continue with nobody", () => {
    open();
    expect(screen.getAllByText("Member")).toHaveLength(3);
    expect(
      screen.getByRole<HTMLButtonElement>("button", {
        name: "Choose at least one",
      }).disabled,
    ).toBe(true);
    expect(
      screen.getByRole("status", { name: "Your choice" }).textContent,
    ).toContain("Pick 5 to 10 people");
  });

  it("counts the chosen against the recommended 5 to 10 and shows the equal share", () => {
    open();
    for (const n of [1, 2, 3]) fireEvent.click(card(`p${n}.box`));
    expect(
      screen.getByRole("status", { name: "Your choice" }).textContent,
    ).toContain("3 chosen. 2 more to reach the recommended 5");
    for (const n of [4, 5]) fireEvent.click(card(`p${n}.box`));
    expect(
      screen.getByRole("status", { name: "Your choice" }).textContent,
    ).toContain("5 chosen. Each starts with 20 % of your voice");
    expect(card("p1.box").getAttribute("aria-checked")).toBe("true");
    expect(screen.getAllByText("20 % of your voice")).toHaveLength(5);
    for (const n of [6, 7, 8, 9, 10, 11]) fireEvent.click(card(`p${n}.box`));
    expect(
      screen.getByRole("status", { name: "Your choice" }).textContent,
    ).toContain("11 chosen. More than 10");
  });

  it("takes a delegate out when clicked again, and continues with the set", () => {
    const onContinue = vi.fn<() => void>();
    open({ onContinue });
    fireEvent.click(card("p1.box"));
    fireEvent.click(card("p2.box"));
    fireEvent.click(card("p1.box"));
    fireEvent.click(
      screen.getByRole("button", { name: "Continue with 1 delegate" }),
    );
    expect(onContinue).toHaveBeenCalledOnce();
  });

  it("searches the list as the name or the address is typed", () => {
    open();
    search("P1");
    // p1, p10, p11, p12
    expect(listed()).toBe(4);
    expect(screen.getByRole("status", { name: "Matches" }).textContent).toBe(
      "4 of 12",
    );
    expect(screen.getByRole("heading", { name: "People 4" })).toBeTruthy();
    search(account(7));
    expect(listed()).toBe(1);
    search("nobody");
    expect(screen.getByText("Nobody here matches")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear the filters" }));
    expect(listed()).toBe(12);
  });

  it("shows them on cards, or in a list", () => {
    open();
    const shape = () =>
      card("p1.box").closest("ul")?.className.includes("grid");
    expect(shape()).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Display" }));
    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(shape()).toBe(false);
    expect(listed()).toBe(12);
  });

  it("peeks at someone without choosing them, and says first that they carry a lot", async () => {
    open();
    expect(
      screen.getByTitle("Already carries the voices of 2 of the 3 members")
        .textContent,
    ).toBe("Carries 2 voices, 2 from members");
    fireEvent.click(screen.getByRole("button", { name: "Peek at p1.box" }));
    expect(await screen.findByText(`the page of ${account(1)}`)).toBeTruthy();
    expect(
      within(screen.getByRole("complementary", { name: "p1.box" })).getByRole(
        "note",
      ).textContent,
    ).toContain("Choosing someone else too keeps more people deciding.");
    expect(card("p1.box").getAttribute("aria-checked")).toBe("false");
  });

  it("shows whom one chose however far they are, and says where they stand", async () => {
    candidates.now = people(60);
    // an end of the list that never comes near
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    open({ first: [account(50)] }, `/?peek=${account(50)}`);
    expect(listed()).toBe(25);
    const panel = await screen.findByRole("complementary", { name: "p50.box" });
    expect(within(panel).getByText("50 of 60")).toBeTruthy();
  });

  it("looks at someone with Space, and closes with it, without choosing them", () => {
    open();
    pointAt("p1.box");
    press(" ");
    expect(peekedAt()).toBe("p1.box");
    press(" ");
    expect(peekedAt()).toBeUndefined();
    expect(isChosen("p1.box")).toBe(false);
  });

  it("looks at whom one points at, and leaves whom one chose chosen", () => {
    open();
    click("p1.box");
    pointAt("p2.box");
    press(" ");
    expect(peekedAt()).toBe("p2.box");
    // another choice beside the panel, then Space closes it
    click("p3.box");
    press(" ");
    expect(peekedAt()).toBeUndefined();
    expect(["p1.box", "p2.box", "p3.box"].map(isChosen)).toEqual([
      true,
      false,
      true,
    ]);
  });

  it("chooses with Space on the box the keys went to", () => {
    open();
    press("j");
    press("j");
    pointAt("p5.box");
    press(" ");
    expect(isChosen("p2.box")).toBe(true);
    expect(peekedAt()).toBeUndefined();
  });

  it("leaves Space to the box one pressed while one points at nobody", () => {
    open();
    click("p1.box");
    pointAway();
    press(" ");
    expect(isChosen("p1.box")).toBe(false);
    expect(peekedAt()).toBeUndefined();
  });

  it("adds an address that is not listed, and refuses the wallet itself", () => {
    open({ wallet: account(99) });
    search(account(50));
    fireEvent.click(screen.getByRole("button", { name: "Add as a delegate" }));
    expect(
      screen.getByRole("status", { name: "Your choice" }).textContent,
    ).toContain("1 chosen");
    expect(listed()).toBe(13);
    search(account(99));
    expect(screen.getByText("That is your own wallet")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Add as a delegate" }),
    ).toBeNull();
  });
});
