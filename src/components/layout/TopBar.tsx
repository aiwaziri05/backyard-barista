"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Coffee,
  BookMarked,
  LogIn,
  LogOut,
  Cloud,
  HardDrive,
  Sparkles,
  X,
} from "lucide-react";
import { useAuthJournal } from "@/features/recipe-journal/AuthProvider";
import { useBaristaStore } from "@/store/useBaristaStore";

interface HealthPayload {
  geminiConfigured: boolean;
  firebaseConfigured: boolean;
  models: { liveModel: string; textModel: string; imageModel: string };
}

export function TopBar() {
  const pathname = usePathname();
  const {
    user,
    firebaseEnabled,
    signInGoogle,
    signInEmailPassword,
    signUpEmailPassword,
    signOut,
  } = useAuthJournal();
  const journalCount = useBaristaStore((s) => s.journalRecipes.length);
  const journalSource = useBaristaStore((s) => s.journalSource);

  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: HealthPayload) => setHealth(data))
      .catch(() => null);
  }, []);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      if (isRegisterMode) {
        await signUpEmailPassword(email, password);
      } else {
        await signInEmailPassword(email, password);
      }
      setAuthDialogOpen(false);
      setEmail("");
      setPassword("");
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Authentication failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError(null);
    setSubmitting(true);
    try {
      await signInGoogle();
      setAuthDialogOpen(false);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Google sign-in failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E1D7C8] bg-[#F6F1E9]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="group flex items-center gap-2.5 text-[#1E1815]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1E1815] text-[#FCF9F4] transition-transform duration-200 group-hover:scale-105">
                <Coffee className="h-4 w-4" strokeWidth={2} />
              </span>
              <span className="font-display text-lg font-semibold tracking-tight sm:text-xl">
                The Backyard Barista
              </span>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-1 sm:flex">
              <Link
                href="/"
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  pathname === "/"
                    ? "bg-[#1E1815] text-[#FCF9F4]"
                    : "text-[#5E5046] hover:bg-[#EEE6DA] hover:text-[#1E1815]"
                }`}
              >
                Brew Studio
              </Link>
              <Link
                href="/journal"
                className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  pathname === "/journal"
                    ? "bg-[#1E1815] text-[#FCF9F4]"
                    : "text-[#5E5046] hover:bg-[#EEE6DA] hover:text-[#1E1815]"
                }`}
              >
                <BookMarked className="h-3.5 w-3.5" />
                <span>Recipe Journal</span>
                <span
                  className={`tabular-measure rounded-full px-1.5 py-0.5 text-xs ${
                    pathname === "/journal"
                      ? "bg-[#FCF9F4]/20 text-[#FCF9F4]"
                      : "bg-[#E6DCCB] text-[#1E1815]"
                  }`}
                >
                  {journalCount}
                </span>
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {health && (
              <span
                title={
                  health.geminiConfigured
                    ? `Gemini Live ready (${health.models.liveModel})`
                    : "Add GEMINI_API_KEY in .env.local to activate live AI"
                }
                className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium md:inline-flex ${
                  health.geminiConfigured
                    ? "border-[#BBD0C2] bg-[#EDF4EF] text-[#284735]"
                    : "border-[#DFC6A6] bg-[#FAF0E1] text-[#7A4B12]"
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {health.geminiConfigured ? "Gemini Key Ready" : "Set GEMINI_API_KEY"}
              </span>
            )}

            <Link
              href="/journal"
              className="flex items-center gap-1.5 rounded-full border border-[#D8CCBA] bg-[#FCF9F4] px-3 py-1.5 text-xs font-medium text-[#1E1815] sm:hidden"
            >
              <BookMarked className="h-3.5 w-3.5" />
              <span className="tabular-measure">{journalCount}</span>
            </Link>

            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 rounded-full border border-[#D8CCBA] bg-[#FCF9F4] px-3 py-1.5 text-xs text-[#5E5046] lg:inline-flex">
                  <Cloud className="h-3.5 w-3.5 text-[#385E47]" />
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CCBA] bg-[#FCF9F4] px-3 py-1.5 text-xs font-medium text-[#1E1815] transition hover:bg-[#EEE6DA]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : firebaseEnabled ? (
              <button
                type="button"
                onClick={() => setAuthDialogOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#C8BAA5] bg-[#FCF9F4] px-3.5 py-1.5 text-xs font-medium text-[#1E1815] transition hover:bg-[#EEE6DA]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            ) : (
              <span
                title="Add NEXT_PUBLIC_FIREBASE_* env vars to enable cloud sync"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CCBA] bg-[#FCF9F4] px-3 py-1.5 text-xs text-[#5E5046]"
              >
                <HardDrive className="h-3.5 w-3.5" />
                <span>
                  {journalSource === "firestore" ? "Cloud Sync" : "Local Journal"}
                </span>
              </span>
            )}
          </div>
        </div>
      </header>

      {authDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1815]/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-dialog-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#DFD5C5] bg-[#FCF9F4] p-6 shadow-[0_24px_60px_rgba(30,24,21,0.28)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="auth-dialog-title"
                  className="font-display text-2xl font-semibold text-[#1E1815]"
                >
                  {isRegisterMode ? "Create Journal Account" : "Sign In to Journal"}
                </h2>
                <p className="mt-1 text-sm text-[#5E5046]">
                  Sync your custom coffee recipes and tasting notes with Firebase.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthDialogOpen(false)}
                aria-label="Close sign in dialog"
                className="rounded-lg p-1.5 text-[#5E5046] hover:bg-[#EEE6DA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleGoogleAuth()}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E1815] px-4 py-2.5 text-sm font-medium text-[#FCF9F4] transition hover:bg-[#322925] disabled:opacity-50"
            >
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3 text-xs text-[#5E5046]">
              <span className="h-px flex-1 bg-[#E1D7C8]" />
              <span>or with email</span>
              <span className="h-px flex-1 bg-[#E1D7C8]" />
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-3">
              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-[#5E5046]"
                >
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8CCBA] bg-[#F6F1E9] px-3.5 py-2 text-sm text-[#1E1815]"
                  placeholder="barista@example.com"
                />
              </div>
              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-[#5E5046]"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8CCBA] bg-[#F6F1E9] px-3.5 py-2 text-sm text-[#1E1815]"
                  placeholder="At least 6 characters"
                />
              </div>

              {authError && (
                <p className="rounded-lg border border-[#E5BDBB] bg-[#FBECEB] px-3 py-2 text-xs text-[#8E2621]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#9B4527] px-4 py-2.5 text-sm font-medium text-[#FCF9F4] transition hover:bg-[#7D351C] disabled:opacity-50"
              >
                {submitting
                  ? "Connecting..."
                  : isRegisterMode
                  ? "Create Account"
                  : "Sign In"}
              </button>
            </form>

            <button
              type="button"
              onClick={() => setIsRegisterMode((prev) => !prev)}
              className="mt-4 w-full text-center text-xs font-medium text-[#5E5046] underline underline-offset-4 hover:text-[#1E1815]"
            >
              {isRegisterMode
                ? "Already have an account? Sign in"
                : "New here? Create a Firebase journal account"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
