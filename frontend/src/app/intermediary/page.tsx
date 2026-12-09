"use client";

import React, { useState } from "react";
import { EvaluateProfileResponse, apiFetch } from "@/lib/api";
import { INDIA_STATES_AND_UTS } from "@/lib/states";
import { CheckCircle2, ClipboardCheck, Download, Plus, Users } from "lucide-react";

interface ScreeningEntry {
  id: string;
  citizenName: string;
  village: string;
  profile: Record<string, unknown>;
  eligibleCount: number;
  needInfoCount: number;
  topSchemes: string[];
  annualCashInr: number;
}

export default function IntermediaryPage() {
  const [villageName, setVillageName] = useState("Khordha Gram Panchayat");
  const [citizenName, setCitizenName] = useState("");
  const [state, setState] = useState("Odisha");
  const [occupation, setOccupation] = useState("farmer");
  const [age, setAge] = useState("45");
  const [gender, setGender] = useState("female");
  const [income, setIncome] = useState("120000");
  const [landAcres, setLandAcres] = useState("2");
  const [seccBpl, setSeccBpl] = useState(false);

  const [entries, setEntries] = useState<ScreeningEntry[]>([]);
  const [screening, setScreening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleScreenCitizen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!citizenName.trim()) {
      setError("Enter citizen identifier or first name for the village batch log.");
      return;
    }
    setScreening(true);
    setError(null);
    const profile: Record<string, unknown> = {
      state,
      occupation,
      gender,
      age: Number(age || 35),
      annual_income: Number(income || 120000),
      secc_bpl_eligible: seccBpl,
    };
    if (occupation === "farmer") {
      profile.land_acres = Number(landAcres || 1);
    }

    try {
      const resp = await apiFetch<EvaluateProfileResponse>("/api/schemes/evaluate-guest", {
        method: "POST",
        body: JSON.stringify(profile),
      });
      const eligible = resp.results.filter((r) => r.status === "ELIGIBLE");
      const needInfo = resp.results.filter((r) => r.status === "NEED_INFO");
      setEntries((prev) => [
        {
          id: `scr-${Date.now()}`,
          citizenName: citizenName.trim(),
          village: villageName.trim() || "Camp",
          profile,
          eligibleCount: eligible.length,
          needInfoCount: needInfo.length,
          topSchemes: eligible.slice(0, 3).map((x) => x.name?.en || x.slug),
          annualCashInr: resp.benefitStack?.estimatedAnnualDirectCashInr || 0,
        },
        ...prev,
      ]);
      setCitizenName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Batch screening failed");
    } finally {
      setScreening(false);
    }
  };

  const exportCsv = () => {
    const header = "Village,Citizen,State,Occupation,Age,FamilyAnnualIncome,ConfirmedCount,NeedInfoCount,EstAnnualCashINR,TopSchemes\n";
    const rows = entries
      .map(
        (e) =>
          `"${e.village}","${e.citizenName}","${e.profile.state}","${e.profile.occupation}",${e.profile.age},${e.profile.annual_income},${e.eligibleCount},${e.needInfoCount},${e.annualCashInr},"${e.topSchemes.join("; ")}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sahayai-csc-village-screening.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const totalCashPotential = entries.reduce((acc, e) => acc + e.annualCashInr, 0);

  return (
    <div className="space-y-6 pb-10">
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-amber-50/50 p-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
          <Users className="h-3.5 w-3.5" />
          CSC Operator / ASHA Worker / NGO Intermediary Mode
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-950">
          Village-Level Batch Citizen Screening
        </h1>
        <p className="mt-1 text-sm text-slate-700">
          Rapidly screen multiple citizens during Gram Sabha, CSC, or ASHA camps using our deterministic rules engine and export anonymized CSV uptake summaries.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleScreenCitizen(e)}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4 text-sm"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-slate-700">Village / Camp Name</span>
            <input
              type="text"
              value={villageName}
              onChange={(e) => setVillageName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-slate-700">Citizen Label / First Name</span>
            <input
              type="text"
              value={citizenName}
              onChange={(e) => setCitizenName(e.target.value)}
              placeholder="e.g., Ramesh S."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-slate-700">State / UT</span>
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {INDIA_STATES_AND_UTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-slate-700">Occupation</span>
            <select
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="farmer">Farmer</option>
              <option value="student">Student</option>
              <option value="labourer">Unorganised Worker</option>
              <option value="artisan">Artisan</option>
              <option value="homemaker">Homemaker</option>
              <option value="unemployed">Unemployed</option>
              <option value="self_employed">Self-Employed</option>
              <option value="retired">Senior / Retired</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-slate-700">Age &amp; Gender</span>
            <div className="flex gap-2">
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-20 rounded-xl border border-slate-300 px-2.5 py-2 text-sm"
              />
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm"
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-slate-700">Family Annual Income (₹)</span>
            <input
              type="number"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            {occupation === "farmer" && (
              <label className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Land (acres):</span>
                <input
                  type="number"
                  step="0.5"
                  value={landAcres}
                  onChange={(e) => setLandAcres(e.target.value)}
                  className="w-20 rounded-lg border border-slate-300 px-2 py-1"
                />
              </label>
            )}
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={seccBpl}
                onChange={(e) => setSeccBpl(e.target.checked)}
                className="h-4 w-4 accent-emerald-700"
              />
              BPL / SECC / Antyodaya Ration Card Holder
            </label>
          </div>

          <button
            type="submit"
            disabled={screening}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857]"
          >
            <Plus className="h-4 w-4" />
            {screening ? "Screening..." : "Screen & Add to Batch"}
          </button>
        </div>
        {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</div>}
      </form>

      {/* Village Camp Summary & Results Table */}
      {entries.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <ClipboardCheck className="h-5 w-5 text-emerald-700" />
                Village Summary: {entries.length} Citizens Screened · Potential Annual DBT ₹
                {totalCashPotential.toLocaleString("en-IN")}/yr
              </h2>
            </div>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
            >
              <Download className="h-4 w-4" />
              Export Camp CSV
            </button>
          </div>

          <div className="overflow-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="p-2.5 font-bold">Citizen</th>
                  <th className="p-2.5 font-bold">Village</th>
                  <th className="p-2.5 font-bold">Profile</th>
                  <th className="p-2.5 font-bold">Confirmed</th>
                  <th className="p-2.5 font-bold">Est. Cash/yr</th>
                  <th className="p-2.5 font-bold">Top Confirmed Schemes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="p-2.5 font-bold text-slate-900">{entry.citizenName}</td>
                    <td className="p-2.5 text-slate-600">{entry.village}</td>
                    <td className="p-2.5 text-slate-700">
                      {String(entry.profile.occupation)} · {String(entry.profile.state)} · ₹
                      {Number(entry.profile.annual_income).toLocaleString("en-IN")}
                    </td>
                    <td className="p-2.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-900">
                        <CheckCircle2 className="h-3 w-3" />
                        {entry.eligibleCount}
                      </span>
                    </td>
                    <td className="p-2.5 font-bold text-slate-900">
                      ₹{entry.annualCashInr.toLocaleString("en-IN")}
                    </td>
                    <td className="p-2.5 text-slate-700">{entry.topSchemes.join(", ") || "Needs follow-up"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
