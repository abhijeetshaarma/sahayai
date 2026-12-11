"use client";

import React, { useEffect, useState } from "react";
import {
  BenefitStackSummary,
  EligibilityItem,
  EvaluateProfileResponse,
  SchemeBenefitBreakdown,
  apiFetch,
} from "@/lib/api";
import { INDIA_STATES_AND_UTS } from "@/lib/states";
import { BenefitStackerBanner } from "@/components/BenefitStackerBanner";
import {
  CheckCircle2,
  FileSearch,
  HelpCircle,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  X,
  XCircle,
} from "lucide-react";

interface WhatIfDrawerProps {
  open: boolean;
  lang: string;
  initialProfile: Record<string, unknown>;
  baselineEligibleCount: number;
  baselineAnnualCashInr: number;
  isAuthenticated: boolean;
  onClose: () => void;
  onViewRuleProof: (scheme: EligibilityItem, breakdown?: SchemeBenefitBreakdown | null) => void;
  onProfileSaved?: (savedProfile: Record<string, unknown>, evalData: EvaluateProfileResponse) => void;
}

const OCCUPATION_OPTIONS = [
  { value: "", label: "Any / Unspecified" },
  { value: "farmer", label: "Farmer" },
  { value: "student", label: "Student" },
  { value: "self_employed", label: "Self-Employed / Business" },
  { value: "salaried", label: "Salaried" },
  { value: "unemployed", label: "Unemployed" },
  { value: "labourer", label: "Labourer" },
  { value: "artisan", label: "Artisan" },
  { value: "homemaker", label: "Homemaker" },
  { value: "retired", label: "Retired" },
];

const SOCIAL_CATEGORIES = ["", "GENERAL", "OBC", "SC", "ST", "EWS"];

function sanitizeSimProfile(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v !== null && v !== undefined && String(v).trim() !== "") {
      out[k] = v;
    }
  }
  return out;
}

