"use client";

import { useState } from "react";
import {
  X,
  Copy,
  Check,
  ShoppingBasket,
  Coffee,
  Milk,
  Sparkles,
  Wrench,
} from "lucide-react";
import { useBaristaStore } from "@/store/useBaristaStore";
import { formatShoppingListText } from "@/features/share-recipe/formatRecipeShare";

const CATEGORY_META = [
  { key: "beans" as const, label: "Beans & Roast", Icon: Coffee },
  { key: "milk" as const, label: "Milk & Alternatives", Icon: Milk },
  { key: "flavoring" as const, label: "Flavorings & Garnish", Icon: Sparkles },
  { key: "equipment" as const, label: "Brewing Equipment", Icon: Wrench },
];

export function ShoppingListDrawer() {
  const open = useBaristaStore((s) => s.shoppingDrawerOpen);
  const setOpen = useBaristaStore((s) => s.setShoppingDrawerOpen);
  const recipe = useBaristaStore((s) => s.activeRecipe);
  const showToast = useBaristaStore((s) => s.showToast);

  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = async () => {
    try {
      const text = formatShoppingListText(recipe);
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast("Grocery list copied to clipboard!", "success");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast("Clipboard permission denied by browser.", "error");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1E1815]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shopping-drawer-title"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#DFD5C5] bg-[#FCF9F4] shadow-[-20px_0_50px_rgba(30,24,21,0.2)]">
        <div className="flex items-start justify-between gap-4 border-b border-[#E6DDD0] px-6 py-5">
          <div>
            <div className="flex items-center gap-2 text-[#9B4527]">
              <ShoppingBasket className="h-4 w-4" />
              <span className="text-xs font-semibold">Grocery & Gear List</span>
            </div>
            <h2
              id="shopping-drawer-title"
              className="mt-1 font-display text-2xl font-semibold text-[#1E1815]"
            >
              {recipe.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close shopping list"
            className="rounded-full border border-[#D8CCBA] bg-[#F6F1E9] p-2 text-[#5E5046] hover:text-[#1E1815]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {CATEGORY_META.map(({ key, label, Icon }) => {
            const items = recipe.shoppingList.filter(
              (item) => item.category === key
            );
            if (items.length === 0) return null;

            return (
              <div key={key}>
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5E5046]">
                  <Icon className="h-3.5 w-3.5 text-[#9B4527]" />
                  <span>{label}</span>
                </h3>
                <ul className="mt-2.5 divide-y divide-[#ECE3D6] rounded-xl border border-[#E6DDD0] bg-[#F6F1E9]">
                  {items.map((item) => {
                    const isChecked = Boolean(checkedIds[item.id]);
                    return (
                      <li key={item.id}>
                        <label className="flex cursor-pointer items-start gap-3 px-3.5 py-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleItem(item.id)}
                            className="mt-0.5 h-4 w-4 accent-[#9B4527]"
                          />
                          <div className="flex-1">
                            <p
                              className={`text-sm font-medium ${
                                isChecked
                                  ? "text-[#8A7B6D] line-through"
                                  : "text-[#1E1815]"
                              }`}
                            >
                              {item.name}
                              {item.optional && (
                                <span className="ml-1.5 text-xs font-normal text-[#7A6B5E]">
                                  (optional)
                                </span>
                              )}
                            </p>
                            <p className="mt-0.5 text-xs text-[#5E5046]">
                              {item.quantity}
                            </p>
                          </div>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="border-t border-[#E6DDD0] bg-[#F6F1E9] px-6 py-4">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E1815] px-4 py-3 text-sm font-medium text-[#FCF9F4] transition hover:bg-[#332925]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#8BD4A3]" />
                <span>Copied Grocery List</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copy Grocery List</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
