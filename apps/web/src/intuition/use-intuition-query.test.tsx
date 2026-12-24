import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useIntuitionQuery } from "./use-intuition-query";

const request = vi.fn<() => Promise<string>>();
vi.mock("@intuition-box/core/intuition/graphql", () => ({
  gqlRequest: () => request(),
  gqlSubscribe: () => () => {},
  toLiveSubscriptions: () => [],
}));

const page = () => {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  /** A part of the page that reads the list. */
  return (options: { live?: boolean; isOwn?: boolean; enabled?: boolean }) =>
    renderHook(() => useIntuitionQuery<string>(["list"], "", {}, options), {
      wrapper,
    });
};
const arrived = (part: { result: { current: { data?: string } } }) =>
  waitFor(() => expect(part.result.current.data).toBe("read"));

beforeEach(() => {
  request.mockReset().mockResolvedValue("read");
});

describe("useIntuitionQuery", () => {
  it("reads once what another part of the page keeps live", async () => {
    const read = page();
    await arrived(read({ live: true }));
    await arrived(read({ live: true }));
    expect(request).toHaveBeenCalledOnce();
  });

  it("reads again what the visitor's wallet holds, kept live or not", async () => {
    const read = page();
    await arrived(read({ live: true, isOwn: true }));
    await arrived(read({ live: true, isOwn: true }));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("reads again what nothing keeps live", async () => {
    const read = page();
    await arrived(read({}));
    await arrived(read({}));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("reads again what a part of the page kept live before it left", async () => {
    const read = page();
    const first = read({ live: true });
    await arrived(first);
    first.unmount();
    await arrived(read({ live: true }));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("doesn't count on a part that only waits, as the command menu while it is closed", async () => {
    const read = page();
    read({ live: true, enabled: false });
    const first = read({ live: true });
    await arrived(first);
    first.unmount();
    await arrived(read({ live: true }));
    expect(request).toHaveBeenCalledTimes(2);
  });
});
