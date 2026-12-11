"use client";

import React, { useMemo, useState } from "react";
import { EligibilityItem } from "@/lib/api";
import { INDIA_STATES_AND_UTS } from "@/lib/states";
import { Sparkles, CheckCircle2, CornerDownRight } from "lucide-react";

interface QuickReplyChip {
  label: string;
  reply: string;
}

interface BatchedFollowupCardProps {
  profile: Record<string, unknown>;
  needInfoSchemes: EligibilityItem[];
  stateScope: string;
  onApplyBatch: (updates: Record<string, unknown>) => Promise<void>;
  nextQuestion?: { field: string; schemesUnlocked: number } | null;
  quickQuestionPrompt?: string;
  quickReplyChips?: QuickReplyChip[];
  onQuickReply?: (reply: string) => void;
  disabled?: boolean;
}

const RANKABLE_MISSING_FIELDS = [
  "state",
  "social_category",
  "gender",
  "age",
  "annual_income",
  "course_level",
  "notified_institution",
  "secc_bpl_eligible",
  "residence_type",
  "owns_pucca_house",
  "pregnant_lactating",
  "land_acres",
  "disability",
];

export function BatchedFollowupCard({
  profile,
  needInfoSchemes,
  stateScope,
  onApplyBatch,
  nextQuestion,
  quickQuestionPrompt,
  quickReplyChips,
  onQuickReply,
  disabled = false,
}: BatchedFollowupCardProps) {
  const topMissingFields = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of needInfoSchemes) {
      for (const f of s.missingFields || []) {
        counts.set(f, (counts.get(f) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .filter(([f]) => profile[f] === undefined || profile[f] === null || profile[f] === "")
      .sort((a, b) => {
        if (b[1] !== a[1]) return b[1] - a[1];
        return RANKABLE_MISSING_FIELDS.indexOf(a[0]) - RANKABLE_MISSING_FIELDS.indexOf(b[0]);
      })
      .slice(0, 4)
      .map(([field, count]) => ({ field, count }));
  }, [needInfoSchemes, profile]);

  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [stateSearch, setStateSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const hasQuickSection = Boolean(nextQuestion && quickReplyChips && quickReplyChips.length > 0 && onQuickReply);
  if ((needInfoSchemes.length === 0 || topMissingFields.length === 0) && !hasQuickSection) {
    return null;
  }

  const filteredStates = INDIA_STATES_AND_UTS.filter((s) =>
    s.toLowerCase().includes(stateSearch.trim().toLowerCase())
  );

  const handleSet = (key: string, val: unknown) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const hasChanges = Object.keys(draft).some(
    (k) => draft[k] !== undefined && draft[k] !== null && String(draft[k]).trim() !== ""
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasChanges) return;
    setSubmitting(true);
    try {
      await onApplyBatch(draft);
      setDraft({});
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      data-testid="batched-followup-card"
      onSubmit={(e) => void handleSubmit(e)}
      className="rounded-2xl border border-amber-300 bg-amber-50/75 p-4 text-sm space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold text-amber-950">
          <Sparkles className="h-4 w-4 shrink-0 text-amber-700" />
          <span>Complete Missing Details to Unlock More Schemes</span>
        </div>
        <span className="text-xs font-medium text-amber-900">
          {needInfoSchemes.length} pending scheme{needInfoSchemes.length === 1 ? "" : "s"} can be checked right here
        </span>
      </div>

      {topMissingFields.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {topMissingFields.map(({ field, count }) => {
              if (field === "state") {
                const currentVal = String(draft.state ?? stateScope ?? "");
                return (
                  <div key={field} className="rounded-xl border border-amber-200 bg-white p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>State / UT</span>
                      <span className="text-[11px] font-medium text-emerald-700">Checks {count} schemes</span>
                    </div>
                    <input
                      type="text"
                      value={stateSearch}
                      onChange={(e) => setStateSearch(e.target.value)}
                      placeholder="Filter 36 States & UTs..."
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-emerald-500"
                    />
                    <select
                      value={currentVal}
                      onChange={(e) => handleSet("state", e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                    >
                      <option value="">Select State / UT...</option>
                      {filteredStates.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (field === "social_category") {
                return (
                  <div key={field} className="rounded-xl border border-amber-200 bg-white p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>Social Category</span>
                      <span className="text-[11px] font-medium text-emerald-700">Checks {count} schemes</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {["GENERAL", "OBC", "SC", "ST", "EWS"].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => handleSet("social_category", cat)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 transition ${
                            draft.social_category === cat
                              ? "bg-emerald-700 text-white ring-emerald-700"
                              : "bg-slate-50 text-slate-800 ring-slate-200 hover:bg-emerald-50"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }

              if (field === "gender") {
                return (
                  <div key={field} className="rounded-xl border border-amber-200 bg-white p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>Gender</span>
                      <span className="text-[11px] font-medium text-emerald-700">Checks {count} schemes</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { val: "female", label: "Female" },
                        { val: "male", label: "Male" },
                        { val: "other", label: "Transgender / Other" },
                      ].map((g) => (
                        <button
                          key={g.val}
                          type="button"
                          onClick={() => handleSet("gender", g.val)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 transition ${
                            draft.gender === g.val
                              ? "bg-emerald-700 text-white ring-emerald-700"
                              : "bg-slate-50 text-slate-800 ring-slate-200 hover:bg-emerald-50"
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }

              if (field === "age") {
                return (
                  <div key={field} className="rounded-xl border border-amber-200 bg-white p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>Age (years)</span>
                      <span className="text-[11px] font-medium text-emerald-700">Checks {count} schemes</span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={draft.age !== undefined ? String(draft.age) : ""}
                      onChange={(e) => handleSet("age", e.target.value ? Number(e.target.value) : undefined)}
                      placeholder="Enter age (e.g. 21)"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                );
              }

              if (field === "annual_income") {
                return (
                  <div key={field} className="rounded-xl border border-amber-200 bg-white p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>Family Annual Income (₹)</span>
                      <span className="text-[11px] font-medium text-emerald-700">Checks {count} schemes</span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={draft.annual_income !== undefined ? String(draft.annual_income) : ""}
                      onChange={(e) =>
                        handleSet("annual_income", e.target.value ? Number(e.target.value) : undefined)
                      }
                      placeholder="e.g., 150000"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                );
              }

              if (field === "course_level") {
                return (
                  <div key={field} className="rounded-xl border border-amber-200 bg-white p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>Course Level</span>
                      <span className="text-[11px] font-medium text-emerald-700">Checks {count} schemes</span>
                    </div>
                    <select
                      value={String(draft.course_level || "")}
                      onChange={(e) => handleSet("course_level", e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                    >
                      <option value="">Select course...</option>
                      <option value="school">School (Class 9–10)</option>
                      <option value="higher_secondary">Higher Secondary (Class 11–12)</option>
                      <option value="undergraduate">Undergraduate / College (B.Tech/BA/BSc)</option>
                      <option value="postgraduate">Postgraduate (Masters / M.Tech / MBA)</option>
                      <option value="diploma_iti">Diploma / ITI</option>
                    </select>
                  </div>
                );
              }

              if (field === "residence_type") {
                return (
                  <div key={field} className="rounded-xl border border-amber-200 bg-white p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>Residence Area</span>
                      <span className="text-[11px] font-medium text-emerald-700">Checks {count} schemes</span>
                    </div>
                    <div className="flex gap-2">
                      {["urban", "rural"].map((rt) => (
                        <button
                          key={rt}
                          type="button"
                          onClick={() => handleSet("residence_type", rt)}
                          className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize ring-1 ${
                            draft.residence_type === rt
                              ? "bg-emerald-700 text-white ring-emerald-700"
                              : "bg-slate-50 text-slate-800 ring-slate-200"
                          }`}
                        >
                          {rt}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }

              const labels: Record<string, string> = {
                secc_bpl_eligible: "Hold BPL / SECC / Antyodaya Ration Card?",
                notified_institution: "Admitted to PM-Vidyalaxmi Notified Institution?",
                owns_pucca_house: "Family already owns a pucca house?",
                disability: "Certified Disability (UDID >= 40%)?",
                pregnant_lactating: "Pregnant or Lactating Mother?",
                minority_community: "Belong to Notified Minority Community?",
                ex_servicemen_dependent: "Ward / Widow of Ex-Serviceman?",
              };
              return (
                <div key={field} className="rounded-xl border border-amber-200 bg-white p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span>{labels[field] || field.replaceAll("_", " ")}</span>
                    <span className="text-[11px] font-medium text-emerald-700">+{count}</span>
                  </div>
                  <div className="flex gap-2">
                    {[
                      { val: true, label: "Yes" },
                      { val: false, label: "No" },
                    ].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => handleSet(field, opt.val)}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ring-1 ${
                          draft[field] === opt.val
                            ? "bg-emerald-700 text-white ring-emerald-700"
                            : "bg-slate-50 text-slate-800 ring-slate-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {hasQuickSection ? (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-amber-950">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <CornerDownRight className="h-3.5 w-3.5 text-amber-700" />
                  {quickQuestionPrompt || `Quick tap (${nextQuestion?.field.replaceAll("_", " ")}):`}
                </span>
                {quickReplyChips!.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => onQuickReply?.(opt.reply)}
                    className="rounded-full border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={!hasChanges || submitting || disabled}
              data-testid="batched-followup-submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? "Recalculating..." : "Confirm & Re-Evaluate Schemes"}
            </button>
          </div>
        </>
      )}

      {topMissingFields.length === 0 && hasQuickSection && (
        <div className="space-y-2 rounded-xl border border-amber-200 bg-white p-3 text-xs text-amber-950">
          <div className="font-semibold">
            {quickQuestionPrompt || `Confirm ${nextQuestion?.field.replaceAll("_", " ")}`} (checks {nextQuestion?.schemesUnlocked} schemes)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {quickReplyChips!.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => onQuickReply?.(opt.reply)}
                className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
