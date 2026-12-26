import { rebalanceShares } from "@intuition-box/core/delegation/delegate-split";
import { expect, it } from "vitest";

it("how far a passing 0 moves the others", () => {
  let seed = 1;
  const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  let worst = 0;
  for (let i = 0; i < 100_000; i++) {
    const a = rnd(10_001);
    const b = rnd(10_001 - a);
    const c = rnd(10_001 - a - b);
    const d = 10_000 - a - b - c;
    const s = { a: a / 100, b: b / 100, c: c / 100, d: d / 100 };
    const to = rnd(9_900) / 100;
    const direct = rebalanceShares(s, "a", to);
    const via0 = rebalanceShares(rebalanceShares(s, "a", 0), "a", to);
    for (const k of ["b", "c", "d"] as const)
      worst = Math.max(worst, Math.abs(direct[k] - via0[k]));
  }
  console.log("worst drift in points", worst);
  expect(worst).toBeLessThan(1);
});
