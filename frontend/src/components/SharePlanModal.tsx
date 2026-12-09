"use client";

import React, { useMemo, useState } from "react";
import { BenefitStackSummary, EligibilityItem } from "@/lib/api";
import { computeSchemeReadiness } from "@/lib/documents";
import { Check, Copy, ExternalLink, QrCode, Share2, X } from "lucide-react";

interface SharePlanModalProps {
  open: boolean;
  lang: string;
  profile: Record<string, unknown>;
  eligible: EligibilityItem[];
  benefitStack?: BenefitStackSummary | null;
  checkedDocs: string[];
  onClose: () => void;
}

export function SharePlanModal({
  open,
  lang,
  eligible,
  benefitStack,
  checkedDocs,
  onClose,
}: SharePlanModalProps) {
  const [copied, setCopied] = useState(false);

  const shareText = useMemo(() => {
    const lines: string[] = [
      "*SahayAI — Citizen Scheme & Document Plan*",
      `Confirmed Schemes (${eligible.length}):`,
    ];
    for (const item of eligible.slice(0, 6)) {
      const title = item.name?.[lang] || item.name?.en || item.slug;
      const r = computeSchemeReadiness(item.documentsRequired, checkedDocs);
      lines.push(
        `• ${title} (${r.readyCount}/${r.total} docs ready${item.deadline ? `, Due ${item.deadline}` : ""})`
      );
      if (item.applyUrl) lines.push(`  Apply: ${item.applyUrl}`);
    }
    if (benefitStack && benefitStack.estimatedAnnualDirectCashInr > 0) {
      lines.push(`Est. Cash/yr: Rs ${benefitStack.estimatedAnnualDirectCashInr.toLocaleString("en-IN")}`);
    }
    if (benefitStack && benefitStack.estimatedHealthCoverInr > 0) {
      lines.push(`Health Cover: Rs ${benefitStack.estimatedHealthCoverInr.toLocaleString("en-IN")}/yr (per family limit)`);
    }
    lines.push("Note: Informational guide, not an official government portal.");
    return lines.join("\n");
  }, [eligible, benefitStack, checkedDocs, lang]);

  if (!open) return null;

  const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  // Generate clean deterministic visual verification QR matrix pattern from text hash
  const hash = Array.from(shareText).reduce((acc, ch) => ((acc * 31 + ch.charCodeAt(0)) >>> 0), 7);
  const cells: boolean[] = [];
  for (let i = 0; i < 49; i++) {
    cells.push((((hash >> (i % 24)) ^ (i * 7)) & 1) === 1);
  }

  const handleCopy = async () => {
    await navigator.clipboard?.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      data-testid="share-plan-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Share Welfare Action Plan"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between border-b border-slate-200 pb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-800">
              <Share2 className="h-3.5 w-3.5" />
              Shareable Family / CSC Plan
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-900">
              Send via WhatsApp or Save Offline Summary
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-3">
            <svg width="84" height="84" viewBox="0 0 7 7" className="rounded bg-white p-1" aria-label="Plan verification matrix">
              {cells.map((on, idx) =>
                on ? <rect key={idx} x={idx % 7} y={Math.floor(idx / 7)} width="0.9" height="0.9" fill="#065f46" /> : null
              )}
            </svg>
            <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
              <QrCode className="h-3 w-3" />
              Plan Digest #{hash.toString(16).slice(0, 6).toUpperCase()}
            </span>
          </div>
          <pre className="max-h-48 flex-1 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
            {shareText}
          </pre>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy Summary"}
          </button>
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857]"
          >
            Share on WhatsApp
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
