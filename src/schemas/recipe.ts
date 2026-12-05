import { z } from "zod";

export const BrewMethodSchema = z.enum([
  "espresso",
  "pour-over",
  "aeropress",
  "french-press",
  "moka-pot",
  "cold-brew",
]);

export const RoastProfileSchema = z.enum([
  "light",
  "medium-light",
  "medium",
  "medium-dark",
  "dark",
]);

export const DifficultySchema = z.enum([
  "beginner",
  "intermediate",
  "barista-pro",
]);

export const BrewStepSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().min(1),
  title: z.string().min(1),
  instruction: z.string().min(1),
  durationSeconds: z.number().int().min(5).max(3600),
  targetWeightGrams: z.number().min(0).optional(),
  waterTempCelsius: z.number().min(4).max(100).optional(),
});

export const ShoppingItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  quantity: z.string().min(1),
  category: z.enum(["beans", "milk", "flavoring", "equipment"]),
  optional: z.boolean().optional(),
});

export const FlavorProfileSchema = z.object({
  sweetness: z.number().min(1).max(5),
  acidity: z.number().min(1).max(5),
  body: z.number().min(1).max(5),
  bitterness: z.number().min(1).max(5),
  tastingNotes: z.array(z.string().min(1)).min(1).max(6),
});

export const MilkAlternativeSchema = z.object({
  type: z.string().min(1),
  volumeMl: z.number().min(0),
  texture: z.string().min(1),
});

export const CoffeeSpecsSchema = z.object({
  beanRecommendation: z.string().min(1),
  roastProfile: RoastProfileSchema,
  grindSize: z.string().min(1),
  doseGrams: z.number().positive(),
  yieldGrams: z.number().positive(),
  ratio: z.string().min(1),
  waterTempCelsius: z.number().min(4).max(100),
  milkAlternative: MilkAlternativeSchema.optional().nullable(),
  idealGlassware: z.string().min(1),
});

export const CoffeeRecipeSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1),
  tagline: z.string().min(1),
  baristaNote: z.string().min(1),
  brewMethod: BrewMethodSchema,
  difficulty: DifficultySchema,
  flavorProfile: FlavorProfileSchema,
  specs: CoffeeSpecsSchema,
  brewSteps: z.array(BrewStepSchema).min(2).max(10),
  shoppingList: z.array(ShoppingItemSchema).min(2).max(20),
  visualPromptHint: z.string().min(1),
  portraitUrl: z.string().optional(),
  isFavorite: z.boolean().default(false),
  userNotes: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const CraftRecipeRequestSchema = z.object({
  prompt: z.string().trim().min(3, "Tell the barista what you are craving.").max(1000),
  preferences: z
    .object({
      brewMethod: z.string().optional(),
      roastProfile: z.string().optional(),
      milkType: z.string().optional(),
      flavorTags: z.array(z.string()).optional(),
    })
    .optional(),
});

export const VisualizeBrewRequestSchema = z.object({
  title: z.string().min(1),
  brewMethod: BrewMethodSchema,
  roastProfile: RoastProfileSchema,
  idealGlassware: z.string().min(1),
  milkType: z.string().optional(),
  milkTexture: z.string().optional(),
  tastingNotes: z.array(z.string()).default([]),
  visualPromptHint: z.string().min(1),
});

export type BrewMethod = z.infer<typeof BrewMethodSchema>;
export type RoastProfile = z.infer<typeof RoastProfileSchema>;
export type BrewStep = z.infer<typeof BrewStepSchema>;
export type ShoppingItem = z.infer<typeof ShoppingItemSchema>;
export type CoffeeRecipe = z.infer<typeof CoffeeRecipeSchema>;

export const STARTER_PROMPT_EXAMPLE =
  "I really want a morning drink that's super strong but not too bitter. I love rich chocolaty and nutty flavors, but I hate sour or fruity notes. I'm using an oat milk alternative and have some dark roast beans. Give me something cozy!";

