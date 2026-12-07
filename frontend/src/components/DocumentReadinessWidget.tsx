"use client";

import React, { useState } from "react";
import { checklistPdfUrl } from "@/lib/api";
import { computeSchemeReadiness } from "@/lib/documents";
import { CheckCircle2, ChevronDown, ChevronUp, ClipboardCheck, FileDown } from "lucide-react";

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
          : "border-slate-200 bg-white/80"
      } ${compact ? "p-2" : "p-2.5"} text-xs`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1.5 text-left font-semibold text-slate-800 hover:text-emerald-800"
        >
          {readiness.isReadyToApply ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          ) : (
            <ClipboardCheck className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          )}
          <span>
            {readiness.isReadyToApply ? (
              <span className="text-emerald-800">
                Ready to Apply ✅ ({readiness.readyCount}/{readiness.total} Docs)
              </span>
            ) : (
              <span>
                {readiness.readyCount} / {readiness.total} Docs Ready · {readiness.percentage}%
              </span>
            )}
          </span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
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
            className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-100"
            title="Download Document Checklist PDF with checked status"
          >
            <FileDown className="h-3 w-3" />
            Checklist PDF
          </a>
        </div>
      </div>

      {!expanded && readiness.missingDocs.length > 0 && (
        <p className="mt-1 text-[11px] text-amber-900">
          <span className="font-semibold">Still needed:</span> {readiness.missingDocs.join(", ")}
        </p>
      )}

      {expanded && (
        <div className="mt-2 space-y-1.5 border-t border-slate-200/70 pt-2">
          <p className="text-[11px] text-slate-500">
            Check the documents you already have (synced across all schemes):
          </p>
          <div className="grid gap-1 sm:grid-cols-2">
            {docs.map((doc) => {
              const ready = readiness.readyDocs.includes(doc);
              return (
                <label
                  key={doc}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-1 text-[11px] transition ${
                    ready
                      ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={ready}
                    onChange={() => onToggleDoc(doc, ready)}
                    className="h-3.5 w-3.5 rounded accent-emerald-600"
                  />
                  <span className="leading-tight">{doc}</span>
                </label>
              );
            })}
          </div>
          {readiness.missingDocs.length > 0 && (
            <div className="rounded-lg bg-amber-50 px-2 py-1 text-[11px] text-amber-900">
              <span className="font-semibold">Missing ({readiness.missingDocs.length}):</span>{" "}
              {readiness.missingDocs.join(", ")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
