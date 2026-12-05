"use client";

import { useEffect, useState } from "react";
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  CheckCircle2,
  Droplets,
  Thermometer,
} from "lucide-react";
import { useBrewTimer } from "@/features/brew-timer/useBrewTimer";
import { useBaristaStore } from "@/store/useBaristaStore";
import { formatDuration } from "@/features/share-recipe/formatRecipeShare";

function formatClock(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function BrewTimerModal() {
  const open = useBaristaStore((s) => s.timerModalOpen);
  const setOpen = useBaristaStore((s) => s.setTimerModalOpen);
  const recipe = useBaristaStore((s) => s.activeRecipe);
  const doseScale = useBaristaStore((s) => s.doseScale);
  const timerCommand = useBaristaStore((s) => s.timerCommand);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const timer = useBrewTimer(recipe.brewSteps, soundEnabled);

  // Execute voice commands dispatched by Gemini Live tool calling
  useEffect(() => {
    if (!timerCommand) return;
    switch (timerCommand.action) {
      case "start":
      case "resume":
        timer.start();
        break;
      case "pause":
        timer.pause();
        break;
      case "next_step":
        timer.nextStep();
        break;
      case "reset":
        timer.reset();
        break;
      case "close":
        setOpen(false);
        break;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerCommand?.nonce]);

  if (!open) return null;

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - timer.stepProgress);
  const activeStep = timer.currentStep;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="brew-timer-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1815]/55 p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#DFD5C5] bg-[#FCF9F4] shadow-[0_28px_72px_rgba(30,24,21,0.32)]">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[#E6DDD0] px-6 py-4">
          <div>
            <h2
              id="brew-timer-heading"
              className="font-display text-2xl font-semibold text-[#1E1815]"
            >
              {recipe.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#5E5046]">
              Interactive {recipe.brewMethod.toUpperCase()} Guide · Step{" "}
              <span className="tabular-measure font-medium text-[#1E1815]">
                {timer.stepIndex + 1}/{recipe.brewSteps.length}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? "Mute timer chimes" : "Enable timer chimes"}
              className="rounded-full border border-[#D8CCBA] bg-[#F6F1E9] p-2 text-[#5E5046] hover:text-[#1E1815]"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close brew timer"
              className="rounded-full border border-[#D8CCBA] bg-[#F6F1E9] p-2 text-[#5E5046] hover:text-[#1E1815]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main countdown + active step instruction */}
        <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-12">
          <div className="flex flex-col items-center justify-center md:col-span-5">
            <div className="relative flex h-52 w-52 items-center justify-center">
              <svg className="h-52 w-52 -rotate-90" viewBox="0 0 200 200">
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="#E8DFD1"
                  strokeWidth="10"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={
                    timer.status === "completed" ? "#385E47" : "#9B4527"
                  }
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-150 ease-linear"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                {timer.status === "completed" ? (
                  <>
                    <CheckCircle2 className="h-10 w-10 text-[#385E47]" />
                    <span className="mt-1 font-display text-lg font-semibold text-[#1E1815]">
                      Ready to Sip
                    </span>
                  </>
                ) : (
                  <>
                    <span className="tabular-measure text-4xl font-semibold tracking-tight text-[#1E1815]">
                      {formatClock(timer.remainingMs)}
                    </span>
                    <span className="mt-1 text-xs font-medium text-[#5E5046]">
                      of {formatDuration(activeStep?.durationSeconds ?? 0)}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Playback controls */}
            <div className="mt-5 flex items-center gap-2.5">
              {timer.status === "running" ? (
                <button
                  type="button"
                  onClick={timer.pause}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1E1815] px-6 py-2.5 text-sm font-medium text-[#FCF9F4] transition hover:bg-[#352B27]"
                >
                  <Pause className="h-4 w-4" />
                  <span>Pause</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={
                    timer.status === "completed" ? timer.reset : timer.start
                  }
                  className="inline-flex items-center gap-2 rounded-full bg-[#9B4527] px-6 py-2.5 text-sm font-medium text-[#FCF9F4] shadow-[0_8px_18px_rgba(155,69,39,0.28)] transition hover:bg-[#7D351C]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {timer.status === "paused"
                      ? "Resume"
                      : timer.status === "completed"
                      ? "Brew Again"
                      : "Start Pour"}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={timer.nextStep}
                disabled={timer.status === "completed"}
                aria-label="Next brew step"
                className="rounded-full border border-[#D8CCBA] bg-[#F6F1E9] p-2.5 text-[#1E1815] transition hover:bg-[#EEE6DA] disabled:opacity-40"
              >
                <SkipForward className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={timer.reset}
                aria-label="Reset brew timer"
                className="rounded-full border border-[#D8CCBA] bg-[#F6F1E9] p-2.5 text-[#1E1815] transition hover:bg-[#EEE6DA]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right column: Active step detail + step list */}
          <div className="flex flex-col justify-between gap-4 md:col-span-7">
            {activeStep && (
              <div className="rounded-xl border border-[#DFD5C5] bg-[#F6F1E9] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold text-[#1E1815]">
                    {activeStep.order}. {activeStep.title}
                  </h3>
                  <div className="flex items-center gap-2">
                    {typeof activeStep.targetWeightGrams === "number" &&
                      activeStep.targetWeightGrams > 0 && (
                        <span className="tabular-measure inline-flex items-center gap-1 rounded-full bg-[#FCF9F4] px-2.5 py-1 text-xs font-medium text-[#1E1815]">
                          <Droplets className="h-3.5 w-3.5 text-[#9B4527]" />
                          {Math.round(activeStep.targetWeightGrams * doseScale)}g
                        </span>
                      )}
                    {typeof activeStep.waterTempCelsius === "number" && (
                      <span className="tabular-measure inline-flex items-center gap-1 rounded-full bg-[#FCF9F4] px-2.5 py-1 text-xs font-medium text-[#1E1815]">
                        <Thermometer className="h-3.5 w-3.5 text-[#C98636]" />
                        {activeStep.waterTempCelsius}°C
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#3D332D]">
                  {activeStep.instruction}
                </p>
              </div>
            )}

            {/* Full step timeline */}
            <ol className="space-y-2">
              {recipe.brewSteps.map((step, idx) => {
                const isCurrent =
                  idx === timer.stepIndex && timer.status !== "completed";
                const isDone =
                  timer.status === "completed" || idx < timer.stepIndex;

                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      onClick={() => timer.jumpToStep(idx)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                        isCurrent
                          ? "border-[#9B4527] bg-[#FDF5F0] text-[#1E1815]"
                          : isDone
                          ? "border-[#D6E2D9] bg-[#F2F7F4] text-[#385E47]"
                          : "border-[#E6DDD0] bg-[#FCF9F4] text-[#5E5046] hover:bg-[#F6F1E9]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="tabular-measure text-xs font-semibold">
                          {step.order}.
                        </span>
                        <span className="font-medium">{step.title}</span>
                      </span>
                      <span className="tabular-measure text-xs">
                        {formatDuration(step.durationSeconds)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
