import { describe, expect, it } from "vitest";
import { cardModeOf } from "../useCardView";

describe("cardModeOf (ADR 0132)", () => {
  it("a new card follows the view chosen for all cards", () => {
    expect(cardModeOf({ 1: "medium" }, "medium", 2)).toBe("medium");
    expect(cardModeOf({}, "tile", 7)).toBe("tile");
    expect(cardModeOf({}, "full", 7)).toBe("full");
  });
  it("a card opened on its own keeps its view", () => {
    expect(cardModeOf({ 3: "full" }, "tile", 3)).toBe("full");
  });
});
