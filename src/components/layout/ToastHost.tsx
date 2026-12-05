"use client";

import { useEffect } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useBaristaStore } from "@/store/useBaristaStore";

export function ToastHost() {
  const toast = useBaristaStore((s) => s.toast);
  const clearToast = useBaristaStore((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => clearToast(), 4200);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;

  const toneStyles =
    toast.tone === "success"
      ? "bg-[#1E1815] text-[#FCF9F4] border-[#385E47]"
      : toast.tone === "error"
      ? "bg-[#6E1F1B] text-[#FCF9F4] border-[#A8322D]"
      : "bg-[#1E1815] text-[#FCF9F4] border-[#5E5046]";

  const Icon =
    toast.tone === "success"
      ? CheckCircle2
      : toast.tone === "error"
      ? AlertCircle
      : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-md"
    >
      <div
        className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-[0_12px_32px_rgba(30,24,21,0.22)] ${toneStyles}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={clearToast}
          aria-label="Dismiss notification"
          className="ml-1 rounded p-0.5 opacity-75 transition hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
