"use client";

import { create } from "zustand";
import {
  DEFAULT_SIGNATURE_RECIPE,
  type CoffeeRecipe,
} from "@/schemas/recipe";

export type TimerVoiceAction =
  | "start"
  | "pause"
  | "resume"
  | "next_step"
  | "reset"
  | "close";

export interface TranscriptEntry {
  id: string;
  speaker: "user" | "barista" | "system";
  text: string;
  timestamp: string;
}

export interface ToastNotice {
  id: number;
  message: string;
  tone: "info" | "success" | "error";
}

interface BaristaState {
  activeRecipe: CoffeeRecipe;
  doseScale: number;
  isCrafting: boolean;
  craftError: string | null;

  // Goal 1: Brew Timer UI state + voice bridge
  timerModalOpen: boolean;
  timerCommand: { action: TimerVoiceAction; nonce: number } | null;

  // Goal 2: Shopping List drawer
  shoppingDrawerOpen: boolean;

  // Goal 3: Journal
  journalRecipes: CoffeeRecipe[];
  journalSource: "firestore" | "local";
  autoSaveRecipes: boolean;

  // Goal 5: Visualize Brew
  portraitLoading: boolean;
  portraitError: string | null;
  portraitTriggerNonce: number;

  // Live Barista transcripts
  transcript: TranscriptEntry[];

  // Toast feedback
  toast: ToastNotice | null;

  // Actions
  setActiveRecipe: (recipe: CoffeeRecipe) => void;
  updateActiveRecipePortrait: (url: string) => void;
  setDoseScale: (scale: number) => void;
  setIsCrafting: (loading: boolean) => void;
  setCraftError: (error: string | null) => void;

  setTimerModalOpen: (open: boolean) => void;
  dispatchTimerCommand: (action: TimerVoiceAction) => void;
  setShoppingDrawerOpen: (open: boolean) => void;

  setJournalRecipes: (
    recipes: CoffeeRecipe[],
    source: "firestore" | "local"
  ) => void;
  upsertJournalRecipeInStore: (recipe: CoffeeRecipe) => void;
  removeJournalRecipeFromStore: (id: string) => void;
  setAutoSaveRecipes: (enabled: boolean) => void;

  setPortraitLoading: (loading: boolean) => void;
  setPortraitError: (error: string | null) => void;
  requestVisualizeBrew: () => void;

  appendTranscript: (
    speaker: TranscriptEntry["speaker"],
    text: string
  ) => void;
  clearTranscript: () => void;

  showToast: (message: string, tone?: ToastNotice["tone"]) => void;
  clearToast: () => void;
}

export const useBaristaStore = create<BaristaState>((set) => ({
  activeRecipe: DEFAULT_SIGNATURE_RECIPE,
  doseScale: 1,
  isCrafting: false,
  craftError: null,

  timerModalOpen: false,
  timerCommand: null,

  shoppingDrawerOpen: false,

  journalRecipes: [],
  journalSource: "local",
  autoSaveRecipes: true,

  portraitLoading: false,
  portraitError: null,
  portraitTriggerNonce: 0,

  transcript: [],
  toast: null,

  setActiveRecipe: (recipe) =>
    set({
      activeRecipe: recipe,
      doseScale: 1,
      portraitError: null,
    }),

  updateActiveRecipePortrait: (url) =>
    set((state) => ({
      activeRecipe: { ...state.activeRecipe, portraitUrl: url },
    })),

  setDoseScale: (scale) =>
    set({ doseScale: Math.max(0.5, Math.min(2.5, scale)) }),

  setIsCrafting: (isCrafting) => set({ isCrafting }),
  setCraftError: (craftError) => set({ craftError }),

  setTimerModalOpen: (timerModalOpen) => set({ timerModalOpen }),
  dispatchTimerCommand: (action) =>
    set((state) => ({
      timerModalOpen: action === "close" ? false : true,
      timerCommand: { action, nonce: (state.timerCommand?.nonce ?? 0) + 1 },
    })),

  setShoppingDrawerOpen: (shoppingDrawerOpen) => set({ shoppingDrawerOpen }),

  setJournalRecipes: (journalRecipes, journalSource) =>
    set({ journalRecipes, journalSource }),

  upsertJournalRecipeInStore: (recipe) =>
    set((state) => {
      const rest = state.journalRecipes.filter((r) => r.id !== recipe.id);
      const activeMatches = state.activeRecipe.id === recipe.id;
      return {
        journalRecipes: [recipe, ...rest],
        activeRecipe: activeMatches ? recipe : state.activeRecipe,
      };
    }),

  removeJournalRecipeFromStore: (id) =>
    set((state) => ({
      journalRecipes: state.journalRecipes.filter((r) => r.id !== id),
    })),

  setAutoSaveRecipes: (autoSaveRecipes) => set({ autoSaveRecipes }),

  setPortraitLoading: (portraitLoading) => set({ portraitLoading }),
  setPortraitError: (portraitError) => set({ portraitError }),
  requestVisualizeBrew: () =>
    set((state) => ({ portraitTriggerNonce: state.portraitTriggerNonce + 1 })),

  appendTranscript: (speaker, text) =>
    set((state) => {
      const trimmed = text.trim();
      if (!trimmed) return state;
      const last = state.transcript[state.transcript.length - 1];
      if (last && last.speaker === speaker && speaker !== "system") {
        const updated = [...state.transcript];
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text} ${trimmed}`.trim(),
        };
        return { transcript: updated };
      }
      return {
        transcript: [
          ...state.transcript.slice(-40),
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            speaker,
            text: trimmed,
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          },
        ],
      };
    }),

  clearTranscript: () => set({ transcript: [] }),

  showToast: (message, tone = "info") =>
    set({ toast: { id: Date.now(), message, tone } }),
  clearToast: () => set({ toast: null }),
}));
