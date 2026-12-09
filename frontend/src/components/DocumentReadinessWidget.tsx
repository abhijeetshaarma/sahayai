"use client";

import React, { useState } from "react";
import { checklistPdfUrl } from "@/lib/api";
import {
  computeSchemeReadiness,
  getDocumentGuidance,
  importDigiLockerSampleDocs,
} from "@/lib/documents";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FileDown,
  ShieldCheck,
} from "lucide-react";

interface DocumentReadinessWidgetProps {
  schemeId: string;
  requiredDocs: string[] | undefined | null;
  checkedDocs: string[];
  onToggleDoc: (docLabel: string, currentlyChecked: boolean) => void;
  defaultExpanded?: boolean;
  compact?: boolean;
}

export function DocumentReadinessWidget({
  schemeId,
  requiredDocs,
  checkedDocs,
  onToggleDoc,
  defaultExpanded = false,
  compact = false,
}: DocumentReadinessWidgetProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const docs = Array.isArray(requiredDocs) ? requiredDocs.filter((d) => d && d.trim()) : [];
  const readiness = computeSchemeReadiness(docs, checkedDocs);

  if (docs.length === 0) {
    return null;
  }

  return (
    <div
      data-testid={`doc-readiness-${schemeId}`}
      className={`rounded-xl border ${
        readiness.isReadyToApply
          ? "border-emerald-200 bg-emerald-50/55"
          : "border-slate-200 bg-white/90"
      } ${compact ? "p-2.5" : "p-3"} text-xs`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1.5 text-left font-semibold text-slate-900 hover:text-emerald-800"
        >
          {readiness.isReadyToApply ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          ) : (
            <ClipboardCheck className="h-4 w-4 shrink-0 text-amber-700" />
          )}
          <span>
            {readiness.isReadyToApply ? (
              <span className="text-emerald-900">
                Ready to Apply ({readiness.readyCount}/{readiness.total} Docs)
              </span>
            ) : (
              <span>
                {readiness.readyCount} / {readiness.total} Docs Ready · {readiness.percentage}%
              </span>
            )}
          </span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
          )}
        </button>

        <div className="flex items-center gap-2">
          <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-slate-200 sm:block">
            <div
              className={`h-full transition-all ${
                readiness.isReadyToApply ? "bg-emerald-600" : "bg-amber-500"
              }`}
              style={{ width: `${readiness.percentage}%` }}
            />
          </div>
          <a
            href={checklistPdfUrl(schemeId, checkedDocs)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100"
            title="Download Document Checklist PDF with checked status"
          >
            <FileDown className="h-3 w-3" />
            Checklist PDF
          </a>
        </div>
      </div>

      {!expanded && readiness.missingDocs.length > 0 && (
        <p className="mt-1 text-xs text-amber-950">
          <span className="font-semibold">Still needed:</span> {readiness.missingDocs.join(", ")}
        </p>
      )}

      {expanded && (
        <div className="mt-2.5 space-y-2 border-t border-slate-200/80 pt-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>Check documents you have (slash `/` items need only any 1):</span>
            <button
              type="button"
              onClick={() => importDigiLockerSampleDocs(checkedDocs)}
              className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-900 hover:bg-sky-100"
            >
              <ShieldCheck className="h-3 w-3" />
              Import from DigiLocker
            </button>
          </div>

          <div className="space-y-1.5">
            {docs.map((doc) => {
              const g = getDocumentGuidance(doc, checkedDocs);
              const ready = readiness.readyDocs.includes(doc);
              return (
                <div
                  key={doc}
                  className={`rounded-lg border p-2 transition ${
                    ready
                      ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                      : "border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  <label className="flex cursor-pointer items-start gap-2">
                    <input
                      type="checkbox"
                      checked={ready}
                      onChange={() => onToggleDoc(doc, ready)}
                      className="mt-0.5 h-3.5 w-3.5 rounded accent-emerald-700"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                        <span>{doc}</span>
                        {g.isAlternativeGroup && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                            Any 1 of: {g.alternatives.join(" OR ")}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        Where: {g.whereToGet} · {g.estimatedCostTime}
                      </div>
                      <div className="flex items-start gap-1 text-[11px] text-amber-900">
                        <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-amber-700" />
                        <span>Rejection check: {g.rejectionRiskHint}</span>
                      </div>
                    </div>
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
