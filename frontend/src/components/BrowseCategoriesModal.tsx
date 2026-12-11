"use client";

import React, { useEffect, useState } from "react";
import { SchemeItem, apiFetch } from "@/lib/api";
import { isOfficialGovDomain } from "@/lib/documents";
import { CheckCircle2, Layers, Scale, ShieldCheck, X } from "lucide-react";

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
  lang?: string;
  onSelectCategory: (cat: CategoryModalItem) => void;
  onCheckEligibility?: (queryText: string) => void;
  onInspectRule?: (slug: string) => void;
  onClose: () => void;
}

function summarizeRule(node: unknown): string[] {
  if (!node || typeof node !== "object") return [];
  const obj = node as Record<string, unknown>;
  if (Array.isArray(obj.all)) return obj.all.flatMap(summarizeRule);
  if (Array.isArray(obj.any)) {
    const subs = obj.any.flatMap(summarizeRule);
    return subs.length > 0 ? [`Any of: ${subs.slice(0, 3).join(" OR ")}`] : [];
  }
  if (obj.not) return summarizeRule(obj.not).map((s) => `Not (${s})`);
  if (typeof obj.field === "string") {
    const field = obj.field.replaceAll("_", " ");
    const op = String(obj.op || "eq");
    const val = obj.value;
    if (op === "lte" && obj.field === "annual_income") {
      return [`Family income ≤ ₹${Number(val).toLocaleString("en-IN")}`];
    }
    if (op === "between" && Array.isArray(val) && val.length === 2) {
      return [`${field}: ${val[0]}–${val[1]}`];
    }
    if (op === "in" && Array.isArray(val)) return [`${field}: ${val.join(" / ")}`];
    if (typeof val === "boolean") return [`${field}: ${val ? "Yes" : "No"}`];
    return [`${field} ${op === "eq" ? "=" : op} ${String(val)}`];
  }
  return [];
}

export function BrowseCategoriesModal({
  open,
  categories,
  stateScope,
  lang = "en",
  onSelectCategory,
  onCheckEligibility,
  onInspectRule,
  onClose,
}: BrowseCategoriesModalProps) {
  const [selectedId, setSelectedId] = useState<string>(categories[0]?.id || "student");
  const [previewSchemes, setPreviewSchemes] = useState<SchemeItem[]>([]);
  const [loading, setLoading] = useState(false);

  const activeCategory = categories.find((c) => c.id === selectedId) || categories[0];

  useEffect(() => {
    if (!open || !activeCategory) return;
    setLoading(true);
    const params = new URLSearchParams({
      category: activeCategory.categoryFilter,
      size: "8",
      sortBy: "slug",
    });
    if (stateScope) {
      params.set("state", stateScope);
    }
    apiFetch<{ content: SchemeItem[] }>(`/api/schemes?${params.toString()}`)
      .then((res) => setPreviewSchemes(res.content || []))
      .catch(() => setPreviewSchemes([]))
      .finally(() => setLoading(false));
  }, [open, activeCategory, stateScope]);

  if (!open) return null;

  return (
    <div
      data-testid="browse-categories-modal"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Browse 12 Welfare Scheme Categories"
    >
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700">
              <Layers className="h-3.5 w-3.5" />
              Pan-India Category Explorer
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              Browse {categories.length} Welfare Categories &amp; Live Rules
            </h2>
            <p className="text-xs text-slate-500">
              Scope: {stateScope || "All India"} — select any life stage to preview live schemes &amp; deterministic rules.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category browser"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {categories.map((chip) => {
              const active = chip.id === activeCategory?.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  data-testid={`life-stage-${chip.id}`}
                  onClick={() => setSelectedId(chip.id)}
                  className={`rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    active
                      ? "border-emerald-500 bg-emerald-600 text-white"
                      : "border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {activeCategory && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{activeCategory.label}</h3>
                <p className="text-[11px] text-slate-500">
                  Live scheme previews &amp; deterministic conditions ({previewSchemes.length} shown)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectCategory(activeCategory)}
                className="text-xs font-semibold text-emerald-700 hover:underline focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                Open Full Category List →
              </button>
            </div>
          )}

          {loading ? (
            <div className="rounded-xl border border-slate-200 p-4 text-xs text-slate-500">
              Loading live schemes &amp; rule conditions...
            </div>
          ) : previewSchemes.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              No state-restricted schemes found in this category for {stateScope}. Switch to All India or check Central schemes.
            </div>
          ) : (
            previewSchemes.map((s) => {
              const title = s.name?.[lang] || s.name?.en || s.slug;
              const benefit = s.benefits?.[lang] || s.benefits?.en || "";
              const rules = summarizeRule(s.rule).slice(0, 3);
              const isGov = isOfficialGovDomain(s.applyUrl || s.sourceUrl);
              return (
                <div
                  key={s.id}
                  className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{title}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200">
                        {s.level}{s.state ? ` · ${s.state}` : " · All India"}
                      </span>
                      {isGov && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                          <ShieldCheck className="h-3 w-3" />
                          .gov.in
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-slate-700">{benefit}</p>
                  {rules.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {rules.map((r, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700 ring-1 ring-slate-200"
                        >
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          {r}
                        </span>
                      ))}
                    </div>
                  )}
                  {onInspectRule && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onInspectRule(s.slug)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                      >
                        <Scale className="h-3 w-3" />
                        Inspect Rule Ledger
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
          {activeCategory && onCheckEligibility ? (
            <button
              type="button"
              data-testid="browse-categories-check-btn"
              onClick={() => onCheckEligibility(activeCategory.defaultQuery)}
              className="rounded-lg bg-[#059669] px-4 py-1.5 font-semibold text-white hover:bg-[#047857] focus-visible:ring-2 focus-visible:ring-emerald-400 dark:bg-[#10B981] dark:text-[#020617]"
            >
              Check My Eligibility →
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
