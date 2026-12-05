import { GoogleGenAI } from "@google/genai";

export interface GeminiModelConfig {
  liveModel: string;
  textModel: string;
  imageModel: string;
}

export function getGeminiConfig(): GeminiModelConfig {
  return {
    liveModel:
      process.env.GEMINI_LIVE_MODEL?.trim() ||
      "gemini-2.5-flash-native-audio-preview-12-2025",
    textModel: process.env.GEMINI_TEXT_MODEL?.trim() || "gemini-2.5-flash",
    imageModel:
      process.env.GEMINI_IMAGE_MODEL?.trim() || "imagen-3.0-generate-002",
  };
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "your_gemini_api_key_here");
}

export function getServerGeminiClient(apiVersion?: "v1alpha" | "v1beta"): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new Error(
      "GEMINI_API_KEY is missing. Add your Gemini API key to .env.local and restart the Next.js server."
    );
  }

  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { httpOptions: { apiVersion } } : {}),
  });
}
