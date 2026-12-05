"use client";

import { useState } from "react";
import {
  Timer,
  ShoppingBasket,
  Bookmark,
  BookmarkCheck,
  Share2,
  Check,
  Sparkles,
  Scale,
  Thermometer,
  Clock,
  Coffee,
} from "lucide-react";
import { useBaristaStore } from "@/store/useBaristaStore";
import { useAuthJournal } from "@/features/recipe-journal/AuthProvider";
import {
  formatDuration,
  formatRecipeForShare,
  getTotalBrewSeconds,
} from "@/features/share-recipe/formatRecipeShare";

const SENSORY_AXES = [
  { key: "sweetness" as const, label: "Sweetness" },
  { key: "body" as const, label: "Body" },
  { key: "acidity" as const, label: "Acidity" },
  { key: "bitterness" as const, label: "Bitterness" },
];

export function RecipeCard() {
  const recipe = useBaristaStore((s) => s.activeRecipe);
  const doseScale = useBaristaStore((s) => s.doseScale);
  const setDoseScale = useBaristaStore((s) => s.setDoseScale);
  const setTimerModalOpen = useBaristaStore((s) => s.setTimerModalOpen);
  const setShoppingDrawerOpen = useBaristaStore((s) => s.setShoppingDrawerOpen);
  const requestVisualizeBrew = useBaristaStore((s) => s.requestVisualizeBrew);
  const journalRecipes = useBaristaStore((s) => s.journalRecipes);
  const showToast = useBaristaStore((s) => s.showToast);

  const { saveRecipeToJournal } = useAuthJournal();
  const [copiedShare, setCopiedShare] = useState(false);
  const [saving, setSaving] = useState(false);

  const isSaved = journalRecipes.some((item) => item.id === recipe.id);
  const scaledDose = Math.round(recipe.specs.doseGrams * doseScale * 10) / 10;
  const scaledYield = Math.round(recipe.specs.yieldGrams * doseScale);
  const scaledMilk = recipe.specs.milkAlternative
    ? Math.round(recipe.specs.milkAlternative.volumeMl * doseScale)
    : null;
  const totalSeconds = getTotalBrewSeconds(recipe);

  const handleCopyShare = async () => {
    try {
      const formatted = formatRecipeForShare(recipe, doseScale);
      await navigator.clipboard.writeText(formatted);
      setCopiedShare(true);
      showToast("Emoji-rich recipe copied — ready to share!", "success");
      window.setTimeout(() => setCopiedShare(false), 2400);
    } catch {
      showToast("Browser blocked clipboard access.", "error");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveRecipeToJournal({ ...recipe, isFavorite: true });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not save recipe.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="rounded-2xl border border-[#DFD5C5] bg-[#FCF9F4] shadow-[0_12px_36px_rgba(30,24,21,0.07)]">
      {/* Tasting Card Header */}
      <div className="border-b border-[#E6DDD0] p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full bg-[#1E1815] px-3 py-1 uppercase tracking-wider text-[#FCF9F4]">
            {recipe.brewMethod}
          </span>
          <span className="rounded-full border border-[#D8CCBA] bg-[#F6F1E9] px-3 py-1 capitalize text-[#5E5046]">
            {recipe.specs.roastProfile} Roast
          </span>
          <span className="rounded-full border border-[#D8CCBA] bg-[#F6F1E9] px-3 py-1 capitalize text-[#5E5046]">
            {recipe.difficulty.replace("-", " ")}
          </span>
          <span className="tabular-measure ml-auto inline-flex items-center gap-1 text-[#5E5046]">
            <Clock className="h-3.5 w-3.5" />
            {formatDuration(totalSeconds)} total
          </span>
        </div>

        <h1 className="mt-4 font-display text-3xl font-semibold leading-tight text-[#1E1815] sm:text-4xl">
          {recipe.title}
        </h1>
        <p className="mt-2 max-w-[68ch] text-base leading-relaxed text-[#5E5046]">
          {recipe.tagline}
        </p>

        {/* Primary Action Bar covering Goals 1–5 */}
        <div className="mt-6 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setTimerModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#9B4527] px-5 py-2.5 text-sm font-medium text-[#FCF9F4] shadow-[0_8px_18px_rgba(155,69,39,0.26)] transition hover:bg-[#7D351C]"
          >
            <Timer className="h-4 w-4" />
            <span>Start Brew Timer</span>
          </button>

          <button
            type="button"
            onClick={() => setShoppingDrawerOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-[#D4C7B4] bg-[#F6F1E9] px-4 py-2.5 text-sm font-medium text-[#1E1815] transition hover:bg-[#EEE6DA]"
          >
            <ShoppingBasket className="h-4 w-4 text-[#9B4527]" />
            <span>Shopping List</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition ${
              isSaved
                ? "border-[#BBD0C2] bg-[#EDF4EF] text-[#284735]"
                : "border-[#D4C7B4] bg-[#F6F1E9] text-[#1E1815] hover:bg-[#EEE6DA]"
            }`}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="h-4 w-4" />
                <span>Saved in Journal</span>
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" />
                <span>{saving ? "Saving..." : "Save to Journal"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyShare()}
            className="inline-flex items-center gap-2 rounded-full border border-[#D4C7B4] bg-[#F6F1E9] px-4 py-2.5 text-sm font-medium text-[#1E1815] transition hover:bg-[#EEE6DA]"
          >
            {copiedShare ? (
              <>
                <Check className="h-4 w-4 text-[#385E47]" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                <span>Copy Recipe</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={requestVisualizeBrew}
            className="inline-flex items-center gap-2 rounded-full border border-[#D4C7B4] bg-[#F6F1E9] px-4 py-2.5 text-sm font-medium text-[#1E1815] transition hover:bg-[#EEE6DA]"
          >
            <Sparkles className="h-4 w-4 text-[#C98636]" />
            <span>Visualize Brew</span>
          </button>
        </div>
      </div>

      {/* Barista Note + Tasting Notes + Sensory Profile */}
      <div className="grid grid-cols-1 gap-6 border-b border-[#E6DDD0] p-6 sm:p-7 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#1E1815]">
              Barista&apos;s Tasting Note
            </h2>
            <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-[#3D332D]">
              {recipe.baristaNote}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {recipe.flavorProfile.tastingNotes.map((note) => (
              <span
                key={note}
                className="rounded-full border border-[#DFD5C5] bg-[#F6F1E9] px-3 py-1 text-xs font-medium text-[#1E1815]"
              >
                {note}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-[#1E1815]">
            Sensory Balance
          </h2>
          {SENSORY_AXES.map(({ key, label }) => {
            const val = recipe.flavorProfile[key];
            return (
              <div key={key} className="flex items-center gap-3 text-xs">
                <span className="w-20 font-medium text-[#5E5046]">{label}</span>
                <div className="flex flex-1 gap-1.5">
                  {[1, 2, 3, 4, 5].map((dot) => (
                    <span
                      key={dot}
                      className={`h-2 flex-1 rounded-full ${
                        dot <= val ? "bg-[#9B4527]" : "bg-[#E8DFD1]"
                      }`}
                    />
                  ))}
                </div>
                <span className="tabular-measure w-6 text-right font-medium text-[#1E1815]">
                  {val}/5
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Extraction Specs + Goal 6 Dynamic Dose/Ratio Scaler */}
      <div className="border-b border-[#E6DDD0] p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[#1E1815]">
            Extraction Parameters
          </h2>

          {/* Goal 6: Interactive Ratio & Serving Scaler */}
          <div className="flex items-center gap-3 rounded-full border border-[#DFD5C5] bg-[#F6F1E9] px-3.5 py-1.5">
            <Scale className="h-3.5 w-3.5 text-[#9B4527]" />
            <label
              htmlFor="dose-scaler"
              className="text-xs font-medium text-[#5E5046]"
            >
              Scale Batch
            </label>
            <input
              id="dose-scaler"
              type="range"
              min={0.5}
              max={2.5}
              step={0.25}
              value={doseScale}
              onChange={(e) => setDoseScale(Number(e.target.value))}
              className="barista-slider w-24"
            />
            <span className="tabular-measure w-10 text-right text-xs font-semibold text-[#1E1815]">
              {doseScale.toFixed(2).replace(/\.00$/, "")}×
            </span>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          <div className="border-t border-[#ECE3D6] pt-3">
            <dt className="text-xs text-[#5E5046]">Coffee Dose</dt>
            <dd className="tabular-measure mt-1 text-lg font-semibold text-[#1E1815]">
              {scaledDose}g
            </dd>
          </div>
          <div className="border-t border-[#ECE3D6] pt-3">
            <dt className="text-xs text-[#5E5046]">Target Yield / Water</dt>
            <dd className="tabular-measure mt-1 text-lg font-semibold text-[#1E1815]">
              {scaledYield}g
            </dd>
          </div>
          <div className="border-t border-[#ECE3D6] pt-3">
            <dt className="text-xs text-[#5E5046]">Brew Ratio</dt>
            <dd className="tabular-measure mt-1 text-lg font-semibold text-[#1E1815]">
              {recipe.specs.ratio}
            </dd>
          </div>
          <div className="border-t border-[#ECE3D6] pt-3">
            <dt className="text-xs text-[#5E5046]">Water Temp</dt>
            <dd className="tabular-measure mt-1 flex items-center gap-1 text-lg font-semibold text-[#1E1815]">
              <Thermometer className="h-4 w-4 text-[#C98636]" />
              {recipe.specs.waterTempCelsius}°C
            </dd>
          </div>
        </dl>

        <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-[#ECE3D6] pt-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-1.5 text-xs font-medium text-[#5E5046]">
              <Coffee className="h-3.5 w-3.5 text-[#9B4527]" />
              <span>Beans & Origin</span>
            </dt>
            <dd className="mt-1 text-[#1E1815]">
              {recipe.specs.beanRecommendation}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#5E5046]">Grind Calibration</dt>
            <dd className="mt-1 text-[#1E1815]">{recipe.specs.grindSize}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#5E5046]">Milk Alternative</dt>
            <dd className="mt-1 text-[#1E1815]">
              {recipe.specs.milkAlternative
                ? `${scaledMilk}ml ${recipe.specs.milkAlternative.type} — ${recipe.specs.milkAlternative.texture}`
                : "Served black (no milk)"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#5E5046]">Ideal Glassware</dt>
            <dd className="mt-1 text-[#1E1815]">
              {recipe.specs.idealGlassware}
            </dd>
          </div>
        </dl>
      </div>

      {/* Step-by-Step Brew Sequence */}
      <div className="p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#1E1815]">
            Step-by-Step Pour Guide
          </h2>
          <button
            type="button"
            onClick={() => setTimerModalOpen(true)}
            className="text-xs font-medium text-[#9B4527] underline decoration-[#D8B4A3] underline-offset-4 hover:text-[#7D351C]"
          >
            Launch guided countdown timer
          </button>
        </div>

        <ol className="mt-4 divide-y divide-[#ECE3D6]">
          {recipe.brewSteps.map((step) => (
            <li
              key={step.id}
              className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-baseline sm:justify-between"
            >
              <div className="flex items-baseline gap-3">
                <span className="tabular-measure text-xs font-semibold text-[#9B4527]">
                  0{step.order}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#1E1815]">
                    {step.title}
                  </h3>
                  <p className="mt-0.5 max-w-[64ch] text-sm leading-relaxed text-[#5E5046]">
                    {step.instruction}
                  </p>
                </div>
              </div>
              <div className="tabular-measure flex shrink-0 items-center gap-2 pl-7 text-xs font-medium text-[#5E5046] sm:pl-0">
                <span>{formatDuration(step.durationSeconds)}</span>
                {typeof step.targetWeightGrams === "number" &&
                  step.targetWeightGrams > 0 && (
                    <span className="rounded-full bg-[#F6F1E9] px-2 py-0.5 text-[#1E1815]">
                      {Math.round(step.targetWeightGrams * doseScale)}g
                    </span>
                  )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}
