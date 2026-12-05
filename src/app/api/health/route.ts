import { NextResponse } from "next/server";
import { getGeminiConfig, isGeminiConfigured } from "@/lib/gemini/serverClient";

export async function GET() {
  const firebaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );

  return NextResponse.json({
    status: "ok",
    geminiConfigured: isGeminiConfigured(),
    firebaseConfigured,
    models: getGeminiConfig(),
  });
}
