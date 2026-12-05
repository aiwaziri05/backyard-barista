"use client";

import { useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Radio,
  Square,
  Camera,
  CameraOff,
  Send,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from "lucide-react";
import { useGeminiLive } from "@/features/barista-live/useGeminiLive";
import { useBaristaStore } from "@/store/useBaristaStore";

interface LiveBaristaDockProps {
  onAutoSaveRecipe?: (recipeId: string) => void;
}

export function LiveBaristaDock({ onAutoSaveRecipe }: LiveBaristaDockProps) {
  const {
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
  } = useGeminiLive(onAutoSaveRecipe);

  const transcript = useBaristaStore((s) => s.transcript);
  const clearTranscript = useBaristaStore((s) => s.clearTranscript);

  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [liveMessage, setLiveMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const isConnected = status === "connected";
  const isConnecting = status === "connecting";
  const level = Math.max(inputLevel, outputLevel);

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveMessage.trim()) return;
    sendTextTurn(liveMessage);
    setLiveMessage("");
  };

  return (
    <section
      aria-label="Gemini Live Voice Barista"
      className="rounded-2xl border border-[#DFD5C5] bg-[#FCF9F4] p-5 shadow-[0_10px_28px_rgba(30,24,21,0.06)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={`relative flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${
              isConnected
                ? "border-[#385E47] bg-[#385E47] text-[#FCF9F4]"
                : isConnecting
                ? "border-[#C98636] bg-[#FAF0E1] text-[#8E5614]"
                : "border-[#D8CCBA] bg-[#F2EBE0] text-[#1E1815]"
            }`}
          >
            <Radio className="h-5 w-5" />
          </div>

          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl font-semibold text-[#1E1815]">
                Live Voice Barista
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  isConnected
                    ? "bg-[#E7F1EA] text-[#284735]"
                    : isConnecting
                    ? "bg-[#FAF0E1] text-[#8E5614]"
                    : "bg-[#EEE6DA] text-[#5E5046]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isConnected
                      ? "bg-[#385E47]"
                      : isConnecting
                      ? "bg-[#C98636]"
                      : "bg-[#9A8B7C]"
                  }`}
                />
                {isConnected
                  ? "Live Audio"
                  : isConnecting
                  ? "Minting Ephemeral Token..."
                  : "Standby"}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-[#5E5046]">
              Talk hands-free to dial in beans, ratios, and control your Brew Timer via Gemini Live API.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isConnected ? (
            <button
              type="button"
              disabled={isConnecting}
              onClick={() => void connect()}
              className="inline-flex items-center gap-2 rounded-full bg-[#9B4527] px-5 py-2.5 text-sm font-medium text-[#FCF9F4] shadow-[0_6px_16px_rgba(155,69,39,0.24)] transition hover:bg-[#7D351C] disabled:opacity-60"
            >
              <Mic className="h-4 w-4" />
              <span>{isConnecting ? "Connecting..." : "Start Live Barista"}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleMute}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                  muted
                    ? "border-[#A8322D] bg-[#FBECEB] text-[#8E2621]"
                    : "border-[#D8CCBA] bg-[#F6F1E9] text-[#1E1815] hover:bg-[#EEE6DA]"
                }`}
              >
                {muted ? (
                  <>
                    <MicOff className="h-3.5 w-3.5" />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" />
                    <span>Mic On</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void toggleCamera(videoRef.current)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                  cameraActive
                    ? "border-[#385E47] bg-[#E7F1EA] text-[#284735]"
                    : "border-[#D8CCBA] bg-[#F6F1E9] text-[#1E1815] hover:bg-[#EEE6DA]"
                }`}
              >
                {cameraActive ? (
                  <>
                    <CameraOff className="h-3.5 w-3.5" />
                    <span>Stop Dial-In Cam</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5" />
                    <span>Dial-In Camera</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void disconnect()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1E1815] px-4 py-2 text-xs font-medium text-[#FCF9F4] transition hover:bg-[#352B27]"
              >
                <Square className="h-3 w-3 fill-current" />
                <span>End Session</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Acoustic level bar & camera preview when connected */}
      {isConnected && (
        <div className="mt-4 space-y-3 border-t border-[#E6DDD0] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div
                aria-hidden="true"
                className="flex h-6 items-end gap-1"
              >
                {[0.35, 0.7, 1, 0.85, 0.55, 0.9, 0.45].map((weight, idx) => {
                  const barHeight = Math.max(
                    4,
                    Math.round((0.18 + level * weight) * 24)
                  );
                  return (
                    <span
                      key={idx}
                      style={{ height: `${barHeight}px` }}
                      className={`w-1 rounded-full transition-all duration-100 ${
                        outputLevel > inputLevel
                          ? "bg-[#385E47]"
                          : "bg-[#9B4527]"
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-xs text-[#5E5046]">
                {outputLevel > 0.04
                  ? "Barista speaking..."
                  : muted
                  ? "Microphone muted"
                  : "Listening — try saying \"Make a cozy oat cortado\" or \"Start brew timer\""}
              </span>
            </div>

            {activeModel && (
              <span className="tabular-measure text-[11px] text-[#7A6B5E]">
                {activeModel}
              </span>
            )}
          </div>

          {/* Optional Dial-In Camera preview (Goal 6) */}
          <div className={cameraActive ? "block" : "hidden"}>
            <div className="flex flex-col gap-3 rounded-xl border border-[#DFD5C5] bg-[#F6F1E9] p-3 sm:flex-row sm:items-center">
              <video
                ref={videoRef}
                muted
                playsInline
                className="h-28 w-40 rounded-lg border border-[#D8CCBA] bg-[#1E1815] object-cover"
              />
              <div className="text-xs text-[#5E5046]">
                <p className="font-medium text-[#1E1815]">
                  Live Dial-In Camera Active (1 FPS)
                </p>
                <p className="mt-1 leading-relaxed">
                  Point your camera at your ground coffee bed, pour-over bloom,
                  or espresso crema and ask: &ldquo;Is this grind fine enough?&rdquo;
                </p>
              </div>
            </div>
          </div>

          {/* Send a text turn mid-session */}
          <form onSubmit={handleSendText} className="flex gap-2">
            <input
              type="text"
              value={liveMessage}
              onChange={(e) => setLiveMessage(e.target.value)}
              placeholder="Or type to your live barista mid-session..."
              className="flex-1 rounded-xl border border-[#D8CCBA] bg-[#F6F1E9] px-3.5 py-2 text-sm text-[#1E1815] placeholder:text-[#847568]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E1815] px-4 py-2 text-xs font-medium text-[#FCF9F4] transition hover:bg-[#352B27]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}

      {/* Hidden video element ref mount when camera inactive but not connected yet */}
      {!isConnected && (
        <video ref={videoRef} muted playsInline className="hidden" />
      )}

      {error && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#E5BDBB] bg-[#FBECEB] px-3.5 py-2.5 text-xs text-[#8E2621]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      {/* Collapsible Live Transcript */}
      {transcript.length > 0 && (
        <div className="mt-4 border-t border-[#E6DDD0] pt-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setTranscriptOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E5046] hover:text-[#1E1815]"
            >
              {transcriptOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
              <span>Session Transcript ({transcript.length})</span>
            </button>
            <button
              type="button"
              onClick={clearTranscript}
              className="text-xs text-[#7A6B5E] hover:text-[#1E1815]"
            >
              Clear
            </button>
          </div>

          {transcriptOpen && (
            <div className="mt-2.5 max-h-48 space-y-2 overflow-y-auto rounded-xl border border-[#E6DDD0] bg-[#F6F1E9] p-3 text-xs">
              {transcript.map((entry) => (
                <div key={entry.id} className="leading-relaxed">
                  <span
                    className={`mr-2 font-semibold ${
                      entry.speaker === "barista"
                        ? "text-[#9B4527]"
                        : entry.speaker === "system"
                        ? "text-[#385E47]"
                        : "text-[#1E1815]"
                    }`}
                  >
                    {entry.speaker === "barista"
                      ? "Barista"
                      : entry.speaker === "system"
                      ? "Studio"
                      : "You"}
                    :
                  </span>
                  <span className="text-[#3C322C]">{entry.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
