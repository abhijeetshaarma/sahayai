"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChatSource,
  EligibilityItem,
  EvaluateProfileResponse,
  SchemeCitationItem,
  SchemeItem,
  TransparencyReport,
  apiFetch,
} from "@/lib/api";
import { isOfficialGovDomain } from "@/lib/documents";
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FileText,
  Scale,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";

interface RuleLedgerModalProps {
  open: boolean;
  initialSlug?: string | null;
  lang: string;
  profile: Record<string, unknown>;
  chatSources?: ChatSource[];
  onRunEligibilityCheck?: (schemeName: string) => void;
  onClose: () => void;
}

const AUDITED_SLUGS = [
  "pm-vidyalaxmi",
  "pmay-urban",
  "nsp-post-matric-sc",
  "pm-kisan",
];

export function RuleLedgerModal({
  open,
  initialSlug,
  lang,
  profile,
  onRunEligibilityCheck,
  onClose,
}: RuleLedgerModalProps) {
  const [transparency, setTransparency] = useState<TransparencyReport | null>(null);
  const [catalog, setCatalog] = useState<SchemeItem[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug || "pm-vidyalaxmi");
  const [evalItem, setEvalItem] = useState<EligibilityItem | null>(null);
  const [citations, setCitations] = useState<SchemeCitationItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialSlug) {
      setSelectedSlug(initialSlug);
    }
  }, [open, initialSlug]);

  useEffect(() => {
    if (!open) return;
    Promise.allSettled([
      apiFetch<TransparencyReport>("/api/transparency"),
      apiFetch<{ content: SchemeItem[] }>("/api/schemes?size=100"),
      apiFetch<EvaluateProfileResponse>("/api/schemes/evaluate-guest", {
        method: "POST",
        body: JSON.stringify(profile || {}),
      }),
    ]).then(([trRes, catRes, evalRes]) => {
      if (trRes.status === "fulfilled") setTransparency(trRes.value);
      const schemes = catRes.status === "fulfilled" ? catRes.value.content || [] : [];
      if (schemes.length > 0) setCatalog(schemes);
      const slugToUse = initialSlug || selectedSlug || "pm-vidyalaxmi";
      if (evalRes.status === "fulfilled") {
        const match = (evalRes.value.results || []).find((r) => r.slug === slugToUse);
        if (match) setEvalItem(match);
      }
    });
  }, [open, initialSlug, profile, selectedSlug]);

  useEffect(() => {
    if (!open || !selectedSlug) return;
    const matchScheme = catalog.find((s) => s.slug === selectedSlug);
    if (!matchScheme) return;
    setLoading(true);
    Promise.allSettled([
      apiFetch<SchemeCitationItem[]>(`/api/schemes/${matchScheme.id}/citations?limit=4`),
      apiFetch<EvaluateProfileResponse>("/api/schemes/evaluate-guest", {
        method: "POST",
        body: JSON.stringify(profile || {}),
      }),
    ])
      .then(([citRes, evalRes]) => {
        if (citRes.status === "fulfilled") {
          setCitations(Array.isArray(citRes.value) ? citRes.value : []);
        } else {
          setCitations([]);
        }
        if (evalRes.status === "fulfilled") {
          const found = (evalRes.value.results || []).find((r) => r.slug === selectedSlug) || null;
          setEvalItem(found);
        }
      })
      .finally(() => setLoading(false));
  }, [open, selectedSlug, catalog, profile]);

  if (!open) return null;

  const activeScheme = catalog.find((s) => s.slug === selectedSlug);
  const title =
    evalItem?.name?.[lang] ||
    evalItem?.name?.en ||
    activeScheme?.name?.[lang] ||
    activeScheme?.name?.en ||
    selectedSlug;
  const portalUrl = activeScheme?.applyUrl || activeScheme?.sourceUrl || evalItem?.applyUrl || evalItem?.sourceUrl;
  const isGovPortal = isOfficialGovDomain(portalUrl);
  const trace = evalItem?.ruleTrace || [];

  const quickSlugs = Array.from(
    new Set([
      ...AUDITED_SLUGS,
      ...(transparency?.recentRuleProvenance || []).map((r) => r.slug),
    ])
  ).slice(0, 8);

  return (
    <div
      data-testid="rule-ledger-modal"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Inspect Rule Ledger and Official Sources"
    >
      <div className="flex h-full w-full max-w-2xl flex-col overflow-hidden border-l border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                <Scale className="h-3.5 w-3.5" />
                Audited Rule Ledger &amp; Citations
              </span>
              {transparency && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  {transparency.totalSchemes} Active Rules · {transparency.totalChunksIndexed} PDF Chunks
                </span>
              )}
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-900">
              How We Decided: Deterministic Rules &amp; Official Gazette Chunks
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Rule Ledger Modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-200 bg-slate-50 px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-600">Select Audited Scheme:</span>
            {quickSlugs.map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() => setSelectedSlug(slug)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  selectedSlug === slug
                    ? "bg-[#059669] text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50"
                }`}
              >
                {slug}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {isGovPortal && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                    <ShieldCheck className="h-3 w-3" />
                    Verified .gov.in Domain
                  </span>
                )}
                {(activeScheme?.lastVerified || evalItem?.lastVerified) && (
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                    Audited: {activeScheme?.lastVerified || evalItem?.lastVerified}
                  </span>
                )}
              </div>
            </div>
            {(activeScheme?.sourceCircular || evalItem?.sourceCircular) && (
              <p className="mt-1 text-[11px] text-slate-600">
                <FileCheck2 className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
                Source Circular: <strong>{activeScheme?.sourceCircular || evalItem?.sourceCircular}</strong>
              </p>
            )}
          </div>

          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
              <BookOpenCheck className="h-4 w-4 text-emerald-600" />
              Live Three-Valued Rule Evaluation (Current Profile)
            </h4>
            {loading ? (
              <div className="rounded-xl border border-slate-200 p-3 text-slate-500">
                Evaluating scheme rules and loading official PDF chunks...
              </div>
            ) : trace.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-600">
                Open citizenship criteria or no restrictive conditions defined for this rule.
              </div>
            ) : (
              <div className="space-y-2">
                {trace.map((chk, idx) => (
                  <div
                    key={`${chk.field}-${idx}`}
                    className={`rounded-xl border p-3 ${
                      chk.status === "TRUE"
                        ? "border-emerald-200 bg-emerald-50/50"
                        : chk.status === "FALSE"
                        ? "border-rose-200 bg-rose-50/60"
                        : "border-amber-200 bg-amber-50/60"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {chk.status === "TRUE" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : chk.status === "FALSE" ? (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      )}
                      <div>
                        <div className="font-semibold text-slate-900">{chk.summary}</div>
                        <p className="mt-0.5 text-[11px] text-slate-700">{chk.explanation}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
              <FileText className="h-4 w-4 text-emerald-600" />
              Grounded Official PDF Chunks (PostgreSQL pgvector)
            </h4>
            {citations.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-600">
                No indexed PDF excerpts found yet for {selectedSlug}; refer to official portal URL below.
              </div>
            ) : (
              <div className="space-y-2">
                {citations.map((c) => (
                  <div key={c.chunkId} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-slate-800">
                      <span>{c.sourceFile}</span>
                      <span className="rounded bg-white px-2 py-0.5 text-[10px] text-slate-600 ring-1 ring-slate-200">
                        Page {c.page ?? "?"}{c.section ? ` · ${c.section}` : ""}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-[11px] leading-relaxed text-slate-700">
                      {c.snippet}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/how-we-decided"
              onClick={onClose}
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              Open Full Transparency Report →
            </Link>
            {portalUrl && (
              <a
                href={portalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {isGovPortal ? "Verified .gov.in Portal" : "Official Source"}
              </a>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onRunEligibilityCheck && (activeScheme || evalItem) && (
              <button
                type="button"
                data-testid="rule-ledger-check-eligibility-btn"
                onClick={() => {
                  onClose();
                  onRunEligibilityCheck(title);
                }}
                className="rounded-lg bg-[#059669] px-4 py-1.5 font-semibold text-white hover:bg-[#047857] focus-visible:ring-2 focus-visible:ring-emerald-400 dark:bg-[#10B981] dark:text-[#020617]"
              >
                Check My Eligibility →
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
