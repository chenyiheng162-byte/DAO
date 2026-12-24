import { createRoutesStub } from "react-router";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import VoteList from "./vote-list";

const gqlRequest = vi.fn<() => Promise<unknown>>();

vi.mock("@/lib/auth.server", () => ({ getUser: vi.fn<() => null>() }));
vi.mock("@intuition-box/core/intuition/graphql", () => ({
  gqlRequest: () => gqlRequest(),
  gqlSubscribe: () => () => {},
  toLiveSubscriptions: () => [],
}));
vi.mock("@/intuition/multivault", () => ({ useCurveId: () => "1" }));
vi.mock("@/voting/search-bar", () => ({ SearchBar: () => null }));
// the sliders reach the wallet; only whether they stay mounted matters here
vi.mock("@/voting/stake-distribution", () => ({
  StakeDistribution: () => <p>the sliders</p>,
}));

const renderVoteList = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Stub = createRoutesStub([
    {
      path: "/vote-list",
      Component: VoteList,
      loader: () => ({ userAddress: undefined }),
      HydrateFallback: () => null,
    },
  ]);
  render(
    <QueryClientProvider client={client}>
      <Stub initialEntries={["/vote-list"]} />
    </QueryClientProvider>,
  );
  return client;
};

beforeEach(() => {
  gqlRequest.mockReset();
});

describe("Vote list", () => {
  it("says the claims couldn't be loaded when the first read fails", async () => {
    gqlRequest.mockRejectedValue(new Error("Intuition GraphQL HTTP 503"));
    renderVoteList();
    expect(await screen.findByText(/Entries couldn’t be loaded/)).toBeTruthy();
  });

  it("keeps the claims on screen when a later read fails", async () => {
    gqlRequest.mockResolvedValueOnce({ triples: [{ term_id: "0x1" }] });
    gqlRequest.mockRejectedValue(new Error("Intuition GraphQL HTTP 503"));
    const client = renderVoteList();
    expect(await screen.findByText("the sliders")).toBeTruthy();

    // what a reconnect or a sent transaction does
    await client.invalidateQueries({ queryKey: ["intuition"] });
    await waitFor(() => expect(gqlRequest).toHaveBeenCalledTimes(2));

    await expect(screen.findByText(/couldn’t be loaded/)).rejects.toThrow(
      "Unable to find",
    );
    expect(screen.getByText("the sliders")).toBeTruthy();
  });
});
