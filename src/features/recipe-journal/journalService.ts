import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/client";
import type { CoffeeRecipe } from "@/schemas/recipe";

const LOCAL_JOURNAL_KEY = "backyard-barista:journal:v1";

function readLocalJournal(): CoffeeRecipe[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CoffeeRecipe[]) : [];
  } catch {
    return [];
  }
}

function writeLocalJournal(recipes: CoffeeRecipe[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_JOURNAL_KEY, JSON.stringify(recipes));
  } catch {
    // Storage quota exceeded — strip base64 portraits on older entries and retry
    const trimmed = recipes.map((r, idx) =>
      idx > 2 && r.portraitUrl?.startsWith("data:")
        ? { ...r, portraitUrl: undefined }
        : r
    );
    try {
      window.localStorage.setItem(LOCAL_JOURNAL_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore if still blocked
    }
  }
}

export async function loadJournalRecipes(uid?: string | null): Promise<{
  recipes: CoffeeRecipe[];
  source: "firestore" | "local";
}> {
  const db = getFirebaseDb();
  if (db && uid) {
    const colRef = collection(db, "users", uid, "recipes");
    const q = query(colRef, orderBy("updatedAt", "desc"));
    const snapshot = await getDocs(q);
    const recipes = snapshot.docs.map(
      (d) => ({ ...d.data(), id: d.id }) as CoffeeRecipe
    );
    return { recipes, source: "firestore" };
  }

  return { recipes: readLocalJournal(), source: "local" };
}

export async function saveJournalRecipe(
  recipe: CoffeeRecipe,
  uid?: string | null
): Promise<{ saved: CoffeeRecipe; source: "firestore" | "local" }> {
  const now = new Date().toISOString();
  const id = recipe.id || `brew-${crypto.randomUUID()}`;
  const normalized: CoffeeRecipe = {
    ...recipe,
    id,
    createdAt: recipe.createdAt || now,
    updatedAt: now,
  };

  const db = getFirebaseDb();
  if (db && uid) {
    // Avoid exceeding Firestore's 1MB document limit for very large inline data URLs
    const firestorePayload: CoffeeRecipe =
      normalized.portraitUrl && normalized.portraitUrl.length > 750_000
        ? { ...normalized, portraitUrl: undefined }
        : normalized;

    const docRef = doc(db, "users", uid, "recipes", id);
    await setDoc(docRef, firestorePayload, { merge: true });
    return { saved: normalized, source: "firestore" };
  }

  const current = readLocalJournal().filter((item) => item.id !== id);
  const updated = [normalized, ...current];
  writeLocalJournal(updated);
  return { saved: normalized, source: "local" };
}

export async function deleteJournalRecipe(
  recipeId: string,
  uid?: string | null
): Promise<void> {
  const db = getFirebaseDb();
  if (db && uid) {
    await deleteDoc(doc(db, "users", uid, "recipes", recipeId));
    return;
  }

  const remaining = readLocalJournal().filter((item) => item.id !== recipeId);
  writeLocalJournal(remaining);
}
