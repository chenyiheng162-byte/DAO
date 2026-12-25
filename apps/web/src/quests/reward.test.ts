import { describe, expect, it } from "vitest";

import {
  cleanReward,
  formatReward,
  parseAmount,
  placeOf,
  topEntries,
} from "./reward";

describe("The amount of a reward, as typed", () => {
  it("is whole, with a comma or a space only grouping its digits", () => {
    expect(cleanReward("1,500")).toBe("1500");
    expect(cleanReward("1 500")).toBe("1500");
    expect(cleanReward("")).toBe("");
  });

  it("refuses anything else, a decimal point too", () => {
    for (const typed of ["1.5", "1,500.00", "1e3", "-5", "$250"])
      expect(cleanReward(typed), typed).toBeNull();
  });
});

describe("A reward as the claim says it", () => {
  it("reads as an amount and its currency, and back", () => {
    expect(parseAmount("1500 USDC")).toEqual({ amount: 1500, unit: "USDC" });
    expect(formatReward({ amount: 1500, unit: "USDC" })).toBe("1,500 USDC");
  });
});

describe("The winners in words", () => {
  it("names a place, and the entries that can win", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 103, 111].map(placeOf)).toEqual(
      "1st 2nd 3rd 4th 11th 12th 13th 21st 22nd 103rd 111th".split(" "),
    );
    expect([1, 2, 3, 10].map(topEntries)).toEqual([
      "top entry",
      "top two",
      "top three",
      "top 10",
    ]);
  });
});
