"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { SchemeItem, TransparencyReport, apiFetch, checklistPdfUrl, deadlineIcsUrl } from "@/lib/api";
import {
  CHECKED_DOCS_EVENT,
  COMPARE_ADD_EVENT,
  ComparableScheme,
  SHORTLIST_EVENT,
  SavedShortlistItem,
  fromSchemeItem,
  isOfficialGovDomain,
  isSchemeShortlisted,
  loadCheckedDocuments,
  loadShortlist,
  pushShortlistToggleToServer,
  saveCheckedDocuments,
  toggleDocumentChecked,
  toggleShortlistScheme,
} from "@/lib/documents";
import { INDIA_STATES_AND_UTS } from "@/lib/states";
import { NearestOfficeDrawer } from "@/components/NearestOfficeDrawer";
import { DocumentReadinessWidget } from "@/components/DocumentReadinessWidget";
import { SchemeComparisonBarAndModal } from "@/components/SchemeComparisonModal";
import { DeadlineStatusBadge } from "@/components/DeadlineStatusBadge";
import { ReportIssueModal } from "@/components/ReportIssueModal";
import { Bell, Bookmark, CalendarCheck2, CalendarPlus, Columns3, ExternalLink, FileDown, Flag, MapPin, ShieldCheck } from "lucide-react";

interface PageResponse {
  content: SchemeItem[];
  totalElements: number;
  totalPages: number;
  number: number;
}

