import { describe, expect, it } from "vitest";

import { claimedWinners, parseWinners, winnersCount } from "./winners";

const ADMIN = "0x868fE5943fc9F1f515b72601951eFA20B693Daf0";
const END = new Date("2027-01-17T23:59:59.999Z");
const claim = (
  label: string | null,
  { by = ADMIN, at = "2027-01-15T10:00:00Z", says = "number of winners" } = {},
) => ({
  creator_id: by,
  created_at: at,
  predicate: { label: says },
  object: { label },
});
const read = (...claims: ReturnType<typeof claim>[]) =>
  winnersCount(claims, { admins: [ADMIN.toLowerCase()], end: END });

describe("parseWinners", () => {
  it.each([
    ["10", 10],
    ["1", 1],
    ["0", null],
    ["-2", null],
    ["2.5", null],
    ["ten", null],
    ["99999", null],
    ["", null],
    [null, null],
  ])("reads %j as %j", (label, winners) => {
    expect(parseWinners(label)).toBe(winners);
  });
});

describe("winnersCount (ADR 0180)", () => {
  it("is three until an admin says otherwise", () => {
    expect(read()).toBe(3);
    expect(claimedWinners(null, { admins: [ADMIN], end: null })).toBeNull();
    expect(read(claim("10"))).toBe(10);
  });

  it("ignores another account, another claim and what is not a number", () => {
    expect(read(claim("10", { by: "0xother" }))).toBe(3);
    expect(read(claim("10", { says: "total cash prize" }))).toBe(3);
    expect(read(claim("everyone"))).toBe(3);
  });

  it("keeps the first claim, whatever order they are read in", () => {
    const first = claim("10", { at: "2027-01-15T10:00:00Z" });
    const later = claim("2", { at: "2027-01-16T10:00:00Z" });
    expect(read(first, later)).toBe(10);
    expect(read(later, first)).toBe(10);
    const together = claim("4", { at: "2027-01-15T10:00:00Z" });
    expect(read(first, together)).toBe(4);
    expect(read(together, first)).toBe(4);
  });

  it("ignores a claim made once the quest has ended", () => {
    expect(read(claim("10", { at: "2027-01-18T00:00:00Z" }))).toBe(3);
    expect(read(claim("10", { at: "2027-01-17T23:59:59Z" }))).toBe(10);
  });
});