export function WhatIfDrawer({
  open,
  lang,
  initialProfile,
  baselineEligibleCount,
  baselineAnnualCashInr,
  isAuthenticated,
  onClose,
  onViewRuleProof,
  onProfileSaved,
}: WhatIfDrawerProps) {
  const [sim, setSim] = useState<Record<string, unknown>>(() => ({ ...initialProfile }));
  const [evalRes, setEvalRes] = useState<EvaluateProfileResponse | null>(null);
  const [tab, setTab] = useState<"ELIGIBLE" | "NEED_INFO" | "NOT_ELIGIBLE" | "ALL">("ELIGIBLE");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSim({ ...initialProfile });
      setSavedMsg(null);
      setError(null);
    }
  }, [open, initialProfile]);

  useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      const payload = sanitizeSimProfile(sim);
      const endpoint = isAuthenticated ? "/api/schemes/evaluate" : "/api/schemes/evaluate-guest";
      apiFetch<EvaluateProfileResponse>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      })
        .then((res) => setEvalRes(res))
        .catch((err) => setError(err instanceof Error ? err.message : "Simulation failed"))
        .finally(() => setLoading(false));
    }, 220);

    return () => window.clearTimeout(handle);
  }, [open, sim, isAuthenticated]);

  if (!open) return null;

  const results = evalRes?.results || [];
  const eligible = results.filter((r) => r.status === "ELIGIBLE");
  const needInfo = results.filter((r) => r.status === "NEED_INFO");
  const notEligible = results.filter((r) => r.status === "NOT_ELIGIBLE");
  const stack: BenefitStackSummary | undefined = evalRes?.benefitStack;
  const nearMisses = evalRes?.nearMisses || [];

  const breakdownMap: Record<string, SchemeBenefitBreakdown> = {};
  for (const b of stack?.schemeBreakdowns || []) {
    breakdownMap[b.slug] = b;
  }

  const visible = tab === "ALL" ? [...eligible, ...needInfo, ...notEligible] : tab === "ELIGIBLE" ? eligible : tab === "NEED_INFO" ? needInfo : notEligible;
  const eligibleDelta = evalRes ? eligible.length - baselineEligibleCount : 0;
  const cashDelta = stack ? stack.estimatedAnnualDirectCashInr - baselineAnnualCashInr : 0;

  const annualIncomeNum = typeof sim.annual_income === "number" ? sim.annual_income : Number(sim.annual_income || 0);
  const ageNum = typeof sim.age === "number" ? sim.age : Number(sim.age || 0);
  const landNum = typeof sim.land_acres === "number" ? sim.land_acres : Number(sim.land_acres || 0);

  const handleApplyToProfile = async () => {
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const payload = sanitizeSimProfile(sim);
      if (isAuthenticated) {
        const saved = await apiFetch<Record<string, unknown>>("/api/profile", {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        if (evalRes && onProfileSaved) {
          onProfileSaved(saved, evalRes);
        }
        setSavedMsg("Simulated attributes saved to your citizen profile.");
      } else {
        if (evalRes && onProfileSaved) {
          onProfileSaved(payload, evalRes);
        }
        setSavedMsg("Simulated attributes applied to this guest session.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="What-If Profile Simulator"
    >
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Interactive &ldquo;What-If&rdquo; Profile Simulator
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-900">
              Test Life &amp; Income Scenarios Deterministically
            </h2>
            <p className="text-xs text-slate-500">
              Adjust any attribute below to see real-time eligibility, near-miss thresholds, and net benefits.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close What-If Simulator"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {!isAuthenticated && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900">
              <strong>Guest Simulator Active:</strong> Changes run live via our stateless rule engine without saving personal data on servers.
            </div>
          )}

          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:grid-cols-2">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">State / UT</span>
              <select
                value={String(sim.state || "")}
                onChange={(e) => setSim((p) => ({ ...p, state: e.target.value || undefined }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-500"
              >
                <option value="">All India / Unspecified</option>
                {INDIA_STATES_AND_UTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Occupation</span>
              <select
                value={String(sim.occupation || "")}
                onChange={(e) => setSim((p) => ({ ...p, occupation: e.target.value || undefined }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-500"
              >
                {OCCUPATION_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1 sm:col-span-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Family Annual Income (₹)</span>
                <span className="font-bold text-emerald-700">
                  {sim.annual_income !== undefined && sim.annual_income !== ""
                    ? `₹${annualIncomeNum.toLocaleString("en-IN")}`
                    : "Unspecified"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={1500000}
                  step={10000}
                  value={Math.min(1500000, annualIncomeNum)}
                  onChange={(e) => setSim((p) => ({ ...p, annual_income: Number(e.target.value) }))}
                  className="flex-1 accent-emerald-600"
                />
                <input
                  type="number"
                  min={0}
                  max={50000000}
                  step={5000}
                  value={sim.annual_income === undefined ? "" : annualIncomeNum}
                  placeholder="₹"
                  onChange={(e) =>
                    setSim((p) => ({
                      ...p,
                      annual_income: e.target.value === "" ? undefined : Number(e.target.value),
                    }))
                  }
                  className="w-28 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Age (Years)</span>
                <span className="font-semibold text-slate-600">{ageNum > 0 ? `${ageNum} yrs` : "Unspecified"}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.min(100, ageNum)}
                  onChange={(e) => setSim((p) => ({ ...p, age: Number(e.target.value) || undefined }))}
                  className="flex-1 accent-emerald-600"
                />
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={sim.age === undefined ? "" : ageNum}
                  placeholder="Age"
                  onChange={(e) =>
                    setSim((p) => ({
                      ...p,
                      age: e.target.value === "" ? undefined : Number(e.target.value),
                    }))
                  }
                  className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Land Holding (Acres)</span>
                <span className="font-semibold text-slate-600">
                  {sim.land_acres !== undefined ? `${landNum} acres` : "Unspecified"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={25}
                  step={0.25}
                  value={Math.min(25, landNum)}
                  onChange={(e) => setSim((p) => ({ ...p, land_acres: Number(e.target.value) }))}
                  className="flex-1 accent-emerald-600"
                />
                <input
                  type="number"
                  min={0}
                  max={500}
                  step={0.25}
                  value={sim.land_acres === undefined ? "" : landNum}
                  placeholder="Acres"
                  onChange={(e) =>
                    setSim((p) => ({
                      ...p,
                      land_acres: e.target.value === "" ? undefined : Number(e.target.value),
                    }))
                  }
                  className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Social Category</span>
              <select
                data-testid="whatif-category-select"
                value={String(sim.social_category || "")}
                onChange={(e) => setSim((p) => ({ ...p, social_category: e.target.value || undefined }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                {SOCIAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c || "Unspecified"}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Gender</span>
              <select
                data-testid="whatif-gender-select"
                value={String(sim.gender || "")}
                onChange={(e) => setSim((p) => ({ ...p, gender: e.target.value || undefined }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <option value="">Unspecified</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other / Transgender</option>
              </select>
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="font-semibold text-slate-700">Education Level</span>
              <select
                data-testid="whatif-education-select"
                value={String(sim.education_level || "")}
                onChange={(e) =>
                  setSim((p) => ({ ...p, education_level: e.target.value || undefined }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <option value="">Unspecified</option>
                <option value="secondary">Secondary (Class 10)</option>
                <option value="higher_secondary">Higher Secondary (Class 12)</option>
                <option value="iti_diploma">ITI / Diploma</option>
                <option value="graduate">Graduate</option>
                <option value="postgraduate">Postgraduate</option>
              </select>
            </label>

            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <label className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="font-semibold">Area:</span>
                <select
                  value={String(sim.residence_type || "")}
                  onChange={(e) => setSim((p) => ({ ...p, residence_type: e.target.value || undefined }))}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                >
                  <option value="">Any</option>
                  <option value="urban">Urban</option>
                  <option value="rural">Rural</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="font-semibold">SECC/BPL/Ration Card:</span>
                <select
                  value={sim.secc_bpl_eligible === undefined ? "" : String(sim.secc_bpl_eligible)}
                  onChange={(e) =>
                    setSim((p) => ({
                      ...p,
                      secc_bpl_eligible: e.target.value === "" ? undefined : e.target.value === "true",
                    }))
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                >
                  <option value="">Unverified</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="font-semibold">Notified QHEI College:</span>
                <select
                  value={sim.notified_institution === undefined ? "" : String(sim.notified_institution)}
                  onChange={(e) =>
                    setSim((p) => ({
                      ...p,
                      notified_institution: e.target.value === "" ? undefined : e.target.value === "true",
                    }))
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                >
                  <option value="">Unverified</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="font-semibold">Owns Pucca House:</span>
                <select
                  value={sim.owns_pucca_house === undefined ? "" : String(sim.owns_pucca_house)}
                  onChange={(e) =>
                    setSim((p) => ({
                      ...p,
                      owns_pucca_house:
                        e.target.value === "" ? undefined : e.target.value === "true",
                    }))
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                >
                  <option value="">Unverified</option>
                  <option value="false">No</option>
                  <option value="true">Yes</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="font-semibold">Disability:</span>
                <select
                  value={sim.disability === undefined ? "" : String(sim.disability)}
                  onChange={(e) =>
                    setSim((p) => ({
                      ...p,
                      disability: e.target.value === "" ? undefined : e.target.value === "true",
                    }))
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                >
                  <option value="">Unverified</option>
                  <option value="false">No</option>
                  <option value="true">Yes</option>
                </select>
              </label>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          {savedMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {savedMsg}
            </div>
          )}

          {evalRes && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-800">
                {loading ? "Recalculating..." : `${eligible.length} Confirmed Schemes`}
              </span>
              {baselineEligibleCount > 0 || baselineAnnualCashInr > 0 ? (
                <>
                  <span
                    className={`rounded-full px-2.5 py-1 font-semibold ${
                      eligibleDelta > 0
                        ? "bg-emerald-100 text-emerald-800"
                        : eligibleDelta < 0
                        ? "bg-rose-100 text-rose-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {eligibleDelta >= 0 ? `+${eligibleDelta}` : eligibleDelta} schemes vs current chat
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 font-semibold ${
                      cashDelta > 0
                        ? "bg-emerald-100 text-emerald-800"
                        : cashDelta < 0
                        ? "bg-rose-100 text-rose-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {cashDelta >= 0
                      ? `+₹${cashDelta.toLocaleString("en-IN")}`
                      : `-₹${Math.abs(cashDelta).toLocaleString("en-IN")}`}
                    /yr vs current chat
                  </span>
                </>
              ) : null}
              {evalRes.nextQuestion?.field && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900">
                  <Sparkles className="h-3 w-3 text-amber-600" />
                  Next Unlock: {evalRes.nextQuestion.field.replaceAll("_", " ")} (+
                  {evalRes.nextQuestion.schemesUnlocked})
                </span>
              )}
            </div>
          )}

          {nearMisses.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
              <div className="flex items-center gap-1.5 font-bold">
                <TrendingUp className="h-4 w-4 text-amber-700" />
                Counterfactual &ldquo;Near-Miss&rdquo; Threshold Insights
              </div>
              <ul className="mt-1.5 space-y-1 text-[11px] text-amber-900">
                {nearMisses.slice(0, 3).map((nm) => (
                  <li key={`${nm.slug}-${nm.field}`}>
                    • <strong>{nm.schemeName}:</strong> {nm.gapSummary} ({nm.whatIfHint})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <BenefitStackerBanner stack={stack} compact />

          {evalRes && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <button
                  type="button"
                  aria-pressed={tab === "ELIGIBLE"}
                  onClick={() => setTab("ELIGIBLE")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    tab === "ELIGIBLE" ? "bg-emerald-600 text-white" : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Confirmed Eligible: {eligible.length}
                </button>
                <button
                  type="button"
                  aria-pressed={tab === "NEED_INFO"}
                  onClick={() => setTab("NEED_INFO")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    tab === "NEED_INFO" ? "bg-amber-600 text-white" : "bg-amber-100 text-amber-800"
                  }`}
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  Needs More Info: {needInfo.length}
                </button>
                <button
                  type="button"
                  aria-pressed={tab === "NOT_ELIGIBLE"}
                  onClick={() => setTab("NOT_ELIGIBLE")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    tab === "NOT_ELIGIBLE" ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Not Eligible: {notEligible.length}
                </button>
                <button
                  type="button"
                  aria-pressed={tab === "ALL"}
                  onClick={() => setTab("ALL")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    tab === "ALL" ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  All: {results.length}
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {visible.slice(0, 12).map((item) => {
                  const br = breakdownMap[item.slug];
                  return (
                    <div
                      key={item.schemeId}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-xs"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="font-semibold text-slate-900">
                            {item.name?.[lang] || item.name?.en || item.slug}
                          </span>
                          {br && (
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                br.excludedFromStack
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-emerald-50 text-emerald-800"
                              }`}
                            >
                              {br.excludedFromStack ? `Overlap (${br.displayValue})` : br.displayValue}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span
                            className={`rounded-full px-1.5 py-0.5 font-bold ${
                              item.status === "ELIGIBLE"
                                ? "bg-emerald-100 text-emerald-900"
                                : item.status === "NEED_INFO"
                                ? "bg-amber-100 text-amber-900"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {item.status === "ELIGIBLE"
                              ? "TRUE ✅"
                              : item.status === "NEED_INFO"
                              ? "UNKNOWN ⚠️"
                              : "FALSE ❌"}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {item.level} {item.state ? `· ${item.state}` : "· Central"}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onViewRuleProof(item, br || null)}
                        className="inline-flex w-fit items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-emerald-50 hover:text-emerald-800"
                      >
                        <FileSearch className="h-3 w-3" />
                        How We Decided
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
          <button
            type="button"
            onClick={() => setSim({ ...initialProfile })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to My Profile
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleApplyToProfile}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-1.5 font-semibold text-white hover:bg-[#047857] focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:bg-slate-200 disabled:text-slate-500 dark:bg-[#10B981] dark:text-[#020617]"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : isAuthenticated ? "Apply to My Profile" : "Apply to Guest Session"}
          </button>
        </div>
      </div>
    </div>
  );
}
