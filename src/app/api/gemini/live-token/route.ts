import { NextResponse } from "next/server";
import { Modality } from "@google/genai";
import {
  getGeminiConfig,
  getServerGeminiClient,
  isGeminiConfigured,
} from "@/lib/gemini/serverClient";
import {
  BARISTA_LIVE_FUNCTION_DECLARATIONS,
  BARISTA_SYSTEM_INSTRUCTION,
} from "@/lib/gemini/prompts";
import { checkRateLimit, getClientKey } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const limit = checkRateLimit(getClientKey(request, "live-token"), 15, 5 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many live session requests. Please wait ${limit.retryAfterSeconds}s before starting another barista session.`,
      },
      { status: 429 }
    );
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured yet. Copy .env.example to .env.local, paste your Gemini Live API key, and restart the dev server.",
        code: "MISSING_API_KEY",
      },
      { status: 503 }
    );
  }

  try {
    const config = getGeminiConfig();
    const ai = getServerGeminiClient("v1alpha");
    const now = Date.now();
    const expireTime = new Date(now + 30 * 60_000).toISOString();
    const newSessionExpireTime = new Date(now + 2 * 60_000).toISOString();

    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        liveConnectConstraints: {
          model: config.liveModel,
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: {
              parts: [{ text: BARISTA_SYSTEM_INSTRUCTION }],
            },
            tools: [
              {
                functionDeclarations: BARISTA_LIVE_FUNCTION_DECLARATIONS,
              },
            ],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
        },
        httpOptions: { apiVersion: "v1alpha" },
      },
    });

    if (!token.name) {
      return NextResponse.json(
        { error: "Gemini AuthTokens API returned an empty ephemeral token." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      token: token.name,
      model: config.liveModel,
      expiresAt: expireTime,
    });
  } catch (err) {
    console.error("[live-token] Failed to mint ephemeral token:", err);
    const message =
      err instanceof Error ? err.message : "Unable to create Gemini Live token.";
    return NextResponse.json(
      {
        error: `Failed to mint Gemini Live ephemeral token: ${message}`,
      },
      { status: 500 }
    );
  }
}
