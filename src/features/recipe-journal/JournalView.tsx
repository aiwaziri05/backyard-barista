"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Star,
  Trash2,
  Timer,
  ArrowUpRight,
  Cloud,
  HardDrive,
  BookOpen,
} from "lucide-react";
import { useBaristaStore } from "@/store/useBaristaStore";
import { useAuthJournal } from "@/features/recipe-journal/AuthProvider";
import type { CoffeeRecipe } from "@/schemas/recipe";
import {
  formatDuration,
  getTotalBrewSeconds,
} from "@/features/share-recipe/formatRecipeShare";

export function JournalView() {
  const router = useRouter();
  const recipes = useBaristaStore((s) => s.journalRecipes);
  const source = useBaristaStore((s) => s.journalSource);
  const setActiveRecipe = useBaristaStore((s) => s.setActiveRecipe);
  const setTimerModalOpen = useBaristaStore((s) => s.setTimerModalOpen);

  const {
    user,
    firebaseEnabled,
    saveRecipeToJournal,
    deleteRecipeFromJournal,
  } = useAuthJournal();

  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [methodFilter, setMethodFilter] = useState("all");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  const filtered = recipes.filter((r) => {
    if (onlyFavorites && !r.isFavorite) return false;
    if (methodFilter !== "all" && r.brewMethod !== methodFilter) return false;
    if (!query.trim()) return true;
    const hay = [
      r.title,
      r.tagline,
      r.specs.beanRecommendation,
      ...r.flavorProfile.tastingNotes,
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(query.toLowerCase());
  });

  const openInStudio = (recipe: CoffeeRecipe, launchTimer = false) => {
    setActiveRecipe(recipe);
    if (launchTimer) setTimerModalOpen(true);
    router.push("/");
  };

  const toggleFavorite = async (recipe: CoffeeRecipe) => {
    await saveRecipeToJournal({ ...recipe, isFavorite: !recipe.isFavorite });
  };

  const commitNote = async (recipe: CoffeeRecipe) => {
    await saveRecipeToJournal({ ...recipe, userNotes: noteDraft.trim() });
    setEditingNoteId(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E1D7C8] pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1E1815] sm:text-4xl">
            Recipe Journal
          </h1>
          <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-[#5E5046]">
            Revisit your favorite dialed-in brews, log grind tweaks, and re-run
            any recipe straight into the Brew Timer.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-[#D8CCBA] bg-[#FCF9F4] px-3.5 py-1.5 text-xs text-[#5E5046]">
          {source === "firestore" && user ? (
            <>
              <Cloud className="h-3.5 w-3.5 text-[#385E47]" />
              <span>Synced with Firebase ({user.email})</span>
            </>
          ) : (
            <>
              <HardDrive className="h-3.5 w-3.5 text-[#9B4527]" />
              <span>
                {firebaseEnabled
                  ? "Local Browser Journal — sign in to sync with Firebase"
                  : "Local Browser Journal (add Firebase keys to sync across devices)"}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Filter & search controls */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A7B6D]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by drink name, beans, or tasting note..."
            className="w-full rounded-xl border border-[#D8CCBA] bg-[#FCF9F4] py-2.5 pl-10 pr-4 text-sm text-[#1E1815] placeholder:text-[#8A7B6D]"
          />
        </div>

        <select
          aria-label="Filter by brew method"
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="rounded-xl border border-[#D8CCBA] bg-[#FCF9F4] px-3.5 py-2.5 text-sm text-[#1E1815]"
        >
          <option value="all">All Methods</option>
          <option value="espresso">Espresso</option>
          <option value="pour-over">Pour-Over</option>
          <option value="aeropress">AeroPress</option>
          <option value="french-press">French Press</option>
          <option value="moka-pot">Moka Pot</option>
          <option value="cold-brew">Cold Brew</option>
        </select>

        <button
          type="button"
          onClick={() => setOnlyFavorites((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
            onlyFavorites
              ? "border-[#9B4527] bg-[#9B4527] text-[#FCF9F4]"
              : "border-[#D8CCBA] bg-[#FCF9F4] text-[#1E1815] hover:bg-[#EEE6DA]"
          }`}
        >
          <Star className={`h-4 w-4 ${onlyFavorites ? "fill-current" : ""}`} />
          <span>Favorites</span>
        </button>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[#D1C3AE] bg-[#FCF9F4] px-6 py-14 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[#9B4527]" />
          <h2 className="mt-3 font-display text-2xl font-semibold text-[#1E1815]">
            {recipes.length === 0
              ? "Your Journal Is Ready for Its First Pour"
              : "No Recipes Match Your Filter"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5E5046]">
            {recipes.length === 0
              ? "Craft a custom cup in the Brew Studio or talk to the Live Voice Barista, then click Save to Journal."
              : "Try clearing your search term or switching back to All Methods."}
          </p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1E1815] px-5 py-2.5 text-sm font-medium text-[#FCF9F4] hover:bg-[#332925]"
          >
            <span>Go to Brew Studio</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((recipe) => {
            const isEditing = editingNoteId === recipe.id;
            return (
              <article
                key={recipe.id}
                className="flex flex-col justify-between rounded-2xl border border-[#DFD5C5] bg-[#FCF9F4] p-5 shadow-[0_8px_24px_rgba(30,24,21,0.05)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-full bg-[#1E1815] px-2.5 py-0.5 uppercase tracking-wider text-[#FCF9F4]">
                          {recipe.brewMethod}
                        </span>
                        <span className="tabular-measure text-[#5E5046]">
                          {recipe.specs.ratio} ·{" "}
                          {formatDuration(getTotalBrewSeconds(recipe))}
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-2xl font-semibold text-[#1E1815]">
                        {recipe.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void toggleFavorite(recipe)}
                        aria-label={
                          recipe.isFavorite
                            ? "Unfavorite recipe"
                            : "Mark recipe as favorite"
                        }
                        className={`rounded-full p-2 transition ${
                          recipe.isFavorite
                            ? "text-[#C98636]"
                            : "text-[#9A8B7C] hover:bg-[#F6F1E9]"
                        }`}
                      >
                        <Star
                          className={`h-4 w-4 ${
                            recipe.isFavorite ? "fill-current" : ""
                          }`}
                        />
                      </button>
                      {recipe.id && (
                        <button
                          type="button"
                          onClick={() =>
                            void deleteRecipeFromJournal(recipe.id!)
                          }
                          aria-label="Delete saved recipe"
                          className="rounded-full p-2 text-[#9A8B7C] transition hover:bg-[#FBECEB] hover:text-[#A8322D]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-1.5 text-sm text-[#5E5046]">
                    {recipe.tagline}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {recipe.flavorProfile.tastingNotes.map((note) => (
                      <span
                        key={note}
                        className="rounded-full border border-[#E6DDD0] bg-[#F6F1E9] px-2.5 py-0.5 text-xs text-[#3D332D]"
                      >
                        {note}
                      </span>
                    ))}
                  </div>

                  {/* Personal post-brew tasting notes */}
                  <div className="mt-4 border-t border-[#ECE3D6] pt-3">
                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="e.g., Ground 2 clicks finer — sweeter chocolate finish."
                          className="w-full rounded-xl border border-[#D8CCBA] bg-[#F6F1E9] p-2.5 text-xs text-[#1E1815]"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void commitNote(recipe)}
                            className="rounded-lg bg-[#1E1815] px-3 py-1 text-xs font-medium text-[#FCF9F4]"
                          >
                            Save Note
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="rounded-lg px-3 py-1 text-xs text-[#5E5046]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <p className="text-[#5E5046]">
                          {recipe.userNotes
                            ? `Tasting log: "${recipe.userNotes}"`
                            : "No personal dial-in notes yet."}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(recipe.id ?? null);
                            setNoteDraft(recipe.userNotes ?? "");
                          }}
                          className="shrink-0 font-medium text-[#9B4527] underline underline-offset-4"
                        >
                          {recipe.userNotes ? "Edit note" : "Add note"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-[#ECE3D6] pt-4">
                  <button
                    type="button"
                    onClick={() => openInStudio(recipe, true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#9B4527] px-4 py-2 text-xs font-medium text-[#FCF9F4] transition hover:bg-[#7D351C]"
                  >
                    <Timer className="h-3.5 w-3.5" />
                    <span>Brew Now</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openInStudio(recipe, false)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D4C7B4] bg-[#F6F1E9] px-4 py-2 text-xs font-medium text-[#1E1815] transition hover:bg-[#EEE6DA]"
                  >
                    <span>Open in Studio</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
