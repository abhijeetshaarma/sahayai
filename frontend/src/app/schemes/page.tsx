"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { SchemeItem, apiFetch, checklistPdfUrl } from "@/lib/api";
import { ExternalLink, FileDown } from "lucide-react";

interface PageResponse {
  content: SchemeItem[];
  totalElements: number;
  totalPages: number;
  number: number;
}

export default function SchemesPage() {
  const { lang } = useAuth();
  const [schemes, setSchemes] = useState<SchemeItem[]>([]);
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), size: "12" });
        if (category) params.set("category", category);
        if (level) params.set("level", level);
        if (stateFilter) params.set("state", stateFilter);
        const data = await apiFetch<PageResponse>(`/api/schemes?${params.toString()}`);
        setSchemes(data.content);
        setTotalPages(Math.max(1, data.totalPages));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [category, level, stateFilter, page]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Scheme Directory</h1>
          <p className="text-sm text-slate-600">
            Browse curated Central and Odisha State schemes with deterministic eligibility rules.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={category}
            onChange={(e) => {
              setPage(0);
              setCategory(e.target.value);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="">All Categories</option>
            <option value="farmer">Farmer</option>
            <option value="student">Student</option>
            <option value="women">Women</option>
            <option value="senior_citizen">Senior Citizen</option>
            <option value="health">Health</option>
            <option value="housing">Housing</option>
            <option value="business">Small Business</option>
          </select>

          <select
            value={level}
            onChange={(e) => {
              setPage(0);
              setLevel(e.target.value);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="">All Levels</option>
            <option value="CENTRAL">Central</option>
            <option value="STATE">State</option>
          </select>

          <select
            value={stateFilter}
            onChange={(e) => {
              setPage(0);
              setStateFilter(e.target.value);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="">All States</option>
            <option value="Odisha">Odisha</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading schemes...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {schemes.map((s) => (
            <div
              key={s.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-emerald-700">
                    {s.category}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    {s.level}
                    {s.state ? ` · ${s.state}` : ""}
                  </span>
                </div>

                <h2 className="mt-2 text-base font-bold text-slate-900">
                  {s.name?.[lang] || s.name?.en || s.slug}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {s.benefits?.[lang] || s.benefits?.en}
                </p>

                {s.documentsRequired?.length > 0 && (
                  <div className="mt-3">
                    <div className="text-[11px] font-semibold text-slate-700">Documents:</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {s.documentsRequired.map((doc) => (
                        <span
                          key={doc}
                          className="rounded bg-amber-50 px-2 py-0.5 text-[11px] text-amber-900"
                        >
                          {doc}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <a
                  href={checklistPdfUrl(s.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Checklist PDF
                </a>
                {s.applyUrl && (
                  <a
                    href={s.applyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Official Portal
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-center gap-3 pt-2">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-xs text-slate-600">
          Page {page + 1} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page + 1 >= totalPages}
          onClick={() => setPage((p) => p + 1)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
