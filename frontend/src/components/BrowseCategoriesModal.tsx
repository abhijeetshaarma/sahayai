"use client";

import React from "react";
import { Layers, X } from "lucide-react";

export interface CategoryModalItem {
  id: string;
  categoryFilter: string;
  label: string;
  defaultQuery: string;
}

interface BrowseCategoriesModalProps {
  open: boolean;
  categories: CategoryModalItem[];
  stateScope: string;
  onSelectCategory: (cat: CategoryModalItem) => void;
  onClose: () => void;
}

export function BrowseCategoriesModal({
  open,
  categories,
  stateScope,
  onSelectCategory,
  onClose,
}: BrowseCategoriesModalProps) {
  if (!open) return null;

  return (
    <div
      data-testid="browse-categories-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Browse 12 Welfare Scheme Categories"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700">
              <Layers className="h-3.5 w-3.5" />
              Pan-India Category Explorer
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              Browse {categories.length} Welfare Categories
            </h2>
            <p className="text-xs text-slate-500">
              Scope: {stateScope || "All India"} — pick any life stage to inspect matching schemes &amp; rules.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category browser"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-2.5 overflow-y-auto p-5 sm:grid-cols-2">
          {categories.map((chip) => (
            <button
              key={chip.id}
              type="button"
              data-testid={`life-stage-${chip.id}`}
              onClick={() => onSelectCategory(chip)}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left text-xs font-semibold text-slate-800 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-950"
            >
              <span>{chip.label}</span>
              <span className="text-[11px] font-bold text-emerald-700">Explore →</span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
