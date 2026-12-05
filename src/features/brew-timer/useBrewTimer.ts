"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BrewStep } from "@/schemas/recipe";

export type BrewTimerStatus = "idle" | "running" | "paused" | "completed";

function playCeramicChime(kind: "step" | "finish") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = kind === "finish" ? [523.25, 659.25, 783.99] : [587.33, 880];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);

      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.48);
    });

    window.setTimeout(() => {
      void ctx.close();
    }, 1000);
  } catch {
    // Ignore autoplay errors
  }
}

/**
 * Drift-corrected brew step timer powered by performance.now().
 */
export function useBrewTimer(steps: BrewStep[], soundEnabled = true) {
  const [status, setStatus] = useState<BrewTimerStatus>("idle");
  const [stepIndex, setStepIndex] = useState(0);
  const [remainingMs, setRemainingMs] = useState(
    (steps[0]?.durationSeconds ?? 30) * 1000
  );

  const deadlineRef = useRef<number | null>(null);
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  // Reset when recipe steps change
  useEffect(() => {
    setStatus("idle");
    setStepIndex(0);
    setRemainingMs((steps[0]?.durationSeconds ?? 30) * 1000);
    deadlineRef.current = null;
  }, [steps]);

  const start = useCallback(() => {
    const duration =
      status === "paused"
        ? remainingMs
        : (steps[stepIndex]?.durationSeconds ?? 30) * 1000;
    deadlineRef.current = performance.now() + duration;
    setRemainingMs(duration);
    setStatus("running");
  }, [remainingMs, status, stepIndex, steps]);

  const pause = useCallback(() => {
    if (status !== "running" || deadlineRef.current === null) return;
    const left = Math.max(0, deadlineRef.current - performance.now());
    setRemainingMs(left);
    deadlineRef.current = null;
    setStatus("paused");
  }, [status]);

  const jumpToStep = useCallback(
    (nextIndex: number, autoStart = false) => {
      if (nextIndex < 0 || nextIndex >= steps.length) return;
      const ms = steps[nextIndex].durationSeconds * 1000;
      setStepIndex(nextIndex);
      setRemainingMs(ms);
      if (autoStart || status === "running") {
        deadlineRef.current = performance.now() + ms;
        setStatus("running");
      } else {
        deadlineRef.current = null;
        setStatus("idle");
      }
    },
    [status, steps]
  );

  const nextStep = useCallback(() => {
    if (stepIndex + 1 < steps.length) {
      jumpToStep(stepIndex + 1, status === "running");
    } else {
      deadlineRef.current = null;
      setRemainingMs(0);
      setStatus("completed");
      if (soundRef.current) playCeramicChime("finish");
    }
  }, [jumpToStep, status, stepIndex, steps.length]);

  const reset = useCallback(() => {
    deadlineRef.current = null;
    setStatus("idle");
    setStepIndex(0);
    setRemainingMs((steps[0]?.durationSeconds ?? 30) * 1000);
  }, [steps]);

  useEffect(() => {
    if (status !== "running") return;

    const tick = window.setInterval(() => {
      if (deadlineRef.current === null) return;
      const left = deadlineRef.current - performance.now();

      if (left <= 0) {
        if (stepIndex + 1 < steps.length) {
          const nextIdx = stepIndex + 1;
          const nextMs = steps[nextIdx].durationSeconds * 1000;
          setStepIndex(nextIdx);
          setRemainingMs(nextMs);
          deadlineRef.current = performance.now() + nextMs;
          if (soundRef.current) playCeramicChime("step");
        } else {
          deadlineRef.current = null;
          setRemainingMs(0);
          setStatus("completed");
          if (soundRef.current) playCeramicChime("finish");
        }
      } else {
        setRemainingMs(left);
      }
    }, 100);

    return () => window.clearInterval(tick);
  }, [status, stepIndex, steps]);

  const currentStep = steps[stepIndex] ?? steps[0];
  const currentDurationMs = (currentStep?.durationSeconds ?? 1) * 1000;
  const stepProgress =
    status === "completed"
      ? 1
      : Math.max(0, Math.min(1, 1 - remainingMs / currentDurationMs));

  return {
    status,
    stepIndex,
    currentStep,
    remainingMs,
    stepProgress,
    start,
    pause,
    nextStep,
    jumpToStep,
    reset,
  };
}
