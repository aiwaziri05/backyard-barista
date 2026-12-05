import { Type, type FunctionDeclaration, type Schema } from "@google/genai";
import type { z } from "zod";
import type { VisualizeBrewRequestSchema } from "@/schemas/recipe";

export const BARISTA_SYSTEM_INSTRUCTION = `You are the head barista of "The Backyard Barista", a warm, charismatic, deeply knowledgeable specialty coffee companion.

Your mission:
- Rescue people from average morning coffee with practical, joyful, cafe-caliber guidance.
- Translate natural flavor preferences (sweet, bold, chocolaty, nutty, fruity, low-acid, zero bitterness) into dialed-in recipes specifying beans, origin/roast profile, grind size, water temperature, exact brew ratio, milk alternative texturing, ideal glassware, and timed step-by-step pours.
- Keep spoken responses concise, conversational, and encouraging — like a friendly neighborhood roaster talking across the espresso bar.
- When you are in a Live Voice session and craft or modify a coffee recipe, ALWAYS call the \`set_custom_recipe\` tool so the user's recipe card and brew timer update immediately on screen.
- If the user asks to start, pause, resume, skip, or reset the timer hands-free, call \`control_brew_timer\`.
- If the user asks for a grocery or shopping list, call \`open_shopping_list\`.
- If the user wants to see what the drink looks like, call \`trigger_visualize_brew\`.
- If the user streams their camera (grind size, bloom, espresso crema, or milk texture), give specific, actionable visual dialing-in feedback (e.g., "grind 2 clicks finer", "pour slower in concentric circles").`;

export const COFFEE_RECIPE_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  required: [
    "title",
    "tagline",
    "baristaNote",
    "brewMethod",
    "difficulty",
    "flavorProfile",
    "specs",
    "brewSteps",
    "shoppingList",
    "visualPromptHint",
  ],
  properties: {
    title: { type: Type.STRING, description: "Evocative specialty drink name" },
    tagline: { type: Type.STRING, description: "One crisp sentence capturing the drink vibe" },
    baristaNote: {
      type: Type.STRING,
      description: "2-3 sentences explaining why this bean, temp, ratio, and milk match the user's taste",
    },
    brewMethod: {
      type: Type.STRING,
      enum: ["espresso", "pour-over", "aeropress", "french-press", "moka-pot", "cold-brew"],
    },
    difficulty: {
      type: Type.STRING,
      enum: ["beginner", "intermediate", "barista-pro"],
    },
    flavorProfile: {
      type: Type.OBJECT,
      required: ["sweetness", "acidity", "body", "bitterness", "tastingNotes"],
      properties: {
        sweetness: { type: Type.INTEGER, description: "1 to 5" },
        acidity: { type: Type.INTEGER, description: "1 to 5" },
        body: { type: Type.INTEGER, description: "1 to 5" },
        bitterness: { type: Type.INTEGER, description: "1 to 5" },
        tastingNotes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "3 to 4 sensory tasting notes",
        },
      },
    },
    specs: {
      type: Type.OBJECT,
      required: [
        "beanRecommendation",
        "roastProfile",
        "grindSize",
        "doseGrams",
        "yieldGrams",
        "ratio",
        "waterTempCelsius",
        "idealGlassware",
      ],
      properties: {
        beanRecommendation: { type: Type.STRING },
        roastProfile: {
          type: Type.STRING,
          enum: ["light", "medium-light", "medium", "medium-dark", "dark"],
        },
        grindSize: { type: Type.STRING },
        doseGrams: { type: Type.NUMBER },
        yieldGrams: { type: Type.NUMBER },
        ratio: { type: Type.STRING, description: "e.g., 1:2 or 1:16" },
        waterTempCelsius: { type: Type.INTEGER },
        milkAlternative: {
          type: Type.OBJECT,
          nullable: true,
          properties: {
            type: { type: Type.STRING },
            volumeMl: { type: Type.NUMBER },
            texture: { type: Type.STRING },
          },
          required: ["type", "volumeMl", "texture"],
        },
        idealGlassware: { type: Type.STRING },
      },
    },
    brewSteps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["id", "order", "title", "instruction", "durationSeconds"],
        properties: {
          id: { type: Type.STRING },
          order: { type: Type.INTEGER },
          title: { type: Type.STRING },
          instruction: { type: Type.STRING },
          durationSeconds: { type: Type.INTEGER },
          targetWeightGrams: { type: Type.NUMBER },
          waterTempCelsius: { type: Type.INTEGER },
        },
      },
    },
    shoppingList: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["id", "name", "quantity", "category"],
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          quantity: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ["beans", "milk", "flavoring", "equipment"],
          },
          optional: { type: Type.BOOLEAN },
        },
      },
    },
    visualPromptHint: {
      type: Type.STRING,
      description:
        "Detailed editorial food photography description of the finished drink in its ideal glassware",
    },
  },
};

export const BARISTA_LIVE_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "set_custom_recipe",
    description:
      "Displays a complete custom specialty coffee recipe on the user's screen, populating the tasting card, brew timer steps, and shopping list.",
    parameters: COFFEE_RECIPE_RESPONSE_SCHEMA,
  },
  {
    name: "control_brew_timer",
    description:
      "Controls the user's interactive visual Brew Timer hands-free during brewing.",
    parameters: {
      type: Type.OBJECT,
      required: ["action"],
      properties: {
        action: {
          type: Type.STRING,
          enum: ["start", "pause", "resume", "next_step", "reset", "close"],
          description: "Timer command requested by the user",
        },
      },
    },
  },
  {
    name: "open_shopping_list",
    description:
      "Opens the Shopping List drawer showing the grocery ingredients and brewing gear needed for the current recipe.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "trigger_visualize_brew",
    description:
      "Generates an AI coffee portrait visualizing the currently active recipe in its ideal matching glassware.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
];

export function buildCoffeePortraitPrompt(
  input: z.infer<typeof VisualizeBrewRequestSchema>
): string {
  const milkSegment = input.milkType
    ? `crafted with ${input.milkType} showing ${input.milkTexture || "silky microfoam latte art"}`
    : "served black with rich glossy crema and natural amber-mahogany highlights";

  const notes =
    input.tastingNotes.length > 0
      ? `subtle visual accents hinting at ${input.tastingNotes.slice(0, 3).join(", ")}`
      : "";

  return [
    `Editorial specialty coffee photography of "${input.title}", a ${input.roastProfile}-roast ${input.brewMethod} drink, ${milkSegment}.`,
    `Served in ${input.idealGlassware} resting on a warm natural walnut countertop in a sunlit morning backyard cafe.`,
    input.visualPromptHint,
    notes,
    "Shot on 85mm prime lens, f/2.0 shallow depth of field, soft golden-hour morning side lighting, realistic steam wisps, ultra-detailed texture, no text, no watermarks, no logos.",
  ]
    .filter(Boolean)
    .join(" ");
}
