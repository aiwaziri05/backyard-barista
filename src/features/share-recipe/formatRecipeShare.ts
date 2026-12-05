import type { CoffeeRecipe } from "@/schemas/recipe";

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins}m`;
  return `${mins}m ${secs}s`;
}

export function getTotalBrewSeconds(recipe: CoffeeRecipe): number {
  return recipe.brewSteps.reduce((acc, step) => acc + step.durationSeconds, 0);
}

/**
 * Goal 4: Formats a recipe into an emoji-rich, structured text block
 * ready to paste into Slack, WhatsApp, or social posts.
 */
export function formatRecipeForShare(
  recipe: CoffeeRecipe,
  doseScale = 1
): string {
  const scaledDose = Math.round(recipe.specs.doseGrams * doseScale * 10) / 10;
  const scaledYield = Math.round(recipe.specs.yieldGrams * doseScale);
  const totalTime = formatDuration(getTotalBrewSeconds(recipe));
  const notes = recipe.flavorProfile.tastingNotes.join(" · ");

  const milkLine = recipe.specs.milkAlternative
    ? `🥛 Milk: ${Math.round(recipe.specs.milkAlternative.volumeMl * doseScale)}ml ${recipe.specs.milkAlternative.type} (${recipe.specs.milkAlternative.texture})`
    : `🖤 Served Black`;

  const stepsBlock = recipe.brewSteps
    .map((step) => {
      const weightTag =
        typeof step.targetWeightGrams === "number" && step.targetWeightGrams > 0
          ? ` → ${Math.round(step.targetWeightGrams * doseScale)}g`
          : "";
      return `  ${step.order}. ${step.title} (${formatDuration(step.durationSeconds)}${weightTag}) — ${step.instruction}`;
    })
    .join("\n");

  return [
    `☕ ${recipe.title}`,
    `✨ "${recipe.tagline}"`,
    ``,
    `🎨 Tasting Notes: ${notes}`,
    `🫘 Beans: ${recipe.specs.beanRecommendation} (${recipe.specs.roastProfile} roast)`,
    `⚙️ Method & Ratio: ${recipe.brewMethod.toUpperCase()} · ${scaledDose}g in → ${scaledYield}g out (${recipe.specs.ratio}) @ ${recipe.specs.waterTempCelsius}°C`,
    `🌪️ Grind: ${recipe.specs.grindSize}`,
    milkLine,
    `🥃 Glassware: ${recipe.specs.idealGlassware}`,
    `⏱️ Total Time: ${totalTime}`,
    ``,
    `📋 Brew Steps:`,
    stepsBlock,
    ``,
    `💬 Barista Note: ${recipe.baristaNote}`,
    `— Crafted with The Backyard Barista ☕`,
  ].join("\n");
}

/**
 * Goal 2: Formats the recipe shopping list into a clean, copy-paste-ready
 * grocery & equipment checklist.
 */
export function formatShoppingListText(recipe: CoffeeRecipe): string {
  const groups: Record<string, typeof recipe.shoppingList> = {
    beans: [],
    milk: [],
    flavoring: [],
    equipment: [],
  };

  for (const item of recipe.shoppingList) {
    groups[item.category]?.push(item);
  }

  const sectionLabels: Record<string, string> = {
    beans: "BEANS & ROAST",
    milk: "MILK & ALTERNATIVES",
    flavoring: "FLAVORINGS & GARNISH",
    equipment: "BREWING EQUIPMENT",
  };

  const lines: string[] = [
    `Shopping List — ${recipe.title}`,
    `Method: ${recipe.brewMethod} | Glassware: ${recipe.specs.idealGlassware}`,
    "",
  ];

  for (const key of ["beans", "milk", "flavoring", "equipment"] as const) {
    const items = groups[key];
    if (!items || items.length === 0) continue;
    lines.push(sectionLabels[key]);
    for (const item of items) {
      const opt = item.optional ? " (optional)" : "";
      lines.push(`[ ] ${item.name} — ${item.quantity}${opt}`);
    }
    lines.push("");
  }

  return lines.join("\n").trim();
}
