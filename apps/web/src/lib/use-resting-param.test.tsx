import { MemoryRouter, useLocation, useNavigate } from "react-router";

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useRestingParam } from "./use-resting-param";

const render = (at: string) =>
  renderHook(
    () => ({
      param: useRestingParam("peek"),
      query: useLocation().search,
      navigate: useNavigate(),
    }),
    {
      wrapper: ({ children }) => (
        <MemoryRouter initialEntries={["/", at]} initialIndex={1}>
          {children}
        </MemoryRouter>
      ),
    },
  );
const rest = () => act(() => void vi.advanceTimersByTime(300));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("useRestingParam", () => {
  it("answers at once, and changes the address once it rests, the rest of it kept", () => {
    const { result } = render("/quests?stage=proposed");
    act(() => result.current.param[1]("0x1"));
    act(() => result.current.param[1]("0x2"));
    expect(result.current.param[0]).toBe("0x2");
    expect(result.current.query).toBe("?stage=proposed");
    rest();
    expect(result.current.query).toBe("?stage=proposed&peek=0x2");
  });

  it("leaves the address once it is empty, with nothing added to the history", () => {
    const { result } = render("/quests?peek=0x1");
    expect(result.current.param[0]).toBe("0x1");
    act(() => result.current.param[1](""));
    rest();
    expect(result.current.query).toBe("");
    act(() => void result.current.navigate(-1));
    expect(result.current.query).toBe("");
  });

  it("follows a link that changes it, over what waited to be written", () => {
    const { result } = render("/quests?peek=0x1");
    act(() => result.current.param[1]("0x2"));
    act(() => void result.current.navigate("/quests?peek=0x3"));
    expect(result.current.param[0]).toBe("0x3");
    rest();
    expect(result.current.query).toBe("?peek=0x3");
  });
});
