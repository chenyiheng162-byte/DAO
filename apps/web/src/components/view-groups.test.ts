import { describe, expect, it } from "vitest";

import { groupBy } from "./view-groups";

describe("groupBy", () => {
  const letters = ["b1", "a1", "b2", "a2", "c1"].map((id) => ({ id }));

  it("puts each group where its first item is, with its items in their order", () => {
    expect(
      groupBy(letters, ({ id }) => ({ id: id[0], label: id[0].toUpperCase() })),
    ).toEqual([
      { id: "b", label: "B", items: [{ id: "b1" }, { id: "b2" }] },
      { id: "a", label: "A", items: [{ id: "a1" }, { id: "a2" }] },
      { id: "c", label: "C", items: [{ id: "c1" }] },
    ]);
  });

  it("has no group for nothing", () => {
    expect(groupBy([], () => ({ id: "a" }))).toEqual([]);
  });
});
