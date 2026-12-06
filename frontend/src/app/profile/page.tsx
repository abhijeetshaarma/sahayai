"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { EligibilityItem, ReminderItem, apiFetch, checklistPdfUrl } from "@/lib/api";
import { INDIA_STATES_AND_UTS } from "@/lib/states";
import { Bell, Trash2 } from "lucide-react";

export default function ProfilePage() {
  const { user, lang, ready } = useAuth();
  const [profile, setProfile] = useState<Record<string, string>>({});
  const [results, setResults] = useState<EligibilityItem[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [nextQuestion, setNextQuestion] = useState<{ field?: string; schemesUnlocked?: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadReminders = () => {
    apiFetch<ReminderItem[]>("/api/reminders")
      .then((list) => setReminders(list))
      .catch(() => {});
  };

  useEffect(() => {
    if (!user) return;
    apiFetch<Record<string, unknown>>("/api/profile")
      .then((data) => {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(data || {})) {
          mapped[k] = String(v);
        }
        setProfile(mapped);
        localStorage.setItem("sahayai_offline_profile", JSON.stringify(mapped));
      })
      .catch(() => {
        const cached = localStorage.getItem("sahayai_offline_profile");
        if (cached) setProfile(JSON.parse(cached));
      });
    loadReminders();
  }, [user]);

  const buildTypedPayload = () => {
    const out: Record<string, unknown> = {};
    if (profile.age) out.age = Number(profile.age);
    if (profile.land_acres) out.land_acres = Number(profile.land_acres);
    if (profile.annual_income) out.annual_income = Number(profile.annual_income);
    if (profile.disability === "true" || profile.disability === "false") {
      out.disability = profile.disability === "true";
    }
    if (profile.owns_pucca_house === "true" || profile.owns_pucca_house === "false") {
      out.owns_pucca_house = profile.owns_pucca_house === "true";
    }
    for (const k of [
      "gender",
      "occupation",
      "social_category",
      "state",
      "district",
      "marital_status",
      "education_level",
      "residence_type",
    ]) {
      if (profile[k]) out[k] = profile[k];
    }
    return out;
  };

  const handleSaveAndEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    try {
      const payload = buildTypedPayload();
      await apiFetch("/api/profile", { method: "PUT", body: JSON.stringify(payload) });
      localStorage.setItem("sahayai_offline_profile", JSON.stringify(profile));
      const evalRes = await apiFetch<{
        results: EligibilityItem[];
        nextQuestion: { field?: string; schemesUnlocked?: number };
      }>("/api/schemes/evaluate", { method: "POST", body: JSON.stringify(payload) });
      setResults(evalRes.results);
      setNextQuestion(evalRes.nextQuestion || null);
      setStatusMsg("Profile saved and eligibility evaluated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    }
  };

  const handleCancelReminder = async (id: string) => {
    try {
      await apiFetch(`/api/reminders/${id}`, { method: "DELETE" });
      loadReminders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel reminder");
    }
  };

  if (ready && !user) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Please <Link href="/login" className="font-semibold underline">sign in</Link> to manage your citizen profile and deadline reminders.
      </div>
    );
  }

  const eligible = results.filter((r) => r.status === "ELIGIBLE");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Citizen Profile & Reminders</h1>
        <p className="text-sm text-slate-600">
          Update your profile fields to run deterministic Kleene three-valued eligibility checks.
        </p>
      </div>

      <form onSubmit={handleSaveAndEvaluate} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-3">
        {[
          { key: "age", label: "Age", type: "number", placeholder: "e.g. 34" },
          { key: "annual_income", label: "Annual Income (INR)", type: "number", placeholder: "e.g. 120000" },
          { key: "land_acres", label: "Land (Acres)", type: "number", placeholder: "e.g. 2" },
          { key: "district", label: "District", type: "text", placeholder: "e.g. Khordha, Mumbai, Chennai" },
        ].map((f) => (
          <label key={f.key} className="block text-xs font-medium text-slate-700">
            {f.label}
            <input
              type={f.type}
              step="any"
              value={profile[f.key] || ""}
              onChange={(e) => setProfile({ ...profile, [f.key]: e.target.value })}
              placeholder={f.placeholder}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
        ))}

        <label className="block text-xs font-medium text-slate-700">
          State / Union Territory
          <select
            value={profile.state || ""}
            onChange={(e) => setProfile({ ...profile, state: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">-- Select State / UT --</option>
            {INDIA_STATES_AND_UTS.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Occupation
          <select
            value={profile.occupation || ""}
            onChange={(e) => setProfile({ ...profile, occupation: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">-- Select --</option>
            {["farmer", "student", "artisan", "self_employed", "unemployed", "salaried", "labourer", "homemaker", "retired"].map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Gender
          <select
            value={profile.gender || ""}
            onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">-- Select --</option>
            <option value="female">female</option>
            <option value="male">male</option>
            <option value="other">other</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Social Category
          <select
            value={profile.social_category || ""}
            onChange={(e) => setProfile({ ...profile, social_category: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">-- Select --</option>
            {["GENERAL", "OBC", "SC", "ST", "EWS"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Education Level
          <select
            value={profile.education_level || ""}
            onChange={(e) => setProfile({ ...profile, education_level: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">-- Select --</option>
            {["none", "primary", "secondary", "higher_secondary", "graduate", "postgraduate", "iti_diploma"].map((ed) => (
              <option key={ed} value={ed}>{ed}</option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Residence Area
          <select
            value={profile.residence_type || ""}
            onChange={(e) => setProfile({ ...profile, residence_type: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">-- Select --</option>
            <option value="urban">urban</option>
            <option value="rural">rural</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Owns Pucca House
          <select
            value={profile.owns_pucca_house || ""}
            onChange={(e) => setProfile({ ...profile, owns_pucca_house: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">-- Select --</option>
            <option value="false">No</option>
            <option value="true">Yes</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Marital Status
          <select
            value={profile.marital_status || ""}
            onChange={(e) => setProfile({ ...profile, marital_status: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">-- Select --</option>
            {["single", "married", "widowed", "divorced"].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Certified Disability
          <select
            value={profile.disability || ""}
            onChange={(e) => setProfile({ ...profile, disability: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">-- Select --</option>
            <option value="false">No</option>
            <option value="true">Yes</option>
          </select>
        </label>

        <div className="sm:col-span-3 flex flex-wrap items-center gap-3 pt-2">
          <button type="submit" className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
            Save & Check Eligibility
          </button>
          {statusMsg && <span className="text-xs font-medium text-emerald-700">{statusMsg}</span>}
          {error && <span className="text-xs font-medium text-rose-600">{error}</span>}
        </div>
      </form>

      {nextQuestion?.field && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Next highest-impact missing field: <strong>{nextQuestion.field}</strong> (unlocks {nextQuestion.schemesUnlocked} scheme(s))
        </div>
      )}

      {eligible.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Eligible Schemes ({eligible.length})</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {eligible.map((item) => (
              <div key={item.schemeId} className="flex items-center justify-between rounded-xl border border-emerald-200 bg-white p-4">
                <div>
                  <div className="font-semibold text-sm text-slate-900">{item.name?.[lang] || item.name?.en}</div>
                  <div className="text-xs text-slate-500">{item.benefits?.[lang] || item.benefits?.en}</div>
                </div>
                <a
                  href={checklistPdfUrl(item.schemeId)}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-3 shrink-0 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
                >
                  PDF
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-amber-600" />
          <h2 className="text-base font-bold text-slate-900">Deadline Email Reminders ({reminders.length})</h2>
        </div>
        {reminders.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            No reminders scheduled yet. Click &ldquo;Remind Me&rdquo; on any scheme card in Chat or Schemes.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {reminders.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {r.schemeName?.[lang] || r.schemeName?.en || r.schemeSlug}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    To: {r.email} · Scheduled: {new Date(r.remindAt).toLocaleDateString()} ({r.remindBeforeDays}d before {r.schemeDeadline || "rolling"})
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      r.status === "SENT"
                        ? "bg-emerald-100 text-emerald-800"
                        : r.status === "CANCELLED"
                        ? "bg-slate-200 text-slate-600"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {r.status}
                  </span>
                  {r.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => void handleCancelReminder(r.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-medium text-rose-600 ring-1 ring-slate-200 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
