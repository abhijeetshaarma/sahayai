"use client";

import React, { useState } from "react";
import { apiFetch } from "@/lib/api";
import { AlertOctagon, CheckCircle2, X } from "lucide-react";

interface ReportIssueModalProps {
  open: boolean;
  schemeSlug: string;
  schemeTitle: string;
  onClose: () => void;
}

export function ReportIssueModal({
  open,
  schemeSlug,
  schemeTitle,
  onClose,
}: ReportIssueModalProps) {
  const [reasonCode, setReasonCode] = useState("RULE_WRONG");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError("Please describe what looks wrong with this rule, document list, or portal link.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const resp = await apiFetch<{ message: string }>("/api/reports/error", {
        method: "POST",
        body: JSON.stringify({
          schemeSlug,
          reasonCode,
          description: description.trim(),
        }),
      });
      setSubmittedMsg(resp.message || "Error report logged for verification.");
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit report");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-testid="report-issue-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Report an issue with ${schemeTitle}`}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 pb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-800">
              <AlertOctagon className="h-3.5 w-3.5" />
              Report an Error / Flag Rule
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-900">{schemeTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3 text-sm">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Issue Type</span>
            <select
              value={reasonCode}
              onChange={(e) => setReasonCode(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="RULE_WRONG">This rule or eligibility limit is wrong</option>
              <option value="DOC_OUTDATED">Required document list is inaccurate</option>
              <option value="DEADLINE_STALE">Application deadline changed</option>
              <option value="LINK_BROKEN">Official portal link broken</option>
              <option value="TRANSLATION_ERROR">Language / translation issue</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Details &amp; Official Gazette/Circular Reference (if known)</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Income cap updated to Rs 3 lakh in latest circular..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </label>

          {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</div>}
          {submittedMsg && (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{submittedMsg}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
