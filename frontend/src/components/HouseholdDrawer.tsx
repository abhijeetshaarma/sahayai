"use client";

import React, { useEffect, useState } from "react";
import { EvaluateProfileResponse, apiFetch } from "@/lib/api";
import { GUEST_HOUSEHOLD_STORAGE_KEY } from "@/lib/documents";
import { Plus, Trash2, Users, X } from "lucide-react";

interface HouseholdMember {
  id: string;
  memberName: string;
  relation: string;
  profile: Record<string, unknown>;
}

interface HouseholdDrawerProps {
  open: boolean;
  authenticated: boolean;
  sharedProfile: Record<string, unknown>;
  onSelectResult: (memberLabel: string, resp: EvaluateProfileResponse) => void;
  onClose: () => void;
}

const SHARED_KEYS = [
  "state",
  "district",
  "annual_income",
  "residence_type",
  "owns_pucca_house",
  "secc_bpl_eligible",
];

export function HouseholdDrawer({
  open,
  authenticated,
  sharedProfile,
  onSelectResult,
  onClose,
}: HouseholdDrawerProps) {
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("Mother");
  const [gender, setGender] = useState("female");
  const [age, setAge] = useState("");
  const [occupation, setOccupation] = useState("homemaker");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (authenticated) {
      apiFetch<HouseholdMember[]>("/api/household")
        .then(setMembers)
        .catch(() => setMembers([]));
    } else {
      try {
        const raw = localStorage.getItem(GUEST_HOUSEHOLD_STORAGE_KEY);
        setMembers(raw ? JSON.parse(raw) : []);
      } catch {
        setMembers([]);
      }
    }
  }, [open, authenticated]);

  if (!open) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    const memberProfile: Record<string, unknown> = { gender, occupation };
    if (age.trim()) memberProfile.age = Number(age);

    try {
      if (authenticated) {
        const created = await apiFetch<HouseholdMember>("/api/household", {
          method: "POST",
          body: JSON.stringify({
            memberName: name.trim(),
            relation,
            profile: memberProfile,
          }),
        });
        setMembers((prev) => [...prev, created]);
      } else {
        const created: HouseholdMember = {
          id: `guest-${Date.now()}`,
          memberName: name.trim(),
          relation,
          profile: memberProfile,
        };
        const next = [...members, created];
        setMembers(next);
        localStorage.setItem(GUEST_HOUSEHOLD_STORAGE_KEY, JSON.stringify(next));
      }
      setName("");
      setAge("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add household member");
    }
  };

  const handleEvaluate = async (m: HouseholdMember) => {
    setLoadingId(m.id);
    setError(null);
    try {
      if (authenticated) {
        const data = await apiFetch<EvaluateProfileResponse & { effectiveProfile: Record<string, unknown> }>(
          `/api/household/${m.id}/evaluate`,
          { method: "POST" }
        );
        onSelectResult(`${m.memberName} (${m.relation})`, {
          profile: data.effectiveProfile,
          results: data.results,
          nextQuestion: data.nextQuestion || null,
          benefitStack: data.benefitStack,
          nearMisses: data.nearMisses || [],
          profileWarnings: data.profileWarnings || [],
        });
      } else {
        const combined: Record<string, unknown> = {};
        for (const k of SHARED_KEYS) {
          if (sharedProfile[k] !== undefined && sharedProfile[k] !== null) {
            combined[k] = sharedProfile[k];
          }
        }
        Object.assign(combined, m.profile);
        const data = await apiFetch<EvaluateProfileResponse>("/api/schemes/evaluate-guest", {
          method: "POST",
          body: JSON.stringify(combined),
        });
        onSelectResult(`${m.memberName} (${m.relation})`, data);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluation failed");
    } finally {
      setLoadingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (authenticated) {
      await apiFetch(`/api/household/${id}`, { method: "DELETE" });
      setMembers((prev) => prev.filter((x) => x.id !== id));
    } else {
      const next = members.filter((x) => x.id !== id);
      setMembers(next);
      localStorage.setItem(GUEST_HOUSEHOLD_STORAGE_KEY, JSON.stringify(next));
    }
  };

  return (
    <div
      data-testid="household-drawer"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Household Family Member Screening"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-800">
              <Users className="h-3.5 w-3.5" />
              Household Graph
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-900">
              Screen Family Members Without Re-Typing Shared Facts
            </h2>
            <p className="text-xs text-slate-600">
              Shared household State, Family Annual Income &amp; Housing are inherited automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close household drawer"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {error && <div className="rounded-lg bg-rose-50 p-2.5 text-rose-800">{error}</div>}

          <form onSubmit={(e) => void handleAdd(e)} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
            <div className="font-bold text-slate-900">Add Family Member</div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name (e.g., Asha)"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
              <select
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              >
                <option value="Mother">Mother</option>
                <option value="Father">Father</option>
                <option value="Spouse">Spouse</option>
                <option value="Daughter">Daughter</option>
                <option value="Son">Son</option>
                <option value="Grandparent">Grandparent (70+)</option>
              </select>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Transgender / Other</option>
              </select>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Age (years)"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              >
                <option value="farmer">Farmer</option>
                <option value="student">Student</option>
                <option value="homemaker">Homemaker</option>
                <option value="retired">Senior / Retired</option>
                <option value="labourer">Unorganised Worker</option>
                <option value="artisan">Artisan</option>
                <option value="self_employed">Self-Employed</option>
                <option value="unemployed">Unemployed</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-3 py-1.5 font-semibold text-white hover:bg-[#047857]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {members.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-slate-500">
                No family members added yet. Add parents, spouse, or children above to screen their schemes immediately.
              </div>
            ) : (
              members.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {m.memberName} <span className="font-normal text-slate-500">({m.relation})</span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {String(m.profile.gender || "")} · {String(m.profile.occupation || "")}
                      {m.profile.age ? ` · Age ${m.profile.age}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={loadingId === m.id}
                      onClick={() => void handleEvaluate(m)}
                      className="rounded-lg bg-[#059669] px-3 py-1.5 font-semibold text-white hover:bg-[#047857]"
                    >
                      {loadingId === m.id ? "Checking..." : "Check Schemes"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(m.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
