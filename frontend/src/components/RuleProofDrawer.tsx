"use client";

import React, { useEffect, useState } from "react";
import {
  ChatSource,
  EligibilityItem,
  SchemeBenefitBreakdown,
  SchemeCitationItem,
  apiFetch,
  checklistPdfUrl,
} from "@/lib/api";
import { DocumentReadinessWidget } from "@/components/DocumentReadinessWidget";
import {
  AlertOctagon,
  AlertTriangle,
  BookOpenCheck,
  CalendarCheck2,
  CheckCircle2,
  ExternalLink,
  FileDown,
  FileText,
  Scale,
  X,
  XCircle,
} from "lucide-react";

interface RuleProofDrawerProps {
  scheme: EligibilityItem | null;
  lang: string;
  chatSources?: ChatSource[];
  benefitBreakdown?: SchemeBenefitBreakdown | null;
  checkedDocs?: string[];
  onToggleDoc?: (docLabel: string, currentlyChecked: boolean) => void;
  onReportError?: (scheme: EligibilityItem) => void;
  onClose: () => void;
}

export function RuleProofDrawer({
  scheme,
  lang,
  chatSources = [],
  benefitBreakdown,
  checkedDocs = [],
  onToggleDoc,
  onReportError,
  onClose,
}: RuleProofDrawerProps) {
  const [citations, setCitations] = useState<SchemeCitationItem[]>([]);
  const [loadingCitations, setLoadingCitations] = useState(false);

  useEffect(() => {
    if (!scheme) return;
    setLoadingCitations(true);
    apiFetch<SchemeCitationItem[]>(`/api/schemes/${scheme.schemeId}/citations?limit=5`)
      .then((rows) => setCitations(Array.isArray(rows) ? rows : []))
      .catch(() => setCitations([]))
      .finally(() => setLoadingCitations(false));
  }, [scheme]);

  if (!scheme) return null;

  const title = scheme.name?.[lang] || scheme.name?.en || scheme.slug;
  const benefitText = scheme.benefits?.[lang] || scheme.benefits?.en || "";
  const trace = scheme.ruleTrace || [];

  const passedCount = trace.filter((c) => c.status === "TRUE").length;
  const unknownCount = trace.filter((c) => c.status === "UNKNOWN").length;
  const failedCount = trace.filter((c) => c.status === "FALSE").length;

  const matchingChatSources = chatSources.filter((s) => s.slug === scheme.slug);

  const statusBadge =
    scheme.status === "ELIGIBLE"
      ? { label: "Confirmed Eligible", cls: "bg-emerald-100 text-emerald-800 border-emerald-200" }
      : scheme.status === "NEED_INFO"
      ? { label: "Needs Info", cls: "bg-amber-100 text-amber-800 border-amber-200" }
      : { label: "Not Eligible", cls: "bg-rose-100 text-rose-800 border-rose-200" };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`How We Decided for ${title}`}
    >
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div className="min-w-0 pr-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                <Scale className="h-3 w-3 text-emerald-600" />
                How We Decided &amp; Sources
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge.cls}`}>
                {statusBadge.label}
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-bold text-slate-900">{title}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {scheme.level}
              {scheme.state ? ` · ${scheme.state}` : " · All India"} · Category:{" "}
              <span className="font-medium capitalize">{scheme.category.replaceAll("_", " ")}</span>
              {scheme.deadline ? ` · Due ${scheme.deadline}` : ""}
            </p>
            {(scheme.lastVerified || scheme.sourceCircular) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                {scheme.lastVerified && (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800">
                    <CalendarCheck2 className="h-3 w-3" />
                    Last verified: {scheme.lastVerified}
                  </span>
                )}
                {scheme.sourceCircular && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                    Circular: {scheme.sourceCircular}
                  </span>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close How We Decided drawer"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {benefitText && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs text-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-emerald-900">Scheme Entitlement</span>
                {benefitBreakdown && (
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
                    {benefitBreakdown.displayValue}
                  </span>
                )}
              </div>
              <p className="mt-1 leading-relaxed">{benefitText}</p>
            </div>
          )}

          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                <BookOpenCheck className="h-4 w-4 text-emerald-600" />
                Deterministic Rule Condition Breakdown
              </h3>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-800">
                  {passedCount} passed
                </span>
                <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-800">
                  {unknownCount} unverified
                </span>
                <span className="rounded bg-rose-50 px-2 py-0.5 text-rose-800">
                  {failedCount} failed
                </span>
              </div>
            </div>

            {trace.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                No restrictive condition clauses attached to this scheme rule.
              </div>
            ) : (
              <div className="space-y-2">
                {trace.map((check, idx) => {
                  const isPass = check.status === "TRUE";
                  const isFail = check.status === "FALSE";
                  const cardCls = isPass
                    ? "border-emerald-200 bg-emerald-50/50"
                    : isFail
                    ? "border-rose-200 bg-rose-50/60"
                    : "border-amber-200 bg-amber-50/60";
                  return (
                    <div key={`${check.field}-${idx}`} className={`rounded-xl border p-3 text-xs ${cardCls}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {isPass ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          ) : isFail ? (
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                          ) : (
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                          )}
                          <div>
                            <div className="font-semibold text-slate-900">{check.summary}</div>
                            <p className="mt-0.5 text-[11px] text-slate-700">{check.explanation}</p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600 ring-1 ring-slate-200">
                          {check.groupLogic}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {scheme.documentsRequired && scheme.documentsRequired.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Interactive Document Readiness Checklist
              </div>
              {onToggleDoc ? (
                <DocumentReadinessWidget
                  schemeId={scheme.schemeId}
                  requiredDocs={scheme.documentsRequired}
                  checkedDocs={checkedDocs}
                  onToggleDoc={onToggleDoc}
                  defaultExpanded
                />
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                  <div className="flex flex-wrap gap-1.5">
                    {scheme.documentsRequired.map((doc) => (
                      <span key={doc} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-700">
                        {doc}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
              <FileText className="h-4 w-4 text-emerald-600" />
              Official PDF Citations &amp; Document Chunks
            </h3>

            {loadingCitations ? (
              <div className="rounded-xl border border-slate-200 p-3 text-xs text-slate-500">
                Loading indexed official document chunks...
              </div>
            ) : citations.length === 0 && matchingChatSources.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                No indexed PDF text chunks found for this scheme in the vector store. Refer to the official portal URL below for primary notification text.
              </div>
            ) : (
              <div className="space-y-2.5">
                {citations.map((c) => (
                  <div key={c.chunkId} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800">{c.sourceFile}</span>
                      <span className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200">
                        Page {c.page ?? "?"}
                        {c.section ? ` · ${c.section}` : ""}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-[11px] leading-relaxed text-slate-700">
                      {c.snippet}
                    </p>
                  </div>
                ))}
                {citations.length === 0 &&
                  matchingChatSources.map((s, idx) => (
                    <div key={`${s.source_file}-${idx}`} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800">{s.source_file}</span>
                        <span className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200">
                          Page {s.page ?? "?"}
                          {s.section ? ` · ${s.section}` : ""}
                        </span>
                      </div>
                      {s.snippet && (
                        <p className="mt-1.5 whitespace-pre-line text-[11px] leading-relaxed text-slate-700">
                          {s.snippet}
                        </p>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {scheme.sourceUrl && (
              <a
                href={scheme.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Official Source
              </a>
            )}
            {scheme.applyUrl && (
              <a
                href={scheme.applyUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Apply Portal
              </a>
            )}
            {onReportError && (
              <button
                type="button"
                onClick={() => onReportError(scheme)}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50"
              >
                <AlertOctagon className="h-3.5 w-3.5" />
                Report Error
              </button>
            )}
          </div>
          <a
            href={checklistPdfUrl(scheme.schemeId, checkedDocs)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-3 py-1.5 font-semibold text-white hover:bg-[#047857]"
          >
            <FileDown className="h-3.5 w-3.5" />
            Checklist PDF
          </a>
        </div>
      </div>
    </div>
  );
}
