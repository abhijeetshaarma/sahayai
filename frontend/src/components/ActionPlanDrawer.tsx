"use client";

import React, { useState } from "react";
import Link from "next/link";
import { EligibilityItem, SchemeBenefitBreakdown, checklistPdfUrl, deadlineIcsUrl } from "@/lib/api";
import {
  computeSchemeReadiness,
  getDocumentGuidance,
  isOfficialGovDomain,
} from "@/lib/documents";
import { DeadlineStatusBadge } from "@/components/DeadlineStatusBadge";
import {
  AlertTriangle,
  Bell,
  Building2,
  CalendarPlus,
  CheckSquare,
  ClipboardList,
  ExternalLink,
  FileCheck2,
  FileDown,
  MapPin,
  MessageSquare,
  ShieldCheck,
  SlidersHorizontal,
  Square,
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

function getCategoryApplicationSteps(scheme: EligibilityItem): {
  channel: string;
  steps: Array<{ title: string; detail: string }>;
} {
  const cat = (scheme.category || "").toLowerCase();
  const portalHost = (() => {
    const rawUrl = scheme.applyUrl || scheme.sourceUrl;
    if (!rawUrl) return "Official State / Central Portal or nearest CSC";
    try {
      return new URL(rawUrl).hostname;
    } catch {
      return rawUrl;
    }
  })();

  if (cat === "student") {
    return {
      channel: `Online via ${portalHost} (with Institution Nodal Officer verification)`,
      steps: [
        {
          title: "1. Register & Submit Application Online",
          detail: `Open ${portalHost}, complete One-Time Registration (OTR) / Aadhaar e-KYC, select this scheme, and upload scanned certificates and current-year fee receipt.`,
        },
        {
          title: "2. College / School Nodal Verification",
          detail: "Submit the downloaded application printout + bonafide certificate to your School/College Nodal Officer (INO) so they verify active enrollment online before cut-off.",
        },
        {
          title: "3. Track Approval & DBT Credit",
          detail: "Ensure your bank account is seeded on the NPCI Aadhaar Mapper; scholarships and fee reimbursements credit directly via DBT/PFMS.",
        },
      ],
    };
  }

  if (cat === "farmer") {
    return {
      channel: `Online via ${portalHost} or Agriculture / CSC Desk`,
      steps: [
        {
          title: "1. Farmer Registration & Land RoR Linking",
          detail: `Apply on ${portalHost} or at your nearest CSC/Patwari office with your Aadhaar and updated Khata/Patta land record details.`,
        },
        {
          title: "2. Aadhaar e-KYC & State Revenue Check",
          detail: "Complete biometric/OTP e-KYC and let the state revenue/agriculture nodal officer verify land holding and non-exclusion rules.",
        },
        {
          title: "3. Receive DBT Installments",
          detail: "Track installment/subsidy status online via beneficiary status using Aadhaar or registration number.",
        },
      ],
    };
  }

  if (cat === "business" || cat === "skilling" || cat === "worker") {
    return {
      channel: `Online via ${portalHost}, JanSamarth / Udyam / Bank or CSC`,
      steps: [
        {
          title: "1. Digital Registration & Trade/Project Entry",
          detail: `Register using Aadhaar e-KYC on ${portalHost} (or visit a CSC/DIC helpdesk) and enter your trade, training centre, or enterprise loan details.`,
        },
        {
          title: "2. Verification by Field Officer / Lending Bank",
          detail: "District/Municipal/Bank Nodal Officer reviews skill/artisan/vendor eligibility and triggers sanction or training batch allotment.",
        },
        {
          title: "3. Voucher, Subsidy or DBT Credit",
          detail: "Toolkit e-vouchers, margin subsidies, or interest subvention adjust directly with the empanelled vendor or Aadhaar-seeded bank account.",
        },
      ],
    };
  }

  return {
    channel: `Online via ${portalHost} or Local CSC / Block / Municipal Office`,
    steps: [
      {
        title: "1. Check Rules & Submit Form (Online or Assisted CSC)",
        detail: `Submit your application on ${portalHost} with Aadhaar e-KYC, or apply in person at your Gram Panchayat / ULB Ward / Nearest CSC desk.`,
      },
      {
        title: "2. Field / Household Verification",
        detail: "Social welfare / revenue / health desk verifies income, ration card, age, or family unit criteria against state records.",
      },
      {
        title: "3. Activation & Direct Benefit Transfer (DBT)",
        detail: "Once approved, download your acknowledgment/e-card and ensure your bank account has Aadhaar NPCI DBT seeding enabled.",
      },
    ],
  };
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
  const { channel, steps } = getCategoryApplicationSteps(scheme);
  const officialGov = isOfficialGovDomain(scheme.applyUrl || scheme.sourceUrl);
  const docsToShow =
    scheme.documentsRequired && scheme.documentsRequired.length > 0
      ? scheme.documentsRequired
      : ["Aadhaar Card", "Bank Passbook (Aadhaar-NPCI seeded)"];

  const handleRemind = async () => {
    setReminding(true);
    setRemindedMsg(null);
    try {
      await onScheduleReminder(scheme.schemeId, title);
      setRemindedMsg("Reminder action processed (or export .ics calendar file directly below).");
    } finally {
      setReminding(false);
    }
  };

  const statusPill = (() => {
    if (scheme.status === "ELIGIBLE") {
      return { text: "Confirmed Eligible", cls: "border-emerald-200 bg-emerald-100 text-emerald-900" };
    }
    if (scheme.status === "NOT_ELIGIBLE") {
      return { text: "Not Eligible", cls: "border-slate-300 bg-slate-200 text-slate-800" };
    }
    if (scheme.confidenceState === "LIKELY") {
      return { text: "Almost Eligible · Verify 1 field", cls: "border-teal-200 bg-teal-100 text-teal-900" };
    }
    return { text: "Needs More Info", cls: "border-amber-200 bg-amber-100 text-amber-900" };
  })();

  return (
    <div
      data-testid="scheme-guide-drawer"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Scheme Guide for ${title}`}
    >
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div className="min-w-0 pr-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
                <ClipboardList className="h-3 w-3" />
                How, Where &amp; Documents Guide
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusPill.cls}`}>
                {statusPill.text}
              </span>
              <DeadlineStatusBadge deadline={scheme.deadline} detailed />
            </div>
            <h2 className="mt-1.5 text-base font-bold text-slate-900">{title}</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {scheme.level}
              {scheme.state ? ` · ${scheme.state}` : " · All India"}
              {benefitBreakdown ? ` · ${benefitBreakdown.displayValue}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Scheme Guide Drawer"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {/* Missing Info Quick Confirmation Strip (if pending fields remain) */}
          {missingFields.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-950">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                  {missingFields.length} missing field{missingFields.length === 1 ? "" : "s"} to confirm full eligibility
                  ({verifiedChecks.length} already verified)
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {missingFields.map((field) => (
                  <button
                    key={field}
                    type="button"
                    data-testid={`action-plan-answer-${field}`}
                    onClick={() => {
                      onAnswerMissingField(field);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    <MessageSquare className="h-3 w-3 text-amber-700" />
                    Answer {field.replaceAll("_", " ")}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWhatIf();
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  Test in What-If Simulator
                </button>
              </div>
            </div>
          )}

          {/* SECTION 1: How & Where to Apply */}
          <section
            data-testid="action-plan-how-where"
            className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#059669] text-xs font-bold text-white">
                  1
                </span>
                How &amp; Where to Apply
              </h3>
              {officialGov && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Official .gov.in Channel
                </span>
              )}
            </div>

            <div className="rounded-xl border border-emerald-200 bg-white p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                <Building2 className="h-3.5 w-3.5" />
                Where to Apply
              </div>
              <p className="font-semibold text-slate-900">{channel}</p>
              <p className="text-slate-600">
                {scheme.benefits?.[lang] || scheme.benefits?.en || "Check benefit schedule and guidelines on the official portal."}
              </p>
            </div>

            <ol className="space-y-2">
              {steps.map((st) => (
                <li key={st.title} className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="font-bold text-slate-900">{st.title}</div>
                  <p className="mt-1 leading-relaxed text-slate-600">{st.detail}</p>
                </li>
              ))}
            </ol>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {scheme.applyUrl && (
                <a
                  href={scheme.applyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-2 font-semibold text-white hover:bg-[#047857]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Official Application Portal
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
                onClick={() => {
                  onClose();
                  onOpenNearestOffice(scheme.category, title);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
              >
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                Find Nearest CSC / Office
              </button>
              <a
                href={deadlineIcsUrl(scheme.schemeId)}
                download
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Add .ics
              </a>
              <button
                type="button"
                disabled={reminding}
                onClick={() => void handleRemind()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
              >
                <Bell className="h-3.5 w-3.5" />
                {reminding ? "Scheduling..." : "Email Reminder"}
              </button>
            </div>

            {remindedMsg && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800">
                {remindedMsg}
              </div>
            )}
          </section>

          {/* SECTION 2: Documents Needed & How to Get Them */}
          <section
            data-testid="action-plan-documents-guide"
            className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#059669] text-xs font-bold text-white">
                  2
                </span>
                Documents Needed &amp; How to Get Them
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  readiness.isReadyToApply
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {readiness.total === 0
                  ? "Standard KYC docs"
                  : readiness.isReadyToApply
                  ? `${readiness.readyCount}/${readiness.total} Ready ✓`
                  : `${readiness.readyCount}/${readiness.total} Ready · ${readiness.missingDocs.length} missing`}
              </span>
            </div>

            <div className="space-y-2.5">
              {docsToShow.map((doc) => {
                const guide = getDocumentGuidance(doc, checkedDocs);
                return (
                  <div
                    key={doc}
                    className={`rounded-xl border p-3 space-y-2 transition ${
                      guide.isReady
                        ? "border-emerald-200 bg-emerald-50/40"
                        : "border-slate-200 bg-slate-50/50"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleDoc(guide.rawLabel, guide.isReady)}
                        className="flex items-center gap-2 text-left font-bold text-slate-900 hover:text-emerald-800 focus-visible:ring-2 focus-visible:ring-emerald-400"
                      >
                        {guide.isReady ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span className={guide.isReady ? "line-through text-emerald-900" : ""}>
                          {guide.rawLabel}
                        </span>
                      </button>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {guide.isDigiLockerSupported && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-900">
                            <FileCheck2 className="h-3 w-3" />
                            DigiLocker Ready
                          </span>
                        )}
                        <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {guide.estimatedCostTime}
                        </span>
                      </div>
                    </div>

                    <dl className="grid gap-1.5 text-[11px] text-slate-700 sm:grid-cols-3">
                      <div className="rounded-lg bg-white p-2 border border-slate-100">
                        <dt className="font-bold text-slate-900">Where to get it</dt>
                        <dd className="mt-0.5 leading-snug text-slate-600">{guide.whereToGet}</dd>
                      </div>
                      <div className="rounded-lg bg-white p-2 border border-slate-100">
                        <dt className="font-bold text-slate-900">What is required</dt>
                        <dd className="mt-0.5 leading-snug text-slate-600">{guide.whatIsRequired}</dd>
                      </div>
                      <div className="rounded-lg bg-white p-2 border border-slate-100">
                        <dt className="font-bold text-amber-900">Important checks</dt>
                        <dd className="mt-0.5 leading-snug text-slate-600">{guide.rejectionRiskHint}</dd>
                      </div>
                    </dl>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sticky Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={checklistPdfUrl(scheme.schemeId, checkedDocs, lang)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-1.5 font-semibold text-white hover:bg-[#047857]"
            >
              <FileDown className="h-3.5 w-3.5" />
              Download Readiness Checklist PDF
            </a>
            <Link
              href={`/offices?category=${encodeURIComponent(scheme.category)}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-emerald-800 hover:bg-emerald-50"
            >
              CSC &amp; Helpdesk Map →
            </Link>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
