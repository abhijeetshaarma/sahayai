"use client";

import React, { useState } from "react";
import Link from "next/link";
import { EligibilityItem, SchemeBenefitBreakdown, checklistPdfUrl } from "@/lib/api";
import { computeSchemeReadiness } from "@/lib/documents";
import { DocumentReadinessWidget } from "@/components/DocumentReadinessWidget";
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileDown,
  MapPin,
  MessageSquare,
  SlidersHorizontal,
  X,
} from "lucide-react";

interface ActionPlanDrawerProps {
  scheme: EligibilityItem | null;
  lang: string;
  checkedDocs: string[];
  benefitBreakdown?: SchemeBenefitBreakdown | null;
  onToggleDoc: (docLabel: string, currentlyChecked: boolean) => void;
  onAnswerMissingField: (field: string) => void;
  onOpenWhatIf: () => void;
  onOpenNearestOffice: (category: string, title: string) => void;
  onScheduleReminder: (schemeId: string, title: string) => Promise<void>;
  onClose: () => void;
}

export function ActionPlanDrawer({
  scheme,
  lang,
  checkedDocs,
  benefitBreakdown,
  onToggleDoc,
  onAnswerMissingField,
  onOpenWhatIf,
  onOpenNearestOffice,
  onScheduleReminder,
  onClose,
}: ActionPlanDrawerProps) {
  const [reminding, setReminding] = useState(false);
  const [remindedMsg, setRemindedMsg] = useState<string | null>(null);

  if (!scheme) return null;

  const title = scheme.name?.[lang] || scheme.name?.en || scheme.slug;
  const trace = scheme.ruleTrace || [];
  const verifiedChecks = trace.filter((c) => c.status === "TRUE");
  const unknownChecks = trace.filter((c) => c.status === "UNKNOWN");
  const missingFields =
    scheme.missingFields && scheme.missingFields.length > 0
      ? scheme.missingFields
      : unknownChecks.map((u) => u.field);

  const readiness = computeSchemeReadiness(scheme.documentsRequired, checkedDocs);

  const handleRemind = async () => {
    setReminding(true);
    setRemindedMsg(null);
    try {
      await onScheduleReminder(scheme.schemeId, title);
      setRemindedMsg("Reminder scheduled (manage anytime on your Profile page).");
    } finally {
      setReminding(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Application Action Plan for ${title}`}
    >
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div className="min-w-0 pr-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
                <ClipboardList className="h-3 w-3" />
                How-to-Apply Action Plan
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  scheme.status === "ELIGIBLE"
                    ? "border-emerald-200 bg-emerald-100 text-emerald-800"
                    : "border-amber-200 bg-amber-100 text-amber-800"
                }`}
              >
                {scheme.status === "ELIGIBLE" ? "Eligible" : "Need Info"}
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-bold text-slate-900">{title}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {scheme.level}
              {scheme.state ? ` · ${scheme.state}` : " · All India"}
              {benefitBreakdown ? ` · ${benefitBreakdown.displayValue}` : ""}
              {scheme.deadline ? ` · Due ${scheme.deadline}` : " · Rolling / Open"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application action plan"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* Step 1: Profile & Information Verification */}
          <section
            data-testid="action-plan-step-1"
            className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  1
                </span>
                Profile & Eligibility Verification
              </h3>
              {missingFields.length === 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  All Checks Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {missingFields.length} Field{missingFields.length === 1 ? "" : "s"} Needed
                </span>
              )}
            </div>

            {verifiedChecks.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {verifiedChecks.map((chk, idx) => (
                  <span
                    key={`${chk.field}-${idx}`}
                    className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-emerald-900"
                  >
                    ✅ {chk.summary}
                  </span>
                ))}
              </div>
            )}

            {missingFields.length > 0 ? (
              <div className="mt-3 space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                <p className="font-semibold text-amber-950">
                  Confirm missing details before applying: {missingFields.map((f) => f.replaceAll("_", " ")).join(", ")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onAnswerMissingField(missingFields[0]);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3 py-1.5 font-semibold text-white hover:bg-[#047857]"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Confirm {missingFields[0].replaceAll("_", " ")} in Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenWhatIf();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Test in What-If Simulator
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-slate-600">
                Your confirmed citizen profile satisfies every deterministic rule requirement for this scheme.
              </p>
            )}
          </section>

          {/* Step 2: Document Preparation & CSC Assistance */}
          <section
            data-testid="action-plan-step-2"
            className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  2
                </span>
                Document Preparation & CSC Help
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  readiness.isReadyToApply
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {readiness.total === 0
                  ? "No special docs"
                  : readiness.isReadyToApply
                  ? "Ready to Apply ✅"
                  : `${readiness.readyCount} / ${readiness.total} Docs Ready (${readiness.percentage}%)`}
              </span>
            </div>

            {readiness.total > 0 ? (
              <DocumentReadinessWidget
                schemeId={scheme.schemeId}
                requiredDocs={scheme.documentsRequired}
                checkedDocs={checkedDocs}
                onToggleDoc={onToggleDoc}
                defaultExpanded
              />
            ) : (
              <p className="text-slate-600">No mandatory pre-application documents listed; verify at your nearest facilitation center.</p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNearestOffice(scheme.category, title);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-100"
              >
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                Find Nearest CSC / Office
              </button>
              <Link
                href={`/offices?category=${encodeURIComponent(scheme.category)}`}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-emerald-700 hover:bg-emerald-50"
              >
                Open Full Office Map →
              </Link>
            </div>
          </section>

          {/* Step 3: Submission, Official Source & Reminder */}
          <section
            data-testid="action-plan-step-3"
            className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  3
                </span>
                Submit Application & Set Reminder
              </h3>
              {scheme.deadline && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
                  <Calendar className="h-3 w-3 text-amber-600" />
                  Due {scheme.deadline}
                </span>
              )}
            </div>

            <p className="leading-relaxed text-slate-600">
              {scheme.benefits?.[lang] || scheme.benefits?.en || "Verify latest submission instructions on the official government portal."}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {scheme.applyUrl && (
                <a
                  href={scheme.applyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-2 font-semibold text-white hover:bg-[#047857]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Apply on Official Portal
                </a>
              )}
              {scheme.sourceUrl && (
                <a
                  href={scheme.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium text-slate-700 hover:bg-slate-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Official Notification
                </a>
              )}
              <button
                type="button"
                disabled={reminding}
                onClick={() => void handleRemind()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
              >
                <Bell className="h-3.5 w-3.5" />
                {reminding ? "Scheduling..." : "Set Deadline Reminder"}
              </button>
            </div>

            {remindedMsg && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800">
                {remindedMsg}
              </div>
            )}
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
          <a
            href={checklistPdfUrl(scheme.schemeId, checkedDocs)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-semibold text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-50"
          >
            <FileDown className="h-3.5 w-3.5" />
            Download Readiness Checklist PDF
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
