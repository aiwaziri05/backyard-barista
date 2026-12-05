"use client";

import { useState } from "react";
import { Sparkles, Loader2, Wand2 } from "lucide-react";
import {
  STARTER_PROMPT_EXAMPLE,
  type CoffeeRecipe,
} from "@/schemas/recipe";
import { useBaristaStore } from "@/store/useBaristaStore";

const FLAVOR_CHIPS = [
  "Chocolaty",
  "Nutty",
  "Caramel Sweet",
  "Bold & Strong",
  "Low Acidity",
  "Bright & Fruity",
  "Spiced Cozy",
  "Iced Refreshing",
];

const BREW_METHODS = [
  { id: "", label: "Barista's Pick" },
  { id: "espresso", label: "Espresso" },
  { id: "pour-over", label: "Pour-Over (V60)" },
  { id: "aeropress", label: "AeroPress" },
  { id: "french-press", label: "French Press" },
  { id: "moka-pot", label: "Moka Pot" },
  { id: "cold-brew", label: "Cold Brew" },
];

const MILK_OPTIONS = [
  "Barista Oat Milk",
  "Whole Dairy Milk",
  "Almond Milk",
  "Coconut Milk",
  "Black (No Milk)",
];

interface FlavorProfileFormProps {
  onRecipeCrafted?: (recipe: CoffeeRecipe) => void;
}

export function FlavorProfileForm({ onRecipeCrafted }: FlavorProfileFormProps) {
  const [prompt, setPrompt] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "Chocolaty",
    "Nutty",
    "Low Acidity",
  ]);
  const [brewMethod, setBrewMethod] = useState("");
  const [milkType, setMilkType] = useState("Barista Oat Milk");

  const isCrafting = useBaristaStore((s) => s.isCrafting);
  const craftError = useBaristaStore((s) => s.craftError);
  const setIsCrafting = useBaristaStore((s) => s.setIsCrafting);
  const setCraftError = useBaristaStore((s) => s.setCraftError);
  const setActiveRecipe = useBaristaStore((s) => s.setActiveRecipe);
  const showToast = useBaristaStore((s) => s.showToast);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectivePrompt =
      prompt.trim() ||
      `Craft a specialty coffee drink with ${selectedTags.join(", ") || "balanced"} flavors using ${milkType}.`;

    setCraftError(null);
    setIsCrafting(true);

    try {
      const res = await fetch("/api/gemini/craft-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: effectivePrompt,
          preferences: {
            brewMethod: brewMethod || undefined,
            milkType,
            flavorTags: selectedTags,
          },
        }),
      });

      const data = (await res.json()) as {
        recipe?: CoffeeRecipe;
        error?: string;
      };

      if (!res.ok || !data.recipe) {
        throw new Error(data.error || "Could not craft your custom recipe.");
      }

      setActiveRecipe(data.recipe);
      showToast(`Crafted "${data.recipe.title}"`, "success");
      onRecipeCrafted?.(data.recipe);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to connect to the barista.";
      setCraftError(msg);
      showToast(msg, "error");
    } finally {
      setIsCrafting(false);
    }
  };

  return (
    <section
      aria-label="Craft Custom Coffee Recipe"
      className="rounded-2xl border border-[#DFD5C5] bg-[#FCF9F4] p-5 shadow-[0_10px_28px_rgba(30,24,21,0.06)] sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-semibold text-[#1E1815]">
          Dial In Your Morning Cup
        </h2>
        <button
          type="button"
          onClick={() => {
            setPrompt(STARTER_PROMPT_EXAMPLE);
            setSelectedTags(["Chocolaty", "Nutty", "Bold & Strong", "Low Acidity"]);
            setMilkType("Barista Oat Milk");
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9B4527] underline decoration-[#D8B4A3] underline-offset-4 transition hover:text-[#7D351C]"
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span>Load Starter Craving</span>
        </button>
      </div>

      <p className="mt-1.5 text-sm leading-relaxed text-[#5E5046]">
        Describe the flavors you love, what you want to avoid, and the beans or
        milk waiting on your counter.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-5">
        <div>
          <label htmlFor="barista-prompt" className="sr-only">
            Coffee flavor preferences
          </label>
          <textarea
            id="barista-prompt"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={STARTER_PROMPT_EXAMPLE}
            className="w-full resize-none rounded-xl border border-[#D8CCBA] bg-[#F6F1E9] px-4 py-3 text-sm leading-relaxed text-[#1E1815] placeholder:text-[#8A7B6D] focus:border-[#9B4527]"
          />
        </div>

        {/* Flavor preference chips */}
        <div>
          <p className="text-xs font-medium text-[#5E5046]">Flavor Direction</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {FLAVOR_CHIPS.map((chip) => {
              const active = selectedTags.includes(chip);
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => toggleTag(chip)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-[#1E1815] bg-[#1E1815] text-[#FCF9F4]"
                      : "border-[#D8CCBA] bg-[#F6F1E9] text-[#5E5046] hover:border-[#B8A892] hover:text-[#1E1815]"
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        </div>

        {/* Method & Milk selectors */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="brew-method-select"
              className="block text-xs font-medium text-[#5E5046]"
            >
              Brewing Method
            </label>
            <select
              id="brew-method-select"
              value={brewMethod}
              onChange={(e) => setBrewMethod(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D8CCBA] bg-[#F6F1E9] px-3 py-2 text-sm text-[#1E1815]"
            >
              {BREW_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="milk-select"
              className="block text-xs font-medium text-[#5E5046]"
            >
              Milk / Alternative
            </label>
            <select
              id="milk-select"
              value={milkType}
              onChange={(e) => setMilkType(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D8CCBA] bg-[#F6F1E9] px-3 py-2 text-sm text-[#1E1815]"
            >
              {MILK_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {craftError && (
          <p className="rounded-xl border border-[#E5BDBB] bg-[#FBECEB] px-3.5 py-2.5 text-xs leading-relaxed text-[#8E2621]">
            {craftError}
          </p>
        )}

        <button
          type="submit"
          disabled={isCrafting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E1815] px-5 py-3 text-sm font-medium text-[#FCF9F4] shadow-[0_8px_20px_rgba(30,24,21,0.18)] transition hover:bg-[#332925] disabled:opacity-60"
        >
          {isCrafting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Pulling Recipe with Gemini...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>Craft Custom Recipe</span>
            </>
          )}
        </button>
      </form>
    </section>
  );
}
