"use client";

import React, { useState } from "react";
import { EligibilityItem, checklistPdfUrl } from "@/lib/api";
import {
  DeadlineUrgencyFilter,
  SavedShortlistItem,
  computeSchemeReadiness,
  computeShortlistSeparatedBenefits,
  dispatchAddToCompare,
  downloadCombinedChecklistPdf,
  isOfficialGovDomain,
  matchesDeadlineFilter,
} from "@/lib/documents";
import { DeadlineStatusBadge } from "@/components/DeadlineStatusBadge";
import { DocumentReadinessWidget } from "@/components/DocumentReadinessWidget";
import { RuleProofDrawer } from "@/components/RuleProofDrawer";
import {
  AlertTriangle,
  BookmarkCheck,
  Calculator,
  Coins,
  Columns3,
  ExternalLink,
  FileDown,
  FileSearch,
  Home,
  Printer,
  ShieldCheck,
  TrendingDown,
  Trash2,
  X,
} from "lucide-react";

interface SavedShortlistDrawerProps {
  open: boolean;
  items: SavedShortlistItem[];
  checkedDocs: string[];
  lang: string;
  authenticated: boolean;
  onToggleDoc: (docLabel: string, currentlyChecked: boolean) => void;
  onRemove: (schemeId: string) => void;
  onClear: () => void;
  onClose: () => void;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function SavedShortlistDrawer({
  open,
  items,
  checkedDocs,
  lang,
  authenticated,
  onToggleDoc,
  onRemove,
  onClear,
  onClose,
}: SavedShortlistDrawerProps) {
  const [urgencyFilter, setUrgencyFilter] = useState<DeadlineUrgencyFilter>("all");
  const [loanSliderInr, setLoanSliderInr] = useState<number>(400000);
  const [expandedDocsId, setExpandedDocsId] = useState<string | null>(null);
  const [proofScheme, setProofScheme] = useState<EligibilityItem | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const separated = computeShortlistSeparatedBenefits(items, loanSliderInr);
  const filteredItems = items.filter((item) => matchesDeadlineFilter(item.deadline, urgencyFilter));

  const handleOpenRuleProof = (item: SavedShortlistItem) => {
    setProofScheme({
      schemeId: item.schemeId,
      slug: item.slug,
      name: item.name,
      category: item.category,
      level: item.level,
      state: item.state,
      benefits: item.benefits,
      documentsRequired: item.documentsRequired || [],
      applyUrl: item.applyUrl,
      sourceUrl: item.sourceUrl,
      deadline: item.deadline,
      status: item.status || "NEED_INFO",
      missingFields: [],
      reasons: [],
      ruleTrace: item.ruleTrace,
      estimatedBenefitInr: item.estimatedBenefitInr,
      benefitDisplayValue: item.benefitDisplayValue,
    });
  };

  const handleDownloadCitizenKit = async () => {
    const ids = items.slice(0, 25).map((i) => i.schemeId);
    if (ids.length === 0) return;
    setDownloadingPdf(true);
    setError(null);
    try {
      await downloadCombinedChecklistPdf(ids, checkedDocs, lang);
      setNotice("1-Click Citizen Kit PDF exported cleanly with readiness status & .gov.in portal checks.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export Citizen Kit PDF");
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <>
      <div
        data-testid="saved-shortlist-drawer"
        className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-label="Saved Scheme Shortlist"
      >
        <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
          <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  Saved Scheme Shortlist ({items.length})
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  {authenticated ? "Synced to Account" : "Saved Locally (Guest)"}
                </span>
              </div>
              <h2 className="mt-1 text-base font-bold text-slate-900">
                Bookmarked Schemes &amp; 1-Click Citizen Kit
              </h2>
              <p className="text-xs text-slate-500">
                Separated benefits (Cash, Interest Savings, Health Cover), overlap flags, document readiness &amp; PDF export.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shortlist drawer"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {items.length > 0 && (
            <div className="border-b border-slate-200 bg-emerald-50/50 px-5 py-3.5 space-y-2.5 text-xs">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {separated.annualCashInr > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-white px-3 py-2">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-700">
                      <Coins className="h-3 w-3" /> Cash Per Year
                    </div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {formatInr(separated.annualCashInr)}/yr
                    </div>
                  </div>
                )}
                {separated.oneTimeGrantsInr > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-white px-3 py-2">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-700">
                      <Home className="h-3 w-3" /> Capital / Grants
                    </div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {formatInr(separated.oneTimeGrantsInr)}
                    </div>
                  </div>
                )}
                {separated.loanSchemesCount > 0 && (
                  <div className="rounded-xl border border-sky-200 bg-white px-3 py-2">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-sky-900">
                      <TrendingDown className="h-3 w-3" /> Interest Savings
                    </div>
                    <div className="text-sm font-extrabold text-slate-900">
                      ~{formatInr(separated.estimatedInterestSavingsInr)}/yr
                    </div>
                  </div>
                )}
                {separated.healthCoverInr > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-white px-3 py-2">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-amber-800">
                      <ShieldCheck className="h-3 w-3" /> Health Coverage
                    </div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {formatInr(separated.healthCoverInr)}{" "}
                      <span className="text-[10px] font-medium text-slate-600">per family limit</span>
                    </div>
                  </div>
                )}
              </div>

