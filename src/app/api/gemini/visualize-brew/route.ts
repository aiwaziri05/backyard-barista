import { NextResponse } from "next/server";
import {
  getGeminiConfig,
  getServerGeminiClient,
  isGeminiConfigured,
} from "@/lib/gemini/serverClient";
import { buildCoffeePortraitPrompt } from "@/lib/gemini/prompts";
import { VisualizeBrewRequestSchema } from "@/schemas/recipe";
import { checkRateLimit, getClientKey } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const limit = checkRateLimit(
    getClientKey(request, "visualize"),
    10,
    10 * 60_000
  );
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Image generation limit reached. Try again in ${limit.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured. Add your Gemini API key to .env.local to visualize brews.",
        code: "MISSING_API_KEY",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = VisualizeBrewRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid recipe details for brew visualization." },
        { status: 400 }
      );
    }

    const prompt = buildCoffeePortraitPrompt(parsed.data);
    const { imageModel } = getGeminiConfig();
    const ai = getServerGeminiClient();

    // Primary path: Imagen models via generateImages
    if (imageModel.toLowerCase().includes("imagen")) {
      const result = await ai.models.generateImages({
        model: imageModel,
        prompt,
        config: {
          numberOfImages: 1,
          aspectRatio: "4:3",
          outputMimeType: "image/jpeg",
        },
      });

      const imageBytes = result.generatedImages?.[0]?.image?.imageBytes;
      if (imageBytes) {
        return NextResponse.json({
          imageDataUrl: `data:image/jpeg;base64,${imageBytes}`,
          promptUsed: prompt,
          model: imageModel,
        });
      }
    }

    // Fallback / Gemini native image-generation models (e.g. gemini-2.5-flash-image)
    const fallbackModel = imageModel.toLowerCase().includes("imagen")
      ? "gemini-2.5-flash-image"
      : imageModel;

    const contentResult = await ai.models.generateContent({
      model: fallbackModel,
      contents: prompt,
      config: {
        responseModalities: ["IMAGE"],
      },
    });

    const parts = contentResult.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType || "image/png";
        return NextResponse.json({
          imageDataUrl: `data:${mime};base64,${part.inlineData.data}`,
          promptUsed: prompt,
          model: fallbackModel,
        });
      }
    }

    return NextResponse.json(
      {
        error:
          "Image generation returned no image data. Verify your GEMINI_IMAGE_MODEL setting and billing/tier access.",
      },
      { status: 502 }
    );
  } catch (err) {
    console.error("[visualize-brew] Error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to generate AI coffee portrait.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
