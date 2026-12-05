"use client";

import { useCallback } from "react";
import { LiveBaristaDock } from "@/features/barista-live/LiveBaristaDock";
import { FlavorProfileForm } from "@/features/recipe-crafter/FlavorProfileForm";
import { RecipeCard } from "@/features/recipe-crafter/RecipeCard";
import { BrewPortraitCard } from "@/features/visualize-brew/BrewPortraitCard";
import { BrewTimerModal } from "@/features/brew-timer/BrewTimerModal";
import { ShoppingListDrawer } from "@/features/shopping-list/ShoppingListDrawer";
import { useAuthJournal } from "@/features/recipe-journal/AuthProvider";
import { useBaristaStore } from "@/store/useBaristaStore";
import type { CoffeeRecipe } from "@/schemas/recipe";

export default function HomeStudioPage() {
  const { saveRecipeToJournal } = useAuthJournal();
  const autoSaveRecipes = useBaristaStore((s) => s.autoSaveRecipes);

  const handleAutoSaveCrafted = useCallback(
    (recipe: CoffeeRecipe) => {
      if (!autoSaveRecipes) return;
      void saveRecipeToJournal(recipe);
    },
    [autoSaveRecipes, saveRecipeToJournal]
  );

  const handleAutoSaveFromLive = useCallback(() => {
    if (!autoSaveRecipes) return;
    const latest = useBaristaStore.getState().activeRecipe;
    void saveRecipeToJournal(latest);
  }, [autoSaveRecipes, saveRecipeToJournal]);

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        {/* Gemini Live Real-Time Voice & Camera Barista Dock */}
        <LiveBaristaDock onAutoSaveRecipe={handleAutoSaveFromLive} />

        {/* Two-column editorial workspace: Crafter + Portrait on left, Tasting Sheet on right */}
        <div className="mt-7 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <FlavorProfileForm onRecipeCrafted={handleAutoSaveCrafted} />
            <BrewPortraitCard />
          </div>

          <div className="lg:col-span-7">
            <RecipeCard />
          </div>
        </div>
      </div>

      {/* Goal 1: Interactive Brew Timer Modal */}
      <BrewTimerModal />

      {/* Goal 2: Copy-Paste Grocery & Gear Shopping List Drawer */}
      <ShoppingListDrawer />
    </>
  );
}