export default function SchemesPage() {
  const { user, lang } = useAuth();
  const [schemes, setSchemes] = useState<SchemeItem[]>([]);
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState("");
  const [sortBy, setSortBy] = useState<"slug" | "deadline">("slug");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [transparency, setTransparency] = useState<TransparencyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [officeCategory, setOfficeCategory] = useState<{ category: string; title: string } | null>(null);
  const [reportTarget, setReportTarget] = useState<{ slug: string; title: string } | null>(null);

  const [checkedDocs, setCheckedDocs] = useState<string[]>([]);
  const [comparedSchemes, setComparedSchemes] = useState<ComparableScheme[]>([]);
  const [shortlist, setShortlist] = useState<SavedShortlistItem[]>([]);

  useEffect(() => {
    setCheckedDocs(loadCheckedDocuments());
    setShortlist(loadShortlist());
    const syncDocs = () => setCheckedDocs(loadCheckedDocuments());
    const syncShortlist = () => setShortlist(loadShortlist());
    const onAddCompare = (ev: Event) => {
      const detail = (ev as CustomEvent<ComparableScheme>).detail;
      if (!detail) return;
      setComparedSchemes((prev) => {
        if (prev.some((x) => x.schemeId === detail.schemeId)) return prev;
        if (prev.length >= 3) {
          setNotice("You can compare up to 3 schemes side-by-side. Remove one to add another.");
          return prev;
        }
        return [...prev, detail];
      });
    };
    window.addEventListener(CHECKED_DOCS_EVENT, syncDocs);
    window.addEventListener(SHORTLIST_EVENT, syncShortlist);
    window.addEventListener(COMPARE_ADD_EVENT, onAddCompare);
    window.addEventListener("storage", () => {
      syncDocs();
      syncShortlist();
    });
    apiFetch<TransparencyReport>("/api/transparency")
      .then((rep) => setTransparency(rep))
      .catch(() => {});
    return () => {
      window.removeEventListener(CHECKED_DOCS_EVENT, syncDocs);
      window.removeEventListener(SHORTLIST_EVENT, syncShortlist);
      window.removeEventListener(COMPARE_ADD_EVENT, onAddCompare);
    };
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), size: "12", sortBy });
        if (category) params.set("category", category);
        if (level) params.set("level", level);
        if (stateFilter) params.set("state", stateFilter);
        if (urgencyFilter) params.set("urgency", urgencyFilter);
        const data = await apiFetch<PageResponse>(`/api/schemes?${params.toString()}`);
        setSchemes(data.content);
        setTotalPages(Math.max(1, data.totalPages));
        setTotalElements(typeof data.totalElements === "number" ? data.totalElements : data.content.length);
        localStorage.setItem("sahayai_offline_schemes", JSON.stringify(data.content));
      } catch {
        const cached = localStorage.getItem("sahayai_offline_schemes");
        if (cached) {
          setSchemes(JSON.parse(cached));
          setNotice("Showing cached schemes for offline viewing.");
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [category, level, stateFilter, urgencyFilter, sortBy, page]);

  const handleToggleDoc = (docLabel: string, currentlyChecked: boolean) => {
    const updated = toggleDocumentChecked(docLabel, currentlyChecked, checkedDocs);
    setCheckedDocs(updated);
    saveCheckedDocuments(updated);
  };

  const handleToggleShortlist = (item: SchemeItem) => {
    const { next, added } = toggleShortlistScheme(fromSchemeItem(item), shortlist);
    setShortlist(next);
    void pushShortlistToggleToServer(item.id, added);
  };

  const handleToggleCompare = (item: SchemeItem) => {
    setError(null);
    setComparedSchemes((prev) => {
      if (prev.some((x) => x.schemeId === item.id)) {
        return prev.filter((x) => x.schemeId !== item.id);
      }
      if (prev.length >= 3) {
        setNotice("You can compare up to 3 schemes side-by-side. Remove one to add another.");
        return prev;
      }
      return [...prev, fromSchemeItem(item)];
    });
  };

  const handleRemind = async (schemeId: string, name: string) => {
    setError(null);
    setNotice(null);
    if (!user) {
      setError("Use 'Add .ics' directly, or sign in to schedule server email reminders.");
      return;
    }
    try {
      await apiFetch("/api/reminders", {
        method: "POST",
        body: JSON.stringify({ schemeId, remindBeforeDays: 7 }),
      });
      setNotice(`Deadline reminder scheduled for "${name}" (view/cancel on Profile).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not schedule reminder");
    }
  };

  return (
    <div className="space-y-6 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Scheme Catalog</h1>
          <p className="text-sm text-slate-600">
            Browse verified Central, State &amp; UT welfare schemes, check document readiness, and compare up to 3 schemes side-by-side.
          </p>
          {(() => {
            const stateRow = stateFilter && transparency?.stateCoverage?.find((s) => s.state === stateFilter);
            const catalogTotal = transparency?.totalSchemes ?? totalElements;
            return (
              <p data-testid="catalog-coverage-note" className="mt-1 text-xs text-slate-500">
                {stateRow ? (
                  <span>
                    <strong className="text-emerald-700">{stateFilter}</strong>: {stateRow.stateSchemes} state + {stateRow.centralSchemes} central = <strong>{stateRow.totalAccessible} verified schemes</strong> ({totalElements} shown with current filters).{" "}
                  </span>
                ) : (
                  <span>
                    Showing <strong className="text-slate-700">{schemes.length}</strong> of <strong className="text-slate-700">{totalElements || catalogTotal}</strong> matching schemes (<strong>{catalogTotal || 135} verified</strong> across all 36 States &amp; UTs + Central ministries).{" "}
                  </span>
                )}
                <span>
                  Last verified up to 2026-12-12. Note: India’s broader welfare landscape spans thousands of central &amp; state schemes.
                </span>
              </p>
            );
          })()}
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
            <option value="farmer">Farmer &amp; Agriculture</option>
            <option value="student">Student &amp; Scholarships</option>
            <option value="women">Women &amp; Child Welfare</option>
            <option value="senior_citizen">Senior Citizen</option>
            <option value="health">Health &amp; Insurance</option>
            <option value="housing">Housing</option>
            <option value="business">MSME &amp; Business Loans</option>
            <option value="widow">Widow Pension</option>
            <option value="disability">Persons with Disabilities</option>
            <option value="worker">Workers &amp; Unorganized Sector</option>
            <option value="skilling">Skilling &amp; Livelihoods</option>
            <option value="transgender">Transgender Welfare</option>
            <option value="ex_servicemen">Ex-Servicemen</option>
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
            <option value="">All States &amp; UTs</option>
            {INDIA_STATES_AND_UTS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by deadline urgency"
            data-testid="schemes-urgency-filter"
            value={urgencyFilter}
            onChange={(e) => {
              setPage(0);
              setUrgencyFilter(e.target.value);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="">All Deadlines</option>
            <option value="approaching">Approaching (≤ 30 days)</option>
            <option value="upcoming">Upcoming (&gt; 30 days)</option>
            <option value="rolling">Rolling / Open Window</option>
            <option value="past">Past Deadline (Check Renewal)</option>
          </select>

          <select
            aria-label="Sort schemes"
            data-testid="schemes-sort-select"
            value={sortBy}
            onChange={(e) => {
              setPage(0);
              setSortBy(e.target.value as "slug" | "deadline");
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="slug">Sort: A–Z</option>
            <option value="deadline">Sort: Soonest Deadline</option>
          </select>
        </div>
      </div>

      {notice && <div className="rounded-xl bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">{notice}</div>}
      {error && <div className="rounded-xl bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700">{error}</div>}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading schemes...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {schemes.map((s) => {
            const title = s.name?.[lang] || s.name?.en || s.slug;
            const isCompared = comparedSchemes.some((x) => x.schemeId === s.id);
            const shortlisted = isSchemeShortlisted(s.id, shortlist);
            return (
              <div
                key={s.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-emerald-700">
                        {s.category.replaceAll("_", " ")}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                        {s.level}
                        {s.state ? ` · ${s.state}` : " · All India"}
                      </span>
                      {isOfficialGovDomain(s.applyUrl || s.sourceUrl) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                          <ShieldCheck className="h-3 w-3" />
                          .gov.in
                        </span>
                      )}
                      {s.lastVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500 ring-1 ring-slate-200">
                          <CalendarCheck2 className="h-3 w-3 text-emerald-600" />
                          Verified {s.lastVerified}
                        </span>
                      )}
                    </div>
                    <DeadlineStatusBadge deadline={s.deadline} />
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-slate-900">{title}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {s.benefits?.[lang] || s.benefits?.en}
                    </p>
                  </div>

                  <DocumentReadinessWidget
                    schemeId={s.id}
                    requiredDocs={s.documentsRequired}
                    checkedDocs={checkedDocs}
                    onToggleDoc={handleToggleDoc}
                    compact
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid={`shortlist-btn-${s.slug}`}
                      onClick={() => handleToggleShortlist(s)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 transition ${
                        shortlisted
                          ? "bg-amber-100 text-amber-900 ring-amber-300"
                          : "bg-white text-slate-700 ring-slate-300 hover:bg-amber-50 hover:text-amber-900"
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      {shortlisted ? "Shortlisted ✓" : "Shortlist"}
                    </button>
                    <button
                      type="button"
                      data-testid={`compare-btn-${s.slug}`}
                      onClick={() => handleToggleCompare(s)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 transition ${
                        isCompared
                          ? "bg-emerald-600 text-white ring-emerald-600"
                          : "bg-white text-slate-700 ring-slate-300 hover:bg-emerald-50 hover:text-emerald-800"
                      }`}
                    >
                      <Columns3 className="h-3.5 w-3.5" />
                      {isCompared ? "Compared ✓" : "Compare"}
                    </button>
                    <a
                      href={checklistPdfUrl(s.id, checkedDocs, lang)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      Checklist PDF
                    </a>
                    <a
                      href={deadlineIcsUrl(s.id)}
                      download
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-emerald-700"
                    >
                      <CalendarPlus className="h-3.5 w-3.5 text-emerald-600" />
                      Add .ics
                    </a>
                    <button
                      type="button"
                      onClick={() => setOfficeCategory({ category: s.category, title })}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-emerald-700"
                    >
                      <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                      Nearest Office
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemind(s.id, title)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:text-amber-900"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      Remind Me
                    </button>
                    <button
                      type="button"
                      data-testid={`report-scheme-${s.slug}`}
                      onClick={() => setReportTarget({ slug: s.slug, title })}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:text-rose-900"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report Rule
                    </button>
                  </div>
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
            );
          })}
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

      <SchemeComparisonBarAndModal
        selectedSchemes={comparedSchemes}
        checkedDocs={checkedDocs}
        lang={lang}
        onRemoveScheme={(id) =>
          setComparedSchemes((prev) => prev.filter((x) => x.schemeId !== id))
        }
        onClearAll={() => setComparedSchemes([])}
      />

      <NearestOfficeDrawer
        category={officeCategory?.category || null}
        schemeTitle={officeCategory?.title}
        onClose={() => setOfficeCategory(null)}
      />

      <ReportIssueModal
        open={Boolean(reportTarget)}
        schemeSlug={reportTarget?.slug || ""}
        schemeTitle={reportTarget?.title || ""}
        onClose={() => setReportTarget(null)}
      />
    </div>
  );
}
