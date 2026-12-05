"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  getFirebaseAuth,
  isFirebaseClientConfigured,
  registerWithEmail,
  signInWithEmail,
  signInWithGooglePopup,
  signOutFirebase,
} from "@/lib/firebase/client";
import {
  deleteJournalRecipe,
  loadJournalRecipes,
  saveJournalRecipe,
} from "@/features/recipe-journal/journalService";
import { useBaristaStore } from "@/store/useBaristaStore";
import type { CoffeeRecipe } from "@/schemas/recipe";

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  firebaseEnabled: boolean;
  signInGoogle: () => Promise<void>;
  signInEmailPassword: (email: string, password: string) => Promise<void>;
  signUpEmailPassword: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  saveRecipeToJournal: (recipe: CoffeeRecipe) => Promise<CoffeeRecipe>;
  deleteRecipeFromJournal: (recipeId: string) => Promise<void>;
  refreshJournal: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const firebaseEnabled = isFirebaseClientConfigured();

  const setJournalRecipes = useBaristaStore((s) => s.setJournalRecipes);
  const upsertJournalRecipeInStore = useBaristaStore(
    (s) => s.upsertJournalRecipeInStore
  );
  const removeJournalRecipeFromStore = useBaristaStore(
    (s) => s.removeJournalRecipeFromStore
  );
  const showToast = useBaristaStore((s) => s.showToast);

  const syncJournal = useCallback(
    async (uid?: string | null) => {
      try {
        const { recipes, source } = await loadJournalRecipes(uid);
        setJournalRecipes(recipes, source);
      } catch (err) {
        console.error("[Journal] Failed to load recipes:", err);
      }
    },
    [setJournalRecipes]
  );

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setAuthLoading(false);
      void syncJournal(null);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      void syncJournal(nextUser?.uid ?? null);
    });

    return () => unsubscribe();
  }, [syncJournal]);

  const signInGoogle = useCallback(async () => {
    await signInWithGooglePopup();
    showToast("Signed in — your Recipe Journal is synced with Firebase.", "success");
  }, [showToast]);

  const signInEmailPassword = useCallback(
    async (email: string, password: string) => {
      await signInWithEmail(email, password);
      showToast("Signed in to your Recipe Journal.", "success");
    },
    [showToast]
  );

  const signUpEmailPassword = useCallback(
    async (email: string, password: string) => {
      await registerWithEmail(email, password);
      showToast("Account created — recipes will sync to Firebase.", "success");
    },
    [showToast]
  );

  const signOut = useCallback(async () => {
    await signOutFirebase();
    showToast("Signed out. Local browser journal remains available.", "info");
  }, [showToast]);

  const saveRecipeToJournal = useCallback(
    async (recipe: CoffeeRecipe) => {
      const { saved, source } = await saveJournalRecipe(recipe, user?.uid);
      upsertJournalRecipeInStore(saved);
      showToast(
        source === "firestore"
          ? `Saved "${saved.title}" to Firebase Journal`
          : `Saved "${saved.title}" to Local Journal`,
        "success"
      );
      return saved;
    },
    [showToast, upsertJournalRecipeInStore, user?.uid]
  );

  const deleteRecipeFromJournal = useCallback(
    async (recipeId: string) => {
      await deleteJournalRecipe(recipeId, user?.uid);
      removeJournalRecipeFromStore(recipeId);
      showToast("Removed recipe from journal.", "info");
    },
    [removeJournalRecipeFromStore, showToast, user?.uid]
  );

  const refreshJournal = useCallback(async () => {
    await syncJournal(user?.uid ?? null);
  }, [syncJournal, user?.uid]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        firebaseEnabled,
        signInGoogle,
        signInEmailPassword,
        signUpEmailPassword,
        signOut,
        saveRecipeToJournal,
        deleteRecipeFromJournal,
        refreshJournal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthJournal() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuthJournal must be used within AuthProvider");
  }
  return ctx;
}
