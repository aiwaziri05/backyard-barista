"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GoogleGenAI, Modality, type LiveServerMessage, type Session } from "@google/genai";
import {
  LiveAudioPlayer,
  LiveAudioRecorder,
  LiveCameraSampler,
} from "@/features/barista-live/audioPipeline";
import { CoffeeRecipeSchema } from "@/schemas/recipe";
import {
  useBaristaStore,
  type TimerVoiceAction,
} from "@/store/useBaristaStore";

export type LiveConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "error";

export function useGeminiLive(onAutoSaveRecipe?: (recipeId: string) => void) {
  const [status, setStatus] = useState<LiveConnectionStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [inputLevel, setInputLevel] = useState(0);
  const [outputLevel, setOutputLevel] = useState(0);
  const [activeModel, setActiveModel] = useState<string | null>(null);

  const sessionRef = useRef<Session | null>(null);
  const recorderRef = useRef<LiveAudioRecorder | null>(null);
  const playerRef = useRef<LiveAudioPlayer | null>(null);
  const cameraRef = useRef<LiveCameraSampler | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  const setActiveRecipe = useBaristaStore((s) => s.setActiveRecipe);
  const dispatchTimerCommand = useBaristaStore((s) => s.dispatchTimerCommand);
  const setShoppingDrawerOpen = useBaristaStore((s) => s.setShoppingDrawerOpen);
  const requestVisualizeBrew = useBaristaStore((s) => s.requestVisualizeBrew);
  const appendTranscript = useBaristaStore((s) => s.appendTranscript);
  const showToast = useBaristaStore((s) => s.showToast);

  const handleServerMessage = useCallback(
    (message: LiveServerMessage) => {
      // 1. Barge-in interruption: clear buffered audio immediately
      if (message.serverContent?.interrupted) {
        playerRef.current?.interrupt();
        setOutputLevel(0);
      }

      // 2. Incoming audio chunks from the barista
      const parts = message.serverContent?.modelTurn?.parts;
      if (parts) {
        for (const part of parts) {
          if (part.inlineData?.data) {
            playerRef.current?.enqueueBase64Pcm(
              part.inlineData.data,
              (rms) => setOutputLevel(rms)
            );
          }
          if (part.text) {
            appendTranscript("barista", part.text);
          }
        }
      }

      // 3. Live input/output audio transcriptions
      const inputTranscript = message.serverContent?.inputTranscription?.text;
      if (inputTranscript) {
        appendTranscript("user", inputTranscript);
      }
      const outputTranscript = message.serverContent?.outputTranscription?.text;
      if (outputTranscript) {
        appendTranscript("barista", outputTranscript);
      }

      if (message.serverContent?.turnComplete) {
        setOutputLevel(0);
      }

      // 4. Function / Tool calling to drive the Backyard Barista UI live
      const functionCalls = message.toolCall?.functionCalls;
      if (functionCalls && functionCalls.length > 0 && sessionRef.current) {
        const responses = functionCalls.map((call) => {
          const callId = call.id ?? `call-${Date.now()}`;
          const name = call.name ?? "";
          const args = (call.args ?? {}) as Record<string, unknown>;

          if (name === "set_custom_recipe") {
            const parsed = CoffeeRecipeSchema.safeParse(args);
            if (parsed.success) {
              const nowIso = new Date().toISOString();
              const recipe = {
                ...parsed.data,
                id: `brew-${crypto.randomUUID()}`,
                isFavorite: false,
                createdAt: nowIso,
                updatedAt: nowIso,
              };
              setActiveRecipe(recipe);
              appendTranscript(
                "system",
                `Loaded custom recipe: ${recipe.title}`
              );
              showToast(`Barista crafted "${recipe.title}"`, "success");
              onAutoSaveRecipe?.(recipe.id);
              return {
                id: callId,
                name,
                response: {
                  status: "displayed",
                  title: recipe.title,
                  totalSteps: recipe.brewSteps.length,
                },
              };
            }
            return {
              id: callId,
              name,
              response: {
                status: "validation_error",
                details: "Recipe payload missing required fields.",
              },
            };
          }

          if (name === "control_brew_timer") {
            const action = String(args.action || "start") as TimerVoiceAction;
            dispatchTimerCommand(action);
            appendTranscript("system", `Brew Timer command: ${action}`);
            return {
              id: callId,
              name,
              response: { status: "ok", action },
            };
          }

          if (name === "open_shopping_list") {
            setShoppingDrawerOpen(true);
            appendTranscript("system", "Opened Shopping List drawer");
            return {
              id: callId,
              name,
              response: { status: "opened" },
            };
          }

          if (name === "trigger_visualize_brew") {
            requestVisualizeBrew();
            appendTranscript("system", "Generating AI Coffee Portrait");
            return {
              id: callId,
              name,
              response: { status: "generating_portrait" },
            };
          }

          return {
            id: callId,
            name,
            response: { status: "unknown_tool" },
          };
        });

        sessionRef.current.sendToolResponse({
          functionResponses: responses,
        });
      }
    },
    [
      appendTranscript,
      dispatchTimerCommand,
      onAutoSaveRecipe,
      requestVisualizeBrew,
      setActiveRecipe,
      setShoppingDrawerOpen,
      showToast,
    ]
  );

  const disconnect = useCallback(async () => {
    cameraRef.current?.stop(videoElRef.current);
    cameraRef.current = null;
    setCameraActive(false);

    if (recorderRef.current) {
      await recorderRef.current.stop();
      recorderRef.current = null;
    }

    if (playerRef.current) {
      await playerRef.current.close();
      playerRef.current = null;
    }

    if (sessionRef.current) {
      try {
        sessionRef.current.close();
      } catch {
        // ignore close errors
      }
      sessionRef.current = null;
    }

    setInputLevel(0);
    setOutputLevel(0);
    setStatus("idle");
  }, []);

  const connect = useCallback(async () => {
    if (status === "connecting" || status === "connected") return;

    setError(null);
    setStatus("connecting");

    try {
      // 1. Mint a short-lived single-use ephemeral token from Next.js server
      const res = await fetch("/api/gemini/live-token", { method: "POST" });
      const data = (await res.json()) as {
        token?: string;
        model?: string;
        error?: string;
      };

      if (!res.ok || !data.token || !data.model) {
        throw new Error(data.error || "Unable to obtain Gemini Live token.");
      }

      setActiveModel(data.model);
      playerRef.current = new LiveAudioPlayer();

      // 2. Connect directly to Gemini Live WebSocket using the ephemeral token
      const ai = new GoogleGenAI({
        apiKey: data.token,
        httpOptions: { apiVersion: "v1alpha" },
      });

      const session = await ai.live.connect({
        model: data.model,
        config: {
          responseModalities: [Modality.AUDIO],
        },
        callbacks: {
          onopen: () => {
            setStatus("connected");
            appendTranscript(
              "system",
              "Connected to Live Barista. Speak naturally about what you want to brew."
            );
          },
          onmessage: handleServerMessage,
          onerror: (event) => {
            console.error("[GeminiLive] WebSocket error:", event);
            setError("Live Barista connection interrupted. Please reconnect.");
            setStatus("error");
          },
          onclose: () => {
            setStatus("idle");
            setInputLevel(0);
            setOutputLevel(0);
          },
        },
      });

      sessionRef.current = session;

      // 3. Start 16kHz PCM microphone capture
      const recorder = new LiveAudioRecorder();
      recorderRef.current = recorder;
      await recorder.start((base64Pcm, rms) => {
        setInputLevel(rms);
        if (!base64Pcm || !sessionRef.current) return;
        sessionRef.current.sendRealtimeInput({
          audio: {
            data: base64Pcm,
            mimeType: "audio/pcm;rate=16000",
          },
        });
      });

      showToast("Live Barista connected — say hello!", "success");
    } catch (err) {
      console.error("[GeminiLive] Failed to start session:", err);
      const message =
        err instanceof Error
          ? err.message
          : "Could not start Gemini Live session.";
      setError(message);
      setStatus("error");
      await disconnect();
      setStatus("error");
    }
  }, [appendTranscript, disconnect, handleServerMessage, showToast, status]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      recorderRef.current?.setMuted(next);
      if (next) setInputLevel(0);
      return next;
    });
  }, []);

  const toggleCamera = useCallback(
    async (videoEl: HTMLVideoElement | null) => {
      videoElRef.current = videoEl;
      if (cameraActive) {
        cameraRef.current?.stop(videoEl);
        cameraRef.current = null;
        setCameraActive(false);
        appendTranscript("system", "Dial-in camera coach stopped.");
        return;
      }

      if (!sessionRef.current || !videoEl) {
        showToast("Start a Live Barista session before enabling the camera.", "info");
        return;
      }

      try {
        const sampler = new LiveCameraSampler();
        cameraRef.current = sampler;
        await sampler.start(videoEl, (base64Jpeg) => {
          sessionRef.current?.sendRealtimeInput({
            video: {
              data: base64Jpeg,
              mimeType: "image/jpeg",
            },
          });
        });
        setCameraActive(true);
        appendTranscript(
          "system",
          "Camera coach active — show your grind, bloom, or espresso crema."
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Camera permission denied.";
        showToast(msg, "error");
      }
    },
    [appendTranscript, cameraActive, showToast]
  );

  const sendTextTurn = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !sessionRef.current) return;
      appendTranscript("user", trimmed);
      sessionRef.current.sendClientContent({
        turns: [{ role: "user", parts: [{ text: trimmed }] }],
        turnComplete: true,
      });
    },
    [appendTranscript]
  );

  useEffect(() => {
    return () => {
      void disconnect();
    };
  }, [disconnect]);

  return {
    status,
    error,
    muted,
    cameraActive,
    inputLevel,
    outputLevel,
    activeModel,
    connect,
    disconnect,
    toggleMute,
    toggleCamera,
    sendTextTurn,
  };
}
