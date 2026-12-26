import { createMemoryRouter, RouterProvider } from "react-router";

import type { RelayChanges } from "@intuition-box/core/delegation/relay-plan";
import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { Address, Hex } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { VoicesICarry } from "./voices-i-carry";

vi.mock("@/components/account", () => ({
  shortAddress: (a: string) => a,
}));
const auth = vi.hoisted(() => ({ authenticated: true }));
const login = vi.hoisted(() => vi.fn<() => void>());
vi.mock("@/lib/use-auth", () => ({
  useAuth: () => ({ ...auth, login, user: null }),
}));
vi.mock("@/members/use-account-names", () => ({
  useAccountNames: () => ({ nameOf: (a: string) => a, hasName: () => false }),
}));

const ME: Address = "0x0000000000000000000000000000000000000e0e";
const A6: Address = "0x0000000000000000000000000000000000000006";
const A5: Address = "0x0000000000000000000000000000000000000005";
const A7: Address = "0x0000000000000000000000000000000000000007";
const COLLECTION: Hex = `0x${"c0".repeat(32)}`;
const NAMES: Record<string, string> = { [A6]: "six.box", [A7]: "seven.box" };
const NOBODY = { accounts: [], members: [] };

// the people behind the cards: one batched read for every wallet in the tree
vi.mock("@/members/use-people", () => ({
  usePeople: () => ({
    memberCount: 3,
    named: (account: Address) => account in NAMES,
    of: (account: Address) => ({
      account,
      name: NAMES[account] ?? account,
      member: account === A7,
      quests: 2,
      reputation: {
        carried: undefined,
        atlas: {
          trust: { accounts: [A6], members: [] },
          collaborates: NOBODY,
          follow: NOBODY,
          interacted: NOBODY,
          skills: [],
          tools: [],
        },
        names: {},
      },
    }),
  }),
}));

const voice = (n: string, chain: Address[]) => ({
  hash: `0x${n.repeat(64)}`,
  owner: chain[0],
  chain,
  from: chain[chain.length - 2],
  relay: chain.length > 2,
  domainId: COLLECTION,
  cap: 5n * 10n ** 17n,
  budget: 2n * 10n ** 18n,
  leaf: {},
});

const PLAN = { sign: [{}], revoke: [], skipped: [] } as unknown as RelayChanges; // the fields PassOn reads

const open = (
  voices: ReturnType<typeof voice>[],
  passOnPlan: (h: Hex) => RelayChanges | null = () => null,
) => {
  const page = (
    <VoicesICarry
      hook={
        {
          data: { kind: "found", voices },
          error: null,
        } as unknown as Parameters<typeof VoicesICarry>[0]["hook"]
      } // the fields the list reads
      domainLabel={() => "Every quest"}
      passOnPlan={passOnPlan}
      passOn={passOn}
      publisher
    />
  );
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider
        router={createMemoryRouter([{ path: "/", element: page }])}
      />
    </QueryClientProvider>,
  );
};
const passOn = vi.fn<(hash: Hex) => Promise<void>>();
/** The app's, which outlives the page. */
let client: QueryClient;
beforeEach(() => {
  client = new QueryClient();
  passOn.mockReset();
  auth.authenticated = true;
  onlineManager.setOnline(true);
});
const search = (value: string) =>
  fireEvent.change(screen.getByRole("searchbox"), { target: { value } });
/** Folds or unfolds the only bar. */
const fold = () =>
  fireEvent.click(screen.getByRole("button", { name: /^seven\.box/ }));
const bars = () =>
  screen.getAllByRole("heading", { level: 3 }).map((bar) => bar.textContent);
const lines = () =>
  [...document.querySelectorAll("[data-view-item]")].map((line) =>
    [
      line.querySelector("p")?.textContent,
      ...[
        ...(line.querySelector("[data-slot=item-actions]")?.children ?? []),
      ].map((part) => part.textContent),
    ].join(" | "),
  );

