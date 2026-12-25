// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const ID = "0123456789abcdef0123456789abcdef";

/** The module as a server that starts with this project ID loads it. */
const start = (projectId: string | undefined) => {
  vi.resetModules();
  vi.stubEnv("WALLETCONNECT_PROJECT_ID", projectId);
  return import("./env.server");
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("WALLETCONNECT_PROJECT_ID, checked as the server starts", () => {
  it.each([ID, "", undefined])("starts with %j", async (projectId) => {
    const { getEnv } = await start(projectId);
    expect(getEnv().WALLETCONNECT_PROJECT_ID).toBe(projectId);
  });

  it.each(["none", ID.slice(1), `${ID}0`, `${ID}\n`, `g${ID.slice(1)}`])(
    "refuses %j, and names the variable",
    async (projectId) => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      await expect(start(projectId)).rejects.toThrow(
        "Invalid environment variables",
      );
      expect(log.mock.calls[0][1]).toHaveProperty("WALLETCONNECT_PROJECT_ID");
    },
  );
});
