import { describe, expect, it } from "vitest";
import { MUTATIONS } from "./mutations";

describe("unpublished mutation values", () => {
  it("keeps Hacker's confirmed multiplier unknown even when a community estimate exists", () => {
    const hacker = MUTATIONS.find((mutation) => mutation.name === "Hacker");
    expect(hacker).toBeDefined();
    expect(hacker?.multiplier).toBeNull();
  });
});
