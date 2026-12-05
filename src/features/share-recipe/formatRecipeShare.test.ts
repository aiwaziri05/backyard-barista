import { describe, expect, it } from "vitest";
import {
  CoffeeRecipeSchema,
  DEFAULT_SIGNATURE_RECIPE,
} from "@/schemas/recipe";
import {
  formatDuration,
  formatRecipeForShare,
  formatShoppingListText,
  getTotalBrewSeconds,
} from "@/features/share-recipe/formatRecipeShare";

describe("The Backyard Barista — Recipe Schema & Formatters", () => {
  it("validates the default signature recipe against CoffeeRecipeSchema", () => {
    const parsed = CoffeeRecipeSchema.safeParse(DEFAULT_SIGNATURE_RECIPE);
    expect(parsed.success).toBe(true);
  });

  it("formats brew durations cleanly", () => {
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(120)).toBe("2m");
    expect(formatDuration(150)).toBe("2m 30s");
  });

  it("sums total brew seconds accurately", () => {
    expect(getTotalBrewSeconds(DEFAULT_SIGNATURE_RECIPE)).toBe(105);
  });

  it("formats an emoji-rich share block with scaled doses (Goal 4)", () => {
    const text = formatRecipeForShare(DEFAULT_SIGNATURE_RECIPE, 2);
    expect(text).toContain("☕ Velvet Cocoa Oat Cortado");
    expect(text).toContain("38g in → 68g out");
    expect(text).toContain("180ml Barista Edition Oat Milk");
    expect(text).toContain("The Backyard Barista");
  });

  it("formats a categorized copy-paste grocery list (Goal 2)", () => {
    const list = formatShoppingListText(DEFAULT_SIGNATURE_RECIPE);
    expect(list).toContain("BEANS & ROAST");
    expect(list).toContain("MILK & ALTERNATIVES");
    expect(list).toContain("BREWING EQUIPMENT");
    expect(list).toContain("[ ] Barista Edition Oat Milk");
  });
});
