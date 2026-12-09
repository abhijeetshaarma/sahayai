"use client";

import React, { useEffect } from "react";
import {
  BenefitStackSummary,
  ChatSource,
  EligibilityItem,
  SchemeBenefitBreakdown,
} from "@/lib/api";
import {
  computeSchemeReadiness,
  downloadCombinedChecklistPdf,
  formatProfilePill,
} from "@/lib/documents";
import { getLanguageMeta } from "@/lib/languages";
import { DeadlineStatusBadge } from "@/components/DeadlineStatusBadge";
import { FileDown, Printer, X } from "lucide-react";

interface PrintSummaryModalProps {
  open: boolean;
  lang: string;
  stateScope: string;
  profile: Record<string, unknown>;
  eligibility: EligibilityItem[];
  benefitStack?: BenefitStackSummary | null;
  sources: ChatSource[];
  checkedDocs: string[];
  onClose: () => void;
}

export function PrintSummaryModal({
  open,
  lang,
  stateScope,
  profile,
  eligibility,
  benefitStack,
  sources,
  checkedDocs,
  onClose,
}: PrintSummaryModalProps) {
  useEffect(() => {
    if (!open) return;
    document.body.classList.add("printing-summary");
    return () => {
      document.body.classList.remove("printing-summary");
    };
  }, [open]);

  if (!open) return null;

  const langMeta = getLanguageMeta(lang);
  const eligible = eligibility.filter((e) => e.status === "ELIGIBLE");
  const needInfo = eligibility.filter((e) => e.status === "NEED_INFO");
  const breakdownBySlug: Record<string, SchemeBenefitBreakdown> = {};
  for (const b of benefitStack?.schemeBreakdowns || []) {
    breakdownBySlug[b.slug] = b;
  }
  const profileEntries = Object.entries(profile || {}).filter(
    ([, v]) => v !== null && v !== undefined && String(v).trim() !== ""
  );

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCombinedChecklist = async () => {
    const ids = eligible.map((e) => e.schemeId);
    if (ids.length === 0) return;
    await downloadCombinedChecklistPdf(ids, checkedDocs);
  };

  return (
    <div
      data-print-root="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Printable Citizen Eligibility Summary"
    >
      <div
        id="printable-eligibility-summary"
        data-print-card="true"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Screen-only toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wide text-emerald-800">
              Printable Eligibility & Document Readiness Summary
            </span>
            <p className="text-[11px] text-slate-500">
              Print-ready layout hides navigation chrome automatically when printing or saving as PDF.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {eligible.length > 0 && (
              <button
                type="button"
                onClick={() => void handleDownloadCombinedChecklist()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                <FileDown className="h-3.5 w-3.5" />
                Eligible Checklist PDF ({eligible.length})
              </button>
            )}
            <button
              type="button"
              data-testid="trigger-window-print-btn"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#047857]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save as PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close summary modal"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs text-slate-900">
          <div className="border-b border-slate-300 pb-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-xl font-bold text-slate-950">
                SahayAI — Citizen Eligibility & Checklist Summary
              </h1>
              <span className="text-[11px] text-slate-500">
                Language: {langMeta.englishName} ({langMeta.nativeName}) · Scope:{" "}
                {stateScope || String(profile.state || "All India")}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-600">
              Deterministic Rule-Engine Evaluation Summary · Not an official sanction letter; verify final submission details on linked government portals.
            </p>
          </div>

          {/* 1. Citizen Profile */}
          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              1. Confirmed Citizen Profile
            </h2>
            {profileEntries.length === 0 ? (
              <p className="text-slate-600">No profile attributes captured yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {profileEntries.map(([k, v]) => {
                  const pill = formatProfilePill(k, v);
                  return (
                    <div key={k} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
                      <div className="text-[10px] font-semibold uppercase text-slate-500">
                        {pill.label}
                      </div>
                      <div className="font-bold text-slate-900">{pill.value}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 2. Combined Benefit Stack */}
          {benefitStack && benefitStack.eligibleCount > 0 && (
            <section className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                2. Combined Benefit Stack Summary ({benefitStack.eligibleCount} Eligible)
              </h2>
              <div className="flex flex-wrap gap-4 text-xs">
                <div>
                  <span className="text-slate-600">Net Annual Cash & Pensions: </span>
                  <strong className="text-sm text-slate-950">
                    ₹{benefitStack.estimatedAnnualDirectCashInr.toLocaleString("en-IN")} / yr
                  </strong>
                </div>
                {benefitStack.estimatedOneTimeGrantsInr > 0 && (
                  <div>
                    <span className="text-slate-600">One-Time Grants: </span>
                    <strong className="text-slate-950">
                      ₹{benefitStack.estimatedOneTimeGrantsInr.toLocaleString("en-IN")}
                    </strong>
                  </div>
                )}
                {benefitStack.estimatedHealthCoverInr > 0 && (
                  <div>
                    <span className="text-slate-600">Health Cover Cap: </span>
                    <strong className="text-slate-950">
                      ₹{benefitStack.estimatedHealthCoverInr.toLocaleString("en-IN")}/yr
                    </strong>
                  </div>
                )}
              </div>
              {benefitStack.conflicts.length > 0 && (
                <div className="space-y-1 border-t border-emerald-200/70 pt-2 text-[11px] text-amber-950">
                  <div className="font-semibold">Mutually Exclusive / Overlapping Deductions:</div>
                  {benefitStack.conflicts.map((c) => (
                    <div key={c.groupId}>
                      • <strong>{c.title}</strong> (Kept: {c.keptSlug}): {c.explanation}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 3. Eligible Schemes */}
          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              3. Eligible Schemes ({eligible.length})
            </h2>
            {eligible.length === 0 ? (
              <p className="text-slate-600">No schemes marked Eligible with current profile details.</p>
            ) : (
              <div className="space-y-2">
                {eligible.map((item) => {
                  const title = item.name?.[lang] || item.name?.en || item.slug;
                  const br = breakdownBySlug[item.slug];
                  const readiness = computeSchemeReadiness(item.documentsRequired, checkedDocs);
                  return (
                    <div key={item.schemeId} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="font-bold text-slate-950">
                          {title}{" "}
                          <span className="font-normal text-slate-500">
                            ({item.level}
                            {item.state ? ` · ${item.state}` : " · All India"})
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-semibold">
                          {br && <span className="text-emerald-800">{br.displayValue}</span>}
                          <span className={readiness.isReadyToApply ? "text-emerald-800" : "text-amber-800"}>
                            {readiness.total === 0
                              ? "No docs listed"
                              : `Docs: ${readiness.readyCount}/${readiness.total} Ready (${readiness.percentage}%)`}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-700">
                        {item.benefits?.[lang] || item.benefits?.en}
                      </p>
                      {readiness.total > 0 && (
                        <div className="mt-1.5 text-[11px] text-slate-700">
                          {readiness.readyDocs.length > 0 && (
                            <span className="mr-3 text-emerald-800">
                              <strong>Ready:</strong> {readiness.readyDocs.join(", ")}
                            </span>
                          )}
                          {readiness.missingDocs.length > 0 && (
                            <span className="text-amber-900">
                              <strong>Missing:</strong> {readiness.missingDocs.join(", ")}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                        <DeadlineStatusBadge deadline={item.deadline} detailed />
                        {item.applyUrl ? <span>Portal: {item.applyUrl}</span> : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 4. Need Info Schemes */}
          {needInfo.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                4. Potential Matches Needing More Info ({needInfo.slice(0, 10).length} of {needInfo.length})
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {needInfo.slice(0, 10).map((item) => {
                  const title = item.name?.[lang] || item.name?.en || item.slug;
                  return (
                    <div key={item.schemeId} className="rounded-lg border border-slate-200 p-2.5 text-[11px]">
                      <div className="font-semibold text-slate-900">{title}</div>
                      <div className="text-slate-600">
                        Missing profile details: {(item.missingFields || []).join(", ")}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 5. Official Source Citations */}
          {sources.length > 0 && (
            <section className="space-y-1.5 border-t border-slate-200 pt-3">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                5. Grounded Official PDF Citations
              </h2>
              <ul className="space-y-1 text-[11px] text-slate-700">
                {sources.map((s, idx) => (
                  <li key={`${s.source_file}-${idx}`}>
                    • <strong>{s.source_file}</strong> (Page {s.page ?? "?"}
                    {s.section ? ` · ${s.section}` : ""})
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
