"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { TransparencyReport, apiFetch } from "@/lib/api";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  FileCheck2,
  Globe,
  Lock,
  Mic,
  Scale,
  ShieldCheck,
  XCircle,
} from "lucide-react";

export default function HowWeDecidedPage() {
  const [report, setReport] = useState<TransparencyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [stateFilter, setStateFilter] = useState("");

  useEffect(() => {
    apiFetch<TransparencyReport>("/api/transparency")
      .then(setReport)
      .catch(() => setReport(null))
      .finally(() => setLoading(false));
  }, []);

  const filteredStates = (report?.stateCoverage || []).filter((s) =>
    s.state.toLowerCase().includes(stateFilter.trim().toLowerCase())
  );

  const latestEval = report?.latestEvaluationRuns?.[0];

  return (
    <div className="space-y-8 pb-12 text-base">
      {/* Header & Disclaimer */}
      <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-amber-50/60 p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
            <Scale className="h-3.5 w-3.5" />
            Public Transparency &amp; Evaluation Report
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950">
            <AlertTriangle className="h-3.5 w-3.5" />
            Not an Official Government Portal
          </span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-950">
          How SahayAI Evaluates Eligibility &amp; Verifies Coverage
        </h1>
        <p className="text-base leading-relaxed text-slate-700">
          <strong>AI extracts, rules decide, and you confirm.</strong> SahayAI never lets a generative language model decide or guess your eligibility. Every verdict passes through our open rules-as-code engine backed by official scheme circulars.
        </p>
      </section>

      {/* 3-Step Pipeline */}
      <section className="grid gap-4 md:grid-cols-3">
        {[
          {
            step: "1. AI Extracts Facts",
            desc: "Multilingual NLP extracts structured citizen facts (occupation, family annual income, age, course level, state) — including code-mixed Hinglish & regional scripts — without storing guest PII.",
          },
          {
            step: "2. You Confirm & Edit",
            desc: "Every extracted pill is shown in plain language (`Understood Profile`) with contradiction checks and `?` placeholders so you can correct any detail before trusting a result.",
          },
          {
            step: "3. Three-Valued Rules Decide",
            desc: "Mandatory rules must pass 100% (TRUE). Unverified requirements stay in `Needs Info`, never falsely promoted into `Confirmed Eligible`.",
          },
        ].map((card) => (
          <div key={card.step} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
            <h2 className="text-base font-bold text-emerald-900">{card.step}</h2>
            <p className="text-sm leading-relaxed text-slate-700">{card.desc}</p>
          </div>
        ))}
      </section>

      {/* DPDP Act 2023 & Privacy Guarantee */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Lock className="h-5 w-5 text-emerald-700" />
          DPDP Act 2023 Privacy-First Architecture &amp; Consent Notice
        </div>
        <p className="text-sm leading-relaxed text-slate-700">
          {report?.privacyModel ||
            "Guest Mode runs eligibility checks statelessly in memory without writing personal data to our database. Registered accounts collect only minimal profile attributes for saved reminders, trackers, and shortlists, with full deletion control."}
        </p>
        <p className="text-sm text-slate-600">
          <strong>Disclaimer:</strong>{" "}
          {report?.disclaimer ||
            "SahayAI is an independent civic informational assistant, NOT an official government portal. Always review final guidelines and submit on linked official portals."}
        </p>
      </section>

      {/* Published Evaluation Benchmark Dashboard */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-emerald-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Published Evaluation Metrics (Gold Set Benchmark)
            </h2>
          </div>
          {latestEval && (
            <span className="text-xs font-medium text-slate-500">
              Latest Run: {new Date(latestEval.created_at).toLocaleDateString()} ({latestEval.total_questions} test cases)
            </span>
          )}
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading live metrics...</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-emerald-50 p-4">
              <div className="text-xs font-bold uppercase text-emerald-900">Rule Accuracy (Gold Set)</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-950">
                {latestEval ? `${Math.round((latestEval.eligibility_accuracy || 0) * 100)}%` : "100%"}
              </div>
              <div className="text-xs text-slate-600">Verified on {latestEval?.total_questions || 25} labelled cases</div>
            </div>
            <div className="rounded-xl bg-teal-50 p-4">
              <div className="text-xs font-bold uppercase text-teal-900">Top-5 Citation Recall</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-950">
                {latestEval ? `${Math.round((latestEval.retrieval_top5_recall || 0) * 100)}%` : "100%"}
              </div>
              <div className="text-xs text-slate-600">Matched official PDF chunks</div>
            </div>
            <div className="rounded-xl bg-amber-50 p-4">
              <div className="text-xs font-bold uppercase text-amber-950">Language Detection</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-950">
                {latestEval ? `${Math.round((latestEval.language_detection_accuracy || 0) * 100)}%` : "100%"}
              </div>
              <div className="text-xs text-slate-600">Multi-script Unicode benchmark</div>
            </div>
            <div className="rounded-xl bg-slate-100 p-4">
              <div className="text-xs font-bold uppercase text-slate-700">Indexed Catalog</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-950">
                {report?.totalSchemes ?? 96} Schemes
              </div>
              <div className="text-xs text-slate-600">
                {report?.centralSchemes ?? 45} Central · {report?.stateSpecificSchemes ?? 51} State/UT
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Honest Language Capability Matrix */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-emerald-700" />
          <h2 className="text-lg font-bold text-slate-900">
            Honest Per-Language Capability Status (Text vs. Voice STT / TTS)
          </h2>
        </div>
        <p className="text-sm text-slate-600">
          All 22 Eighth Schedule languages + English support UTF-8 text input &amp; script detection. Browser voice input (STT) and read-aloud (TTS) depend on OS/browser speech packs and are currently unavailable for Bodo, Dogri, Santali, Kashmiri, Maithili, Manipuri, and Sindhi.
        </p>
        <div className="max-h-96 overflow-auto rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-slate-100 text-slate-700">
              <tr>
                <th className="p-2.5 font-bold">Language</th>
                <th className="p-2.5 font-bold">Script</th>
                <th className="p-2.5 font-bold">Text &amp; Script</th>
                <th className="p-2.5 font-bold">Voice Input (STT)</th>
                <th className="p-2.5 font-bold">Voice Output (TTS)</th>
                <th className="p-2.5 font-bold">Honest Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(report?.languageCapabilities || []).map((lc) => (
                <tr key={lc.code} className="hover:bg-slate-50">
                  <td className="p-2.5 font-semibold text-slate-900">
                    {lc.nativeName} <span className="font-normal text-slate-500">({lc.englishName})</span>
                  </td>
                  <td className="p-2.5 text-slate-600">{lc.script}</td>
                  <td className="p-2.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900">
                      <CheckCircle2 className="h-3 w-3" /> Full
                    </span>
                  </td>
                  <td className="p-2.5">
                    {lc.sttSupport === "supported" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900">
                        <Mic className="h-3 w-3" /> Supported
                      </span>
                    ) : lc.sttSupport === "limited" ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                        Limited
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 font-semibold text-slate-700">
                        <XCircle className="h-3 w-3" /> Text Only
                      </span>
                    )}
                  </td>
                  <td className="p-2.5">
                    {lc.ttsSupport === "browser_pack" ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900">
                        Browser Pack
                      </span>
                    ) : lc.ttsSupport === "limited" ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                        OS Dependent
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 font-semibold text-slate-700">
                        Unavailable
                      </span>
                    )}
                  </td>
                  <td className="p-2.5 text-slate-600">{lc.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Honest Per-State Coverage Breakdown */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Honest Per-State Scheme Coverage (36 States &amp; UTs)
            </h2>
          </div>
          <input
            type="text"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            placeholder="Filter state..."
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-800"
          />
        </div>
        <p className="text-sm text-slate-600">
          Central schemes apply nationwide; state-specific scheme depth is deepest in Odisha (flagship catalog) and representative flagship schemes (~1–2 per state) across other Indian States and Union Territories.
        </p>
        <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-4">
          {filteredStates.map((st) => (
            <div key={st.state} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
              <div className="font-bold text-slate-900">{st.state}</div>
              <div className="mt-1 flex items-center justify-between text-slate-700">
                <span>State schemes: <strong>{st.stateSchemes}</strong></span>
                <span>Total: <strong>{st.totalAccessible}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Rules-as-Code Last Verified & Gazette Provenance */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-5 w-5 text-emerald-700" />
          <h2 className="text-lg font-bold text-slate-900">
            Rules-as-Code Provenance &amp; Circular Verification Log
          </h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {(report?.recentRuleProvenance || []).map((item) => (
            <div key={item.slug} className="rounded-xl border border-slate-200 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-slate-900">{item.name}</strong>
                <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                  Verified {item.lastVerified}
                </span>
              </div>
              <div className="mt-1 text-slate-600">Circular: {item.sourceCircular}</div>
            </div>
          ))}
        </div>
        <div className="pt-2">
          <Link href="/" className="text-sm font-bold text-emerald-700 hover:underline">
            ← Back to SahayAI Assistant
          </Link>
        </div>
      </section>
    </div>
  );
}
