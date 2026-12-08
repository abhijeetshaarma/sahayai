"use client";

import React, { useEffect, useState } from "react";
import { EligibilityItem } from "@/lib/api";
import { buildMasterDocumentKit, downloadCombinedChecklistPdf } from "@/lib/documents";
import { CheckCircle2, FileDown, Layers, PackageCheck, X } from "lucide-react";

interface MasterDocumentKitDrawerProps {
  open: boolean;
  lang: string;
  eligibleSchemes: EligibilityItem[];
  needInfoSchemes: EligibilityItem[];
  checkedDocs: string[];
  onToggleDoc: (docLabel: string, currentlyChecked: boolean) => void;
  onClose: () => void;
}

export function MasterDocumentKitDrawer({
  open,
  lang,
  eligibleSchemes,
  needInfoSchemes,
  checkedDocs,
  onToggleDoc,
  onClose,
}: MasterDocumentKitDrawerProps) {
  const [scope, setScope] = useState<"eligible" | "all">(() =>
    eligibleSchemes.length > 0 ? "eligible" : "all"
  );
  const [filterMode, setFilterMode] = useState<"all" | "missing" | "ready">("all");
  const [downloading, setDownloading] = useState(false);
  useEffect(() => {
    if (open) setScope(eligibleSchemes.length > 0 ? "eligible" : "all");
  }, [open, eligibleSchemes.length]);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const activeSchemes =
    scope === "eligible" && eligibleSchemes.length > 0
      ? eligibleSchemes
      : [...eligibleSchemes, ...needInfoSchemes];

  const entries = buildMasterDocumentKit(activeSchemes, checkedDocs, lang);
  const readyCount = entries.filter((e) => e.isReady).length;
  const totalCount = entries.length;
  const overallPct = totalCount > 0 ? Math.round((readyCount * 100) / totalCount) : 100;

  const visibleEntries = entries.filter((e) => {
    if (filterMode === "missing") return !e.isReady;
    if (filterMode === "ready") return e.isReady;
    return true;
  });

  const handleToggleMasterEntry = (toggleToken: string, variants: string[], isReady: boolean) => {
    // Toggle using primary canonical token; if unchecking, clear matching variants cleanly
    onToggleDoc(toggleToken, isReady);
    if (isReady && variants.length > 0) {
      for (const v of variants) {
        if (v !== toggleToken) {
          onToggleDoc(v, true);
        }
      }
    }
  };

  const handleExportMasterPdf = async () => {
    const ids = activeSchemes.slice(0, 25).map((s) => s.schemeId);
    if (ids.length === 0) return;
    setDownloading(true);
    setError(null);
    try {
      await downloadCombinedChecklistPdf(ids, checkedDocs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export Master Kit PDF");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Master Document Kit"
    >
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
              <PackageCheck className="h-3.5 w-3.5" />
              Deduplicated Master Document Kit
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-900">
              One Checklist Across All Matched Schemes ({activeSchemes.length})
            </h2>
            <p className="text-xs text-slate-500">
              Duplicate documents across schemes are merged below. Mark &ldquo;Have It&rdquo; once to update readiness percentages everywhere.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Master Document Kit"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={eligibleSchemes.length === 0}
                onClick={() => setScope("eligible")}
                className={`rounded-full px-3 py-1 font-semibold transition ${
                  scope === "eligible" && eligibleSchemes.length > 0
                    ? "bg-emerald-600 text-white"
                    : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40"
                }`}
              >
                Eligible Only ({eligibleSchemes.length})
              </button>
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`rounded-full px-3 py-1 font-semibold transition ${
                  scope === "all" || eligibleSchemes.length === 0
                    ? "bg-emerald-600 text-white"
                    : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                }`}
              >
                Eligible + Need Info ({eligibleSchemes.length + needInfoSchemes.length})
              </button>
            </div>

            <div className="flex items-center gap-1 text-[11px]">
              {(["all", "missing", "ready"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFilterMode(m)}
                  className={`rounded-lg px-2 py-1 font-medium capitalize ${
                    filterMode === m
                      ? "bg-slate-800 text-white"
                      : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {m === "all" ? `All (${totalCount})` : m === "missing" ? `Missing (${totalCount - readyCount})` : `Ready (${readyCount})`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="flex-1">
              <div className="mb-1 flex items-center justify-between font-semibold text-slate-800">
                <span>
                  {readyCount} of {totalCount} Unique Documents Ready
                </span>
                <span className={overallPct === 100 ? "text-emerald-700" : "text-amber-800"}>
                  {overallPct}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full transition-all ${
                    overallPct === 100 ? "bg-emerald-600" : "bg-amber-500"
                  }`}
                  style={{ width: `${overallPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          {visibleEntries.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
              {totalCount === 0
                ? "No documents required for the selected schemes."
                : "No documents match this filter."}
            </div>
          ) : (
            visibleEntries.map((entry) => (
              <div
                key={entry.key}
                data-testid={`master-doc-row-${entry.key}`}
                className={`rounded-xl border p-3 text-xs transition ${
                  entry.isReady
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">{entry.canonicalLabel}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                        <Layers className="h-3 w-3" />
                        Required by {entry.schemeCount} scheme{entry.schemeCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    {entry.variants.length > 1 && (
                      <p className="mt-1 text-[11px] text-slate-500">
                        Covers: {entry.variants.join(" · ")}
                      </p>
                    )}
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {entry.schemeTitles.slice(0, 6).map((title) => (
                        <span
                          key={title}
                          className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                        >
                          {title}
                        </span>
                      ))}
                      {entry.schemeTitles.length > 6 && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                          +{entry.schemeTitles.length - 6} more
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid={`master-doc-toggle-${entry.key}`}
                    onClick={() =>
                      handleToggleMasterEntry(entry.toggleToken, entry.variants, entry.isReady)
                    }
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                      entry.isReady
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : "border border-slate-300 bg-white text-slate-800 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {entry.isReady ? "Have It ✓" : "Have It"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
          <span className="text-[11px] text-slate-500">
            Checked items sync automatically across all scheme cards & Print Summary.
          </span>
          <button
            type="button"
            disabled={downloading || activeSchemes.length === 0}
            onClick={() => void handleExportMasterPdf()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-1.5 font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
          >
            <FileDown className="h-3.5 w-3.5" />
            {downloading ? "Generating PDF..." : "Export Combined Kit PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
