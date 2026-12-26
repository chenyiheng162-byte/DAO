import { MemoryRouter } from "react-router";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { View } from "./view";
import { ViewLink } from "./view-link";

const page = (id: string) => ({ href: `/people/${id}`, title: `Person ${id}` });

describe("A list that shows the first of its items", () => {
  it("counts them all, on its bar and in the peek", async () => {
    render(
      <MemoryRouter initialEntries={["/people?peek=b"]}>
        <View
          noun="people"
          items={[{ id: "a" }, { id: "b" }]}
          groups={[
            {
              id: "people",
              label: "People",
              icon: null,
              items: [{ id: "a" }, { id: "b" }],
              count: 9,
            },
          ]}
          isLoading={false}
          empty={null}
          page={({ id }) => page(id)}
          peek={(id) => <p>the page of {id}</p>}
        >
          {({ id }) => (
            <ViewLink item={{ id, title: page(id).title }} href={page(id).href}>
              {page(id).title}
            </ViewLink>
          )}
        </View>
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading").textContent).toBe("People9");
    expect(await screen.findByText("the page of b")).toBeTruthy();
    expect(
      screen.getByRole("complementary").querySelector("p")?.textContent,
    ).toBe("Person b, 2 of 9");
  });
});