              {separated.loanSchemesCount > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                  <Calculator className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="font-semibold text-slate-700">Loan Amount Slider:</span>
                  <input
                    type="range"
                    min={100000}
                    max={1000000}
                    step={50000}
                    value={loanSliderInr}
                    onChange={(e) => setLoanSliderInr(Number(e.target.value))}
                    aria-label="Simulate shortlisted loan amount"
                    className="flex-1 accent-emerald-600"
                  />
                  <span className="font-bold text-emerald-800">{formatInr(loanSliderInr)}</span>
                </div>
              )}

              {separated.conflicts.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-2.5 text-[11px] text-amber-950">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                    Overlap Guard ({separated.conflicts.length} scheme excluded from totals):
                  </div>
                  <ul className="mt-1 space-y-0.5">
                    {separated.conflicts.map((c) => (
                      <li key={c.excludedSlug}>
                        • <strong>{c.excludedSlug}</strong> ({c.groupLabel}): {c.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex flex-wrap items-center gap-1 text-[11px]">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "approaching", label: "Approaching" },
                      { id: "urgent_and_upcoming", label: "Dated" },
                      { id: "rolling", label: "Rolling" },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setUrgencyFilter(f.id)}
                      className={`rounded-full px-2.5 py-0.5 font-semibold transition ${
                        urgencyFilter === f.id
                          ? "bg-[#059669] text-white"
                          : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {notice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {notice}
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}

            {items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-600">
                No schemes shortlisted yet. Click <strong>&ldquo;Shortlist&rdquo;</strong> on any scheme card in Chat or the Scheme Directory to build your Citizen Kit.
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                No shortlisted schemes match this deadline filter.
              </div>
            ) : (
              filteredItems.map((item) => {
                const title = item.name?.[lang] || item.name?.en || item.slug;
                const readiness = computeSchemeReadiness(item.documentsRequired, checkedDocs);
                const docsOpen = expandedDocsId === item.schemeId;
                const govVerified = isOfficialGovDomain(item.applyUrl || item.sourceUrl);
                const conflictNote = separated.conflicts.find((c) => c.excludedSlug === item.slug);
                return (
                  <div
                    key={item.schemeId}
                    data-testid={`shortlist-card-${item.slug}`}
                    className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-xs shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
                          {govVerified && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                              <ShieldCheck className="h-3 w-3" />
                              .gov.in Verified
                            </span>
                          )}
                          {item.status && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                item.status === "ELIGIBLE"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : item.status === "NEED_INFO"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {item.status === "ELIGIBLE"
                                ? "Confirmed"
                                : item.status === "NEED_INFO"
                                ? "Needs Info"
                                : "Not Eligible"}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          <span className="capitalize">{item.category.replaceAll("_", " ")}</span>
                          <span>·</span>
                          <span>{item.state ? `${item.level} · ${item.state}` : "CENTRAL · All India"}</span>
                          <DeadlineStatusBadge deadline={item.deadline} />
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.benefitDisplayValue && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 ring-1 ring-emerald-200">
                            {item.benefitDisplayValue}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemove(item.schemeId)}
                          aria-label={`Remove ${title} from shortlist`}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {conflictNote && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                        <strong>Excluded because:</strong> Overlaps with <code>{conflictNote.keptSlug}</code> ({conflictNote.groupLabel}).
                      </div>
                    )}

                    <p className="leading-relaxed text-slate-600">
                      {item.benefits?.[lang] || item.benefits?.en}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          dispatchAddToCompare(item);
                          setNotice(`Added "${title}" to Compare tray (open Compare on Chat or Schemes page).`);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
                      >
                        <Columns3 className="h-3.5 w-3.5 text-emerald-600" />
                        Compare
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenRuleProof(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
                      >
                        <FileSearch className="h-3.5 w-3.5 text-emerald-600" />
                        How We Decided
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDocsId(docsOpen ? null : item.schemeId)
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold transition ${
                          readiness.isReadyToApply
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                            : "border-amber-300 bg-amber-50 text-amber-900"
                        }`}
                      >
                        {readiness.total === 0
                          ? "Docs: None"
                          : `Docs: ${readiness.readyCount}/${readiness.total} (${readiness.percentage}%)`}
                      </button>

                      <a
                        href={checklistPdfUrl(item.schemeId, checkedDocs, lang)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        Checklist PDF
                      </a>

                      {(item.applyUrl || item.sourceUrl) && (
                        <a
                          href={item.applyUrl || item.sourceUrl || "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-slate-600 hover:text-slate-900"
                        >
                          Portal
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    {docsOpen && item.documentsRequired?.length > 0 && (
                      <div className="pt-1">
                        <DocumentReadinessWidget
                          schemeId={item.schemeId}
                          requiredDocs={item.documentsRequired}
                          checkedDocs={checkedDocs}
                          onToggleDoc={onToggleDoc}
                          defaultExpanded
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
            <button
              type="button"
              data-testid="clear-shortlist-btn"
              disabled={items.length === 0}
              onClick={onClear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Shortlist
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="print-citizen-kit-btn"
                disabled={items.length === 0}
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-40"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Citizen Kit
              </button>
              <button
                type="button"
                data-testid="one-click-citizen-kit-btn"
                disabled={downloadingPdf || items.length === 0}
                onClick={() => void handleDownloadCitizenKit()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-4 py-1.5 font-semibold text-white hover:bg-[#047857] disabled:opacity-40 dark:bg-[#10b981] dark:text-slate-950"
              >
                <FileDown className="h-3.5 w-3.5" />
                {downloadingPdf ? "Generating Citizen Kit..." : "Download Citizen Kit (PDF)"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <RuleProofDrawer
        scheme={proofScheme}
        lang={lang}
        checkedDocs={checkedDocs}
        onToggleDoc={onToggleDoc}
        onClose={() => setProofScheme(null)}
      />
    </>
  );
}
