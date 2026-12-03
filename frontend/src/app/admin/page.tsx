"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { SchemeItem, apiFetch } from "@/lib/api";

interface IngestionJob {
  id: string;
  fileName: string;
  schemeId: string | null;
  status: string;
  chunksCreated: number;
  error: string | null;
  createdAt: string;
}

interface EvalRun {
  id: string;
  config: Record<string, unknown>;
  metrics: Record<string, unknown>;
  createdAt: string;
}

export default function AdminPage() {
  const { user, ready } = useAuth();
  const [schemes, setSchemes] = useState<SchemeItem[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState("");
  const [ruleText, setRuleText] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [jobs, setJobs] = useState<IngestionJob[]>([]);
  const [evalRuns, setEvalRuns] = useState<EvalRun[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [schemePage, jobList, evalList] = await Promise.all([
        apiFetch<{ content: SchemeItem[] }>("/api/schemes?size=50"),
        apiFetch<IngestionJob[]>("/api/admin/ingestion-jobs"),
        apiFetch<EvalRun[]>("/api/admin/eval-runs"),
      ]);
      setSchemes(schemePage.content);
      setJobs(jobList);
      setEvalRuns(evalList);
      if (!selectedSchemeId && schemePage.content.length > 0) {
        const first = schemePage.content[0];
        setSelectedSchemeId(first.id);
        setRuleText(JSON.stringify(first.rule || {}, null, 2));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin data");
    }
  };

  useEffect(() => {
    if (user?.role === "ADMIN") {
      void loadAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (ready && user?.role !== "ADMIN") {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        Admin privileges required (`ADMIN` role).
      </div>
    );
  }

  const handleSelectScheme = (id: string) => {
    setSelectedSchemeId(id);
    const found = schemes.find((s) => s.id === id);
    setRuleText(JSON.stringify(found?.rule || {}, null, 2));
  };

  const handleSaveRule = async () => {
    setError(null);
    setNotice(null);
    try {
      const parsed = JSON.parse(ruleText);
      await apiFetch(`/api/admin/schemes/${selectedSchemeId}/rule`, {
        method: "PUT",
        body: JSON.stringify({ rule: parsed }),
      });
      setNotice("Eligibility rule validated and saved.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid rule JSON");
    }
  };

  const handleUploadPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfFile || !selectedSchemeId) return;
    setError(null);
    setNotice(null);
    try {
      const form = new FormData();
      form.append("file", pdfFile);
      await apiFetch(`/api/admin/schemes/${selectedSchemeId}/upload-pdf`, {
        method: "POST",
        body: form,
      });
      setNotice(`Uploaded ${pdfFile.name} and queued ingestion.`);
      setPdfFile(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF upload failed");
    }
  };

  const handleReindexAll = async () => {
    setError(null);
    setNotice(null);
    try {
      await apiFetch("/api/admin/reindex", { method: "POST", body: "{}" });
      setNotice("Full PDF re-indexing queued.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Re-index trigger failed");
    }
  };

  const handleRunEval = async () => {
    setError(null);
    setNotice(null);
    try {
      await apiFetch("/api/admin/eval/run", { method: "POST" });
      setNotice("Evaluation run completed.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluation run failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
          <p className="text-sm text-slate-600">
            Manage scheme eligibility rules, upload guideline PDFs, trigger re-indexing, and run RAG evaluations.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleReindexAll}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Re-index All PDFs
          </button>
          <button
            type="button"
            onClick={handleRunEval}
            className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Run Evaluation
          </button>
        </div>
      </div>

      {notice && <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">{notice}</div>}
      {error && <div className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Rule Editor & Validator</h2>
          <select
            value={selectedSchemeId}
            onChange={(e) => handleSelectScheme(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            {schemes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name?.en || s.slug} ({s.slug})
              </option>
            ))}
          </select>
          <textarea
            rows={10}
            value={ruleText}
            onChange={(e) => setRuleText(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs"
          />
          <button
            type="button"
            onClick={handleSaveRule}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Validate & Save Rule
          </button>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Upload Scheme PDF</h2>
          <form onSubmit={handleUploadPdf} className="space-y-3">
            <input
              type="file"
              accept=".pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:font-semibold file:text-emerald-700"
            />
            <button
              type="submit"
              disabled={!pdfFile}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              Upload & Ingest PDF
            </button>
          </form>

          <h3 className="pt-3 text-sm font-bold text-slate-900">Recent Ingestion Jobs</h3>
          <div className="max-h-60 overflow-y-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b text-slate-500">
                  <th className="py-1.5">File</th>
                  <th className="py-1.5">Status</th>
                  <th className="py-1.5">Chunks</th>
                </tr>
              </thead>
              <tbody>
                {jobs.slice(0, 15).map((j) => (
                  <tr key={j.id} className="border-b border-slate-100">
                    <td className="py-1.5 font-mono">{j.fileName}</td>
                    <td className="py-1.5">{j.status}</td>
                    <td className="py-1.5">{j.chunksCreated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {evalRuns.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-3 text-base font-bold text-slate-900">Evaluation History</h2>
          <div className="space-y-2 text-xs">
            {evalRuns.slice(0, 5).map((r) => (
              <div key={r.id} className="rounded-lg bg-slate-50 p-3 font-mono">
                {r.createdAt} — Top-5 Recall: {String(r.metrics?.retrieval_top5_recall)} | Eligibility Accuracy:{" "}
                {String(r.metrics?.eligibility_accuracy)} | Lang Accuracy:{" "}
                {String(r.metrics?.language_detection_accuracy)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
