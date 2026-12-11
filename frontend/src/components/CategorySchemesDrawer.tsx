"use client";

import React, { useEffect, useState } from "react";
import { SchemeItem, apiFetch, checklistPdfUrl } from "@/lib/api";
import {
  SavedShortlistItem,
  fromSchemeItem,
  isOfficialGovDomain,
  isSchemeShortlisted,
  loadShortlist,
  pushShortlistToggleToServer,
  toggleShortlistScheme,
} from "@/lib/documents";
import { Bookmark, CheckCircle2, ExternalLink, FileDown, ShieldCheck, Sparkles, X } from "lucide-react";

interface CategorySchemesDrawerProps {
  category: { id: string; categoryFilter: string; label: string; defaultQuery: string } | null;
  stateScope: string;
  lang: string;
  checkedDocs: string[];
  onCheckEligibility: (queryText: string) => void;
  onInspectRule: (slug: string) => void;
  onClose: () => void;
}

function summarizeRuleNode(node: unknown): string[] {
  if (!node || typeof node !== "object") return [];
  const obj = node as Record<string, unknown>;
  if (Array.isArray(obj.all)) {
    return obj.all.flatMap(summarizeRuleNode);
  }
  if (Array.isArray(obj.any)) {
    const subs = obj.any.flatMap(summarizeRuleNode);
    return subs.length > 0 ? [`Any of: ${subs.slice(0, 3).join(" OR ")}`] : [];
  }
  if (obj.not) {
    const subs = summarizeRuleNode(obj.not);
    return subs.map((s) => `Not (${s})`);
  }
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
    if (op === "in" && Array.isArray(val)) {
      return [`${field}: ${val.join(" / ")}`];
    }
    if (typeof val === "boolean") {
      return [`${field}: ${val ? "Yes" : "No"}`];
    }
    return [`${field} ${op === "eq" ? "=" : op} ${String(val)}`];
  }
  return [];
}

export function CategorySchemesDrawer({
  category,
  stateScope,
  lang,
  checkedDocs,
  onCheckEligibility,
  onInspectRule,
  onClose,
}: CategorySchemesDrawerProps) {
  const [schemes, setSchemes] = useState<SchemeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [shortlist, setShortlist] = useState<SavedShortlistItem[]>([]);

  useEffect(() => {
    setShortlist(loadShortlist());
  }, [category]);

  useEffect(() => {
    if (!category) return;
    setLoading(true);
    const params = new URLSearchParams({
      category: category.categoryFilter,
      size: "24",
      sortBy: "slug",
    });
    if (stateScope) {
      params.set("state", stateScope);
    }
    apiFetch<{ content: SchemeItem[] }>(`/api/schemes?${params.toString()}`)
      .then((res) => setSchemes(res.content || []))
      .catch(() => setSchemes([]))
      .finally(() => setLoading(false));
  }, [category, stateScope]);

  if (!category) return null;

  const handleShortlist = (item: SchemeItem) => {
    const { next, added } = toggleShortlistScheme(fromSchemeItem(item), shortlist);
    setShortlist(next);
    void pushShortlistToggleToServer(item.id, added);
  };

  return (
    <div
      data-testid="category-schemes-drawer"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`${category.label} Schemes Preview`}
    >
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                <Sparkles className="h-3.5 w-3.5" />
                Category Explorer
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                {stateScope || "All India"}
              </span>
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-900">{category.label}</h2>
            <p className="text-xs text-slate-500">
              Preview rules, benefits &amp; required documents, or run an instant deterministic check.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category schemes drawer"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-emerald-50/50 px-5 py-3 text-xs">
          <span className="font-medium text-slate-700">
            Showing {schemes.length} active scheme{schemes.length === 1 ? "" : "s"} in{" "}
            <strong className="capitalize">{category.categoryFilter.replaceAll("_", " ")}</strong>
          </span>
          <button
            type="button"
            data-testid="category-check-eligibility-btn"
            onClick={() => {
              onClose();
              onCheckEligibility(category.defaultQuery);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-1.5 font-semibold text-white hover:bg-[#047857] dark:bg-[#10b981] dark:text-slate-950"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Check My Eligibility →
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
          {loading ? (
            <div className="rounded-xl border border-slate-200 p-4 text-center text-slate-500">
              Loading {category.label} schemes...
            </div>
          ) : schemes.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-slate-600">
              No state-restricted schemes matched that filter; click &ldquo;Check My Eligibility&rdquo; above to check Central schemes too.
            </div>
          ) : (
            schemes.map((s) => {
              const title = s.name?.[lang] || s.name?.en || s.slug;
              const benefitText = s.benefits?.[lang] || s.benefits?.en || "";
              const rules = summarizeRuleNode(s.rule);
              const shortlisted = isSchemeShortlisted(s.id, shortlist);
              const govVerified = isOfficialGovDomain(s.applyUrl || s.sourceUrl);
              return (
                <div
                  key={s.id}
                  data-testid={`category-scheme-${s.slug}`}
                  className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
                        {govVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                            <ShieldCheck className="h-3 w-3" />
                            .gov.in
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {s.level}
                        {s.state ? ` · ${s.state}` : " · All India"}
                        {s.deadline ? ` · Due ${s.deadline}` : " · Rolling / Open"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleShortlist(s)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ring-1 transition ${
                        shortlisted
                          ? "bg-amber-100 text-amber-900 ring-amber-300"
                          : "bg-slate-50 text-slate-700 ring-slate-300 hover:bg-amber-50"
                      }`}
                    >
                      <Bookmark className="h-3 w-3" />
                      {shortlisted ? "Shortlisted ✓" : "Shortlist"}
                    </button>
                  </div>

                  {benefitText && <p className="leading-relaxed text-slate-700">{benefitText}</p>}

                  {rules.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {rules.slice(0, 4).map((r) => (
                        <span
                          key={r}
                          className="rounded-md border border-emerald-200 bg-emerald-50/70 px-2 py-0.5 text-[11px] font-medium text-emerald-900"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  )}

                  {s.documentsRequired && s.documentsRequired.length > 0 && (
                    <div className="text-[11px] text-slate-600">
                      <strong>Documents:</strong> {s.documentsRequired.slice(0, 4).join(" · ")}
                      {s.documentsRequired.length > 4 ? ` (+${s.documentsRequired.length - 4} more)` : ""}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onCheckEligibility(
                          `Check if I am eligible for ${s.name?.en || s.slug}${stateScope ? ` in ${stateScope}` : ""}.`
                        );
                      }}
                      className="rounded-lg bg-[#059669] px-3 py-1 font-semibold text-white hover:bg-[#047857] dark:bg-[#10b981] dark:text-slate-950"
                    >
                      Check My Eligibility
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInspectRule(s.slug);
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Inspect Rule
                    </button>
                    <a
                      href={checklistPdfUrl(s.id, checkedDocs, lang)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <FileDown className="h-3 w-3" />
                      Checklist PDF
                    </a>
                    {(s.applyUrl || s.sourceUrl) && (
                      <a
                        href={s.applyUrl || s.sourceUrl || "#"}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-slate-600 hover:underline"
                      >
                        Portal <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
