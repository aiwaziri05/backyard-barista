import { NextResponse } from "next/server";
import {
  getGeminiConfig,
  getServerGeminiClient,
  isGeminiConfigured,
} from "@/lib/gemini/serverClient";
import {
  BARISTA_SYSTEM_INSTRUCTION,
  COFFEE_RECIPE_RESPONSE_SCHEMA,
} from "@/lib/gemini/prompts";
import {
  CoffeeRecipeSchema,
  CraftRecipeRequestSchema,
} from "@/schemas/recipe";
import { checkRateLimit, getClientKey } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const limit = checkRateLimit(getClientKey(request, "craft"), 25, 5 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit reached. Try crafting another cup in ${limit.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured. Copy .env.example to .env.local, add your Gemini API key, and restart the server.",
        code: "MISSING_API_KEY",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = CraftRecipeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid recipe request." },
        { status: 400 }
      );
    }

    const { prompt, preferences } = parsed.data;
    const prefSummary = [
      preferences?.brewMethod ? `Preferred brew method: ${preferences.brewMethod}` : "",
      preferences?.roastProfile ? `Preferred roast profile: ${preferences.roastProfile}` : "",
      preferences?.milkType ? `Milk choice: ${preferences.milkType}` : "",
      preferences?.flavorTags?.length
        ? `Flavor preferences: ${preferences.flavorTags.join(", ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const userPrompt = [
      "Craft a complete specialty coffee recipe tailored to this guest's craving:",
      `"${prompt}"`,
      prefSummary ? `\nAdditional quick-selected preferences:\n${prefSummary}` : "",
      "\nInclude realistic specialty ratios, exact step-by-step timed brew steps (with blooming/extraction timings), and a structured shopping list covering beans, milk/flavorings, and brewing equipment.",
    ].join("\n");

    const { textModel } = getGeminiConfig();
    const ai = getServerGeminiClient();

    const response = await ai.models.generateContent({
      model: textModel,
      contents: userPrompt,
      config: {
        systemInstruction: BARISTA_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: COFFEE_RECIPE_RESPONSE_SCHEMA,
        temperature: 0.75,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        { error: "The barista returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    const rawJson = JSON.parse(rawText);
    const validated = CoffeeRecipeSchema.safeParse(rawJson);

    if (!validated.success) {
      console.error("[craft-recipe] Zod validation failed:", validated.error.flatten());
      return NextResponse.json(
        { error: "Generated recipe had an unexpected format. Please try crafting again." },
        { status: 502 }
      );
    }

    const nowIso = new Date().toISOString();
    const recipe = {
      ...validated.data,
      id: `brew-${crypto.randomUUID()}`,
      isFavorite: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    return NextResponse.json({ recipe, model: textModel });
  } catch (err) {
    console.error("[craft-recipe] Error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to craft custom coffee recipe.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