describe("The voices one carries", () => {
  it("are under whoever handed them over, their own first, then the ones passed on", () => {
    open([
      voice("2", [A6, A7, ME]),
      voice("1", [A7, ME]),
      voice("3", [A6, ME]),
      voice("4", [A5, A6, A7, ME]),
    ]);
    expect(bars()).toEqual(["seven.box3", "six.box1"]);
    const terms = "Every quest | Up to 0.5 tTRUST a quest | 2 tTRUST left";
    expect(lines()).toEqual([
      `seven.box gave you their voice | ${terms}`,
      `six.box’s voice, passed on | ${terms}`,
      `${A5}’s voice, passed on through six.box | ${terms}`,
      `six.box gave you their voice | ${terms}`,
    ]);
  });

  it("open the page of whose they are, an address in mono", () => {
    open([voice("1", [A7, ME]), voice("2", [A5, ME])]);
    const link = (name: string) => screen.getByRole("link", { name });
    expect(link("seven.box").getAttribute("href")).toBe(`/members/${A7}`);
    expect(link("seven.box").querySelector(".font-mono")).toBeNull();
    expect(link(A5).querySelector(".font-mono")).toBeTruthy();
  });

  it("say when there is no budget left", () => {
    open([{ ...voice("1", [A7, ME]), budget: 0n }]);
    expect(screen.getByText("0 tTRUST left").className).toContain("warning");
  });

  it("are passed on to one's delegates from their line", async () => {
    open([voice("1", [A7, ME])], () => PLAN);
    const button = screen.getByRole("button", {
      name: `Pass on to my delegates: ${A7}’s voice`,
    });
    await act(async () => fireEvent.click(button));
    expect(passOn).toHaveBeenCalledWith(voice("1", [A7, ME]).hash);
  });

  it("are passed on one by one, and again after a failure", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    passOn.mockRejectedValueOnce(new Error("The key has no gas"));
    open([voice("1", [A7, ME]), voice("5", [A5, ME])], () => PLAN);
    const offered = () => screen.getAllByRole("button", { name: /^Pass on/ });
    fireEvent.click(offered()[0]);
    expect(await screen.findByText("The key has no gas")).toBeTruthy();

    passOn.mockReturnValue(new Promise(() => {}));
    fireEvent.click(offered()[0]);
    expect(
      await screen.findByRole("button", { name: "Passing on…" }),
    ).toBeTruthy();
    expect(screen.queryByText("The key has no gas")).toBeNull();
    // the other one is still offered
    expect(offered()).toHaveLength(1);
  });

  it("ask for a wallet first, and don't wait for a connection to be passed on", async () => {
    const press = () =>
      act(async () =>
        fireEvent.click(screen.getByRole("button", { name: /^Pass on/ })),
      );
    auth.authenticated = false;
    const { unmount } = open([voice("1", [A7, ME])], () => PLAN);
    await press();
    expect(login).toHaveBeenCalledOnce();
    expect(passOn).not.toHaveBeenCalled();
    unmount();

    auth.authenticated = true;
    onlineManager.setOnline(false);
    open([voice("1", [A7, ME])], () => PLAN);
    await press();
    expect(passOn).toHaveBeenCalledOnce();
  });

  it("are being passed on whatever the page shows meanwhile, and once", async () => {
    let fail: (error: Error) => void = () => {};
    passOn.mockReturnValue(
      new Promise((_, reject) => {
        fail = reject;
      }),
    );
    const one = [voice("1", [A7, ME])];
    const offered = () => screen.queryByRole("button", { name: /^Pass on/ });
    const isBusy = () =>
      screen.getByRole<HTMLButtonElement>("button", { name: "Passing on…" })
        .disabled;
    const { unmount } = open(one, () => PLAN);
    // twice, before the button could say that it is busy
    fireEvent.click(offered()!);
    fireEvent.click(offered()!);
    await waitFor(() => expect(isBusy()).toBe(true));
    fold();
    expect(lines()).toEqual([]);
    fold();
    expect(isBusy()).toBe(true);
    search("nobody");
    search("");
    expect(isBusy()).toBe(true);
    // to another tab of the profile, and back
    unmount();
    open(one, () => PLAN);
    expect(isBusy()).toBe(true);
    expect(passOn).toHaveBeenCalledOnce();

    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    fail(new Error("The key has no gas\nat line 1"));
    await waitFor(() => expect(offered()).toBeTruthy());
    // why it failed stays too
    fold();
    fold();
    expect(screen.getByText("The key has no gas")).toBeTruthy();
  });

  it("are found by anyone they came through, and not by the wallet that carries them all", () => {
    open([voice("2", [A6, A7, ME]), voice("5", [A5, ME])]);
    search("seven");
    expect(lines()).toHaveLength(1);
    search(ME);
    expect(lines()).toEqual([]);
  });

  it("say so when there is none", () => {
    open([]);
    expect(screen.getByText("No voice yet")).toBeTruthy();
    expect(screen.queryByRole("searchbox")).toBeNull();
  });
});
