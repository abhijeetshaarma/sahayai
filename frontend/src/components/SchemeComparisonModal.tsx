"use client";

import React, { useState } from "react";
import { checklistPdfUrl } from "@/lib/api";
import {
  ComparableScheme,
  computeSchemeReadiness,
  downloadCombinedChecklistPdf,
} from "@/lib/documents";
import { DeadlineStatusBadge } from "@/components/DeadlineStatusBadge";
import {
  CheckCircle2,
  Columns3,
  ExternalLink,
  FileDown,
  HelpCircle,
  Scale,
  Trash2,
  X,
  XCircle,
} from "lucide-react";

interface SchemeComparisonModalProps {
  selectedSchemes: ComparableScheme[];
  checkedDocs: string[];
  lang: string;
  onRemoveScheme: (schemeId: string) => void;
  onClearAll: () => void;
}

export function SchemeComparisonBarAndModal({
  selectedSchemes,
  checkedDocs,
  lang,
  onRemoveScheme,
  onClearAll,
}: SchemeComparisonModalProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadErr, setDownloadErr] = useState<string | null>(null);

  if (selectedSchemes.length === 0) {
    return null;
  }

  const handleExportCombined = async () => {
    setDownloadingPdf(true);
    setDownloadErr(null);
    try {
      await downloadCombinedChecklistPdf(
        selectedSchemes.map((s) => s.schemeId),
        checkedDocs
      );
    } catch (err) {
      setDownloadErr(err instanceof Error ? err.message : "Failed to download combined PDF");
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <>
      <div
        data-testid="scheme-comparison-tray"
        className="sticky bottom-3 z-30 mx-auto max-w-5xl rounded-2xl border border-emerald-300 bg-white/95 p-3 shadow-xl backdrop-blur"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900">
              <Columns3 className="h-3.5 w-3.5 text-emerald-700" />
              Compare ({selectedSchemes.length}/3)
            </span>
            {selectedSchemes.map((s) => (
              <span
                key={s.schemeId}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-800"
              >
                <span className="max-w-[160px] truncate">
                  {s.name?.[lang] || s.name?.en || s.slug}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveScheme(s.schemeId)}
                  aria-label={`Remove ${s.slug} from comparison`}
                  className="rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Selection
            </button>
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={() => void handleExportCombined()}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
            >
              <FileDown className="h-3.5 w-3.5" />
              {downloadingPdf ? "Generating..." : "Combined PDF"}
            </button>
            <button
              type="button"
              data-testid="open-comparison-modal-btn"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#047857]"
            >
              <Columns3 className="h-3.5 w-3.5" />
              {selectedSchemes.length >= 2
                ? `Compare Side-by-Side (${selectedSchemes.length})`
                : "Select 1–2 More or Preview"}
            </button>
          </div>
        </div>
        {downloadErr && <p className="mt-1.5 text-xs text-rose-600">{downloadErr}</p>}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Side-by-Side Scheme Comparison Matrix"
        >
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <Columns3 className="h-3.5 w-3.5" />
                  Side-by-Side Scheme Comparison Matrix
                </div>
                <h2 className="mt-1 text-base font-bold text-slate-900">
                  Comparing {selectedSchemes.length} Selected Scheme{selectedSchemes.length === 1 ? "" : "s"}
                </h2>
                {selectedSchemes.length < 2 && (
                  <p className="text-xs text-amber-700">
                    Tip: Select 2 to 3 schemes using &ldquo;Compare&rdquo; on cards to compare entitlements side-by-side.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close comparison modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5">
              <div className="min-w-[640px]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="w-44 p-3 font-bold uppercase tracking-wide text-slate-600">
                        Attribute
                      </th>
                      {selectedSchemes.map((s) => (
                        <th key={s.schemeId} className="p-3 align-top">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-bold text-slate-900">
                                {s.name?.[lang] || s.name?.en || s.slug}
                              </div>
                              <div className="text-[11px] font-normal capitalize text-slate-500">
                                {s.category.replaceAll("_", " ")}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveScheme(s.schemeId)}
                              className="rounded px-1.5 py-0.5 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                            >
                              Remove
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-200">
                    {/* Eligibility Status & Rule Checks */}
                    <tr>
                      <td className="bg-slate-50/50 p-3 font-semibold text-slate-700">
                        Eligibility & Key Rule Checks
                      </td>
                      {selectedSchemes.map((s) => {
                        const trace = s.ruleTrace || [];
                        const passed = trace.filter((t) => t.status === "TRUE").length;
                        const missing = trace.filter((t) => t.status === "UNKNOWN").length;
                        const failed = trace.filter((t) => t.status === "FALSE").length;
                        return (
                          <td key={s.schemeId} className="p-3 align-top">
                            {s.status === "ELIGIBLE" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Eligible
                              </span>
                            ) : s.status === "NEED_INFO" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800">
                                <HelpCircle className="h-3.5 w-3.5" />
                                Need Info
                              </span>
                            ) : s.status === "NOT_ELIGIBLE" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 font-semibold text-rose-800">
                                <XCircle className="h-3.5 w-3.5" />
                                Not Eligible
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                                <Scale className="h-3.5 w-3.5" />
                                Catalog Entry
                              </span>
                            )}
                            {trace.length > 0 && (
                              <div className="mt-1.5 space-y-1 text-[11px] text-slate-600">
                                <div className="font-medium">
                                  {passed} passed · {missing} unverified · {failed} failed
                                </div>
                                {trace.slice(0, 3).map((chk, idx) => (
                                  <div key={idx} className="truncate text-slate-700">
                                    {chk.status === "TRUE" ? "✅" : chk.status === "FALSE" ? "❌" : "⚠️"}{" "}
                                    {chk.summary}
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Level & State Scope */}
                    <tr>
                      <td className="bg-slate-50/50 p-3 font-semibold text-slate-700">
                        Level & State Scope
                      </td>
                      {selectedSchemes.map((s) => (
                        <td key={s.schemeId} className="p-3 align-top">
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">
                            {s.level}
                          </span>
                          <div className="mt-1 text-slate-700">
                            {s.state ? s.state : "All India (Central)"}
                          </div>
                        </td>
                      ))}
                    </tr>

                    {/* Estimated Benefit */}
                    <tr>
                      <td className="bg-slate-50/50 p-3 font-semibold text-slate-700">
                        Estimated Benefit & Support
                      </td>
                      {selectedSchemes.map((s) => (
                        <td key={s.schemeId} className="p-3 align-top">
                          {s.benefitDisplayValue && (
                            <span className="mb-1.5 inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-800 ring-1 ring-emerald-200">
                              {s.benefitDisplayValue}
                            </span>
                          )}
                          <p className="leading-relaxed text-slate-700">
                            {s.benefits?.[lang] || s.benefits?.en || "Official entitlement details on portal"}
                          </p>
                        </td>
                      ))}
                    </tr>

                    {/* Required Documents & Readiness */}
                    <tr>
                      <td className="bg-slate-50/50 p-3 font-semibold text-slate-700">
                        Documents & Readiness
                      </td>
                      {selectedSchemes.map((s) => {
                        const r = computeSchemeReadiness(s.documentsRequired, checkedDocs);
                        return (
                          <td key={s.schemeId} className="p-3 align-top">
                            <div
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                                r.isReadyToApply
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-900"
                              }`}
                            >
                              {r.total === 0
                                ? "No special documents"
                                : r.isReadyToApply
                                ? `Ready to Apply ✅ (${r.readyCount}/${r.total})`
                                : `${r.readyCount} / ${r.total} Ready (${r.percentage}%)`}
                            </div>
                            {r.total > 0 && (
                              <ul className="mt-2 space-y-1 text-[11px]">
                                {s.documentsRequired.map((doc) => {
                                  const ok = r.readyDocs.includes(doc);
                                  return (
                                    <li key={doc} className={ok ? "text-emerald-800" : "text-slate-700"}>
                                      {ok ? "✅" : "○"} {doc}
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Deadline & Links */}
                    <tr>
                      <td className="bg-slate-50/50 p-3 font-semibold text-slate-700">
                        Deadline & Portal / PDF
                      </td>
                      {selectedSchemes.map((s) => (
                        <td key={s.schemeId} className="p-3 align-top space-y-2">
                          <div className="font-medium text-slate-800">
                            <DeadlineStatusBadge deadline={s.deadline} detailed />
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <a
                              href={checklistPdfUrl(s.schemeId, checkedDocs)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
                            >
                              <FileDown className="h-3.5 w-3.5" />
                              Checklist PDF
                            </a>
                            {(s.applyUrl || s.sourceUrl) && (
                              <a
                                href={s.applyUrl || s.sourceUrl || "#"}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Official Portal
                              </a>
                            )}
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setModalOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Selection
              </button>
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={() => void handleExportCombined()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-4 py-1.5 font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
              >
                <FileDown className="h-3.5 w-3.5" />
                {downloadingPdf ? "Generating PDF..." : "Download Combined Checklist PDF"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