export const DEFAULT_SIGNATURE_RECIPE: CoffeeRecipe = {
  id: "signature-velvet-cocoa-oat-cortado",
  title: "Velvet Cocoa Oat Cortado",
  tagline: "Dense bittersweet chocolate meets toasted oat silk — zero harsh edge.",
  baristaNote:
    "Pulling your dark roast slightly cooler at 90°C and cutting the shot early (a 1:1.8 ristretto) locks in syrupy fudge and roasted hazelnut notes while leaving astringent bitterness behind. Barista oat milk steamed gently to 58°C amplifies natural sweetness without scorching.",
  brewMethod: "espresso",
  difficulty: "intermediate",
  flavorProfile: {
    sweetness: 4,
    acidity: 1,
    body: 5,
    bitterness: 2,
    tastingNotes: ["Dark Cocoa", "Toasted Hazelnut", "Brown Sugar", "Velvet Oat"],
  },
  specs: {
    beanRecommendation: "Brazil Mogiana or Sumatra Mandheling — Full-City+ Dark Roast",
    roastProfile: "dark",
    grindSize: "Fine espresso (powdered sugar with slight grit)",
    doseGrams: 19,
    yieldGrams: 34,
    ratio: "1:1.8",
    waterTempCelsius: 90,
    milkAlternative: {
      type: "Barista Edition Oat Milk",
      volumeMl: 90,
      texture: "Glossy microfoam (wet paint, 58°C max)",
    },
    idealGlassware: "4.5oz faceted Gibraltar cortado glass",
  },
  brewSteps: [
    {
      id: "step-1",
      order: 1,
      title: "Prep & Warm Glassware",
      instruction:
        "Dose 19g finely ground dark roast into a dry basket, distribute evenly, tamp level at 15kg, and pre-warm your Gibraltar glass with hot water.",
      durationSeconds: 30,
      targetWeightGrams: 19,
      waterTempCelsius: 90,
    },
    {
      id: "step-2",
      order: 2,
      title: "Pre-Infusion Bloom",
      instruction:
        "Engage low-pressure pre-infusion until the first dark tiger-striped drops kiss the bottom of the portafilter.",
      durationSeconds: 8,
      targetWeightGrams: 4,
      waterTempCelsius: 90,
    },
    {
      id: "step-3",
      order: 3,
      title: "Ristretto Extraction",
      instruction:
        "Pull a slow, syrupy ristretto at 90°C. Cut the shot right at 34g yield to keep sweetness high and avoid late-shot bitterness.",
      durationSeconds: 24,
      targetWeightGrams: 34,
      waterTempCelsius: 90,
    },
    {
      id: "step-4",
      order: 4,
      title: "Texture Barista Oat Milk",
      instruction:
        "Purge the steam wand, aerate 90ml cold barista oat milk for 3 seconds, then vortex gently until the pitcher feels warmly comfortable (58°C).",
      durationSeconds: 25,
      waterTempCelsius: 58,
    },
    {
      id: "step-5",
      order: 5,
      title: "Pour & Dust with Cacao",
      instruction:
        "Swirl the espresso crema, pour steamed oat milk from 5cm high to integrate, drop close for a crisp heart, and finish with a whisper of raw cocoa.",
      durationSeconds: 18,
      targetWeightGrams: 124,
    },
  ],
  shoppingList: [
    {
      id: "item-1",
      name: "Fresh Dark Roast Beans (Brazil / Sumatra chocolate-forward blend)",
      quantity: "250g whole-bean bag (19g per drink)",
      category: "beans",
    },
    {
      id: "item-2",
      name: "Barista Edition Oat Milk (formulated for steaming)",
      quantity: "1L carton (90ml per drink)",
      category: "milk",
    },
    {
      id: "item-3",
      name: "Unsweetened Dutch-Process Cocoa Powder",
      quantity: "1 small tin (pinch for garnish)",
      category: "flavoring",
      optional: true,
    },
    {
      id: "item-4",
      name: "Espresso Machine with Steam Wand (or Moka Pot + Handheld Frother)",
      quantity: "1 unit",
      category: "equipment",
    },
    {
      id: "item-5",
      name: "0.1g Digital Coffee Scale & 4.5oz Gibraltar Glass",
      quantity: "1 set",
      category: "equipment",
    },
  ],
  visualPromptHint:
    "Close-up editorial specialty coffee photo of a rich oat milk cortado in a 4.5oz faceted Gibraltar glass with velvety rosetta microfoam and a subtle dusting of dark cacao powder, warm golden morning sunlight on a weathered walnut table, shallow depth of field.",
  isFavorite: false,
  createdAt: new Date("2026-12-05T08:00:00.000Z").toISOString(),
  updatedAt: new Date("2026-12-05T08:00:00.000Z").toISOString(),
};
