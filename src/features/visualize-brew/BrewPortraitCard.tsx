"use client";

import { useCallback, useEffect } from "react";
import { Camera, Loader2, RefreshCw, Sparkles, AlertCircle } from "lucide-react";
import { useBaristaStore } from "@/store/useBaristaStore";

export function BrewPortraitCard() {
  const recipe = useBaristaStore((s) => s.activeRecipe);
  const loading = useBaristaStore((s) => s.portraitLoading);
  const error = useBaristaStore((s) => s.portraitError);
  const triggerNonce = useBaristaStore((s) => s.portraitTriggerNonce);

  const setPortraitLoading = useBaristaStore((s) => s.setPortraitLoading);
  const setPortraitError = useBaristaStore((s) => s.setPortraitError);
  const updateActiveRecipePortrait = useBaristaStore(
    (s) => s.updateActiveRecipePortrait
  );
  const showToast = useBaristaStore((s) => s.showToast);

  const generatePortrait = useCallback(async () => {
    setPortraitError(null);
    setPortraitLoading(true);
    try {
      const res = await fetch("/api/gemini/visualize-brew", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: recipe.title,
          brewMethod: recipe.brewMethod,
          roastProfile: recipe.specs.roastProfile,
          idealGlassware: recipe.specs.idealGlassware,
          milkType: recipe.specs.milkAlternative?.type,
          milkTexture: recipe.specs.milkAlternative?.texture,
          tastingNotes: recipe.flavorProfile.tastingNotes,
          visualPromptHint: recipe.visualPromptHint,
        }),
      });

      const data = (await res.json()) as {
        imageDataUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.imageDataUrl) {
        throw new Error(
          data.error || "Unable to generate coffee portrait right now."
        );
      }

      updateActiveRecipePortrait(data.imageDataUrl);
      showToast("AI Coffee Portrait rendered!", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Portrait generation failed.";
      setPortraitError(msg);
      showToast(msg, "error");
    } finally {
      setPortraitLoading(false);
    }
  }, [
    recipe,
    setPortraitError,
    setPortraitLoading,
    showToast,
    updateActiveRecipePortrait,
  ]);

  useEffect(() => {
    if (triggerNonce > 0) {
      void generatePortrait();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerNonce]);

  return (
    <section
      aria-label="AI Coffee Portrait"
      className="overflow-hidden rounded-2xl border border-[#DFD5C5] bg-[#FCF9F4] shadow-[0_10px_28px_rgba(30,24,21,0.06)]"
    >
      <div className="flex items-center justify-between border-b border-[#E6DDD0] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-[#9B4527]" />
          <h3 className="font-display text-lg font-semibold text-[#1E1815]">
            AI Coffee Portrait
          </h3>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void generatePortrait()}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CCBA] bg-[#F6F1E9] px-3 py-1.5 text-xs font-medium text-[#1E1815] transition hover:bg-[#EEE6DA] disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Rendering...</span>
            </>
          ) : recipe.portraitUrl ? (
            <>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Re-render</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5 text-[#9B4527]" />
              <span>Visualize Brew</span>
            </>
          )}
        </button>
      </div>

      <div className="p-5">
        {recipe.portraitUrl ? (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-xl border border-[#E1D7C8] bg-[#EDE5D8]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={recipe.portraitUrl}
                alt={`AI rendered portrait of ${recipe.title} served in ${recipe.specs.idealGlassware}`}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <p className="text-xs leading-relaxed text-[#5E5046]">
              Served in{" "}
              <span className="font-medium text-[#1E1815]">
                {recipe.specs.idealGlassware}
              </span>
              {recipe.specs.milkAlternative
                ? ` · ${recipe.specs.milkAlternative.texture}`
                : " · Served black"}
            </p>
          </div>
        ) : (
          <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl border border-dashed border-[#D1C3AE] bg-[#F6F1E9] px-6 text-center">
            {loading ? (
              <>
                <Loader2 className="h-7 w-7 animate-spin text-[#9B4527]" />
                <p className="mt-3 font-display text-lg font-medium text-[#1E1815]">
                  Composing Your Pour...
                </p>
                <p className="mt-1 max-w-xs text-xs text-[#5E5046]">
                  Matching {recipe.specs.roastProfile} crema,{" "}
                  {recipe.specs.milkAlternative?.type ?? "black clarity"}, and{" "}
                  {recipe.specs.idealGlassware}.
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-lg font-medium text-[#1E1815]">
                  See It Before You Pull It
                </p>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#5E5046]">
                  Click <strong>Visualize Brew</strong> to render a realistic
                  studio photograph of{" "}
                  <span className="font-medium text-[#1E1815]">
                    {recipe.title}
                  </span>{" "}
                  in its ideal glassware.
                </p>
                <button
                  type="button"
                  onClick={() => void generatePortrait()}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#9B4527] px-4 py-2 text-xs font-medium text-[#FCF9F4] transition hover:bg-[#7D351C]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Visualize Brew</span>
                </button>
              </>
            )}
          </div>
        )}

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#E5BDBB] bg-[#FBECEB] px-3 py-2 text-xs text-[#8E2621]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </section>
  );
}
