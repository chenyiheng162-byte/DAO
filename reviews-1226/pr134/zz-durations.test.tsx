import { MemoryRouter } from "react-router";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { HowItWorks } from "./how-it-works";

const title = () => screen.getByRole("heading", { level: 2 }).textContent;
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const open = () =>
  render(
    <MemoryRouter>
      <HowItWorks onDone={() => {}} />
    </MemoryRouter>,
  );

it("prints how long each screen stays", () => {
  vi.useFakeTimers();
  open();
  const seen: string[] = [];
  let prev = title();
  let prevStep = "";
  let ms = 0;
  const step = () =>
    document.querySelector('[aria-current="step"]')!.getAttribute("aria-label")!;
  prevStep = step();
  const content = () =>
    screen.getByRole("heading", { level: 2 }).parentElement!.parentElement!
      .textContent!;
  let chars = content().length;
  let words = content().trim().split(/\s+/).length;
  for (let i = 0; i < 20000; i++) {
    tick(100);
    ms += 100;
    if (step() !== prevStep) {
      seen.push(`${(ms / 1000).toFixed(1)}s chars=${chars} ${prevStep}`);
      prevStep = step();
      prev = title();
      chars = content().length;
      words = content().trim().split(/\s+/).length;
      ms = 0;
    }
  }
  console.log(seen.join("\n"), words, prev);
  vi.useRealTimers();
});

it("keeps the proportion after pause and resume, and on a seek", () => {
  vi.useFakeTimers();
  open();
  const first = title();
  tick(20_000);
  fireEvent.click(screen.getByRole("button", { name: "Pause" }));
  tick(60_000);
  expect(title()).toBe(first);
  fireEvent.click(screen.getByRole("button", { name: "Play" }));
  tick(11_000);
  expect(title()).toBe(first);
  tick(1_500);
  expect(title()).not.toBe(first);
  // Back to the first screen starts it over, at its own length
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  tick(31_000);
  expect(title()).toBe(first);
  tick(1_000);
  expect(title()).not.toBe(first);
  vi.useRealTimers();
});
