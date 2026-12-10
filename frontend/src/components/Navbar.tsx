"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { getUiText } from "@/lib/i18n";
import { ALL_LANGUAGES, getLanguageMeta } from "@/lib/languages";
import {
  CHECKED_DOCS_EVENT,
  OPEN_SHORTLIST_EVENT,
  SHORTLIST_EVENT,
  SavedShortlistItem,
  clearShortlist,
  clearShortlistOnServer,
  loadCheckedDocuments,
  loadShortlist,
  pushShortlistToggleToServer,
  removeShortlistScheme,
  saveCheckedDocuments,
  syncShortlistWithServer,
  toggleDocumentChecked,
} from "@/lib/documents";
import { SavedShortlistDrawer } from "@/components/SavedShortlistDrawer";
import {
  BookOpen,
  Bookmark,
  ChevronDown,
  Globe,
  LogOut,
  MapPin,
  MessageSquare,
  Moon,
  Scale,
  ShieldCheck,
  Sun,
  UserCheck,
} from "lucide-react";

export function Navbar() {
  const { user, lang, setLang, logout } = useAuth();
  const { theme, toggleTheme, fontScale, decreaseFont, increaseFont } = useTheme();
  const pathname = usePathname();
  const t = getUiText(lang);
  const activeLangMeta = getLanguageMeta(lang);

  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [langQuery, setLangQuery] = useState("");
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [shortlist, setShortlist] = useState<SavedShortlistItem[]>([]);
  const [checkedDocs, setCheckedDocs] = useState<string[]>([]);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShortlist(loadShortlist());
    setCheckedDocs(loadCheckedDocuments());
    const syncLists = () => {
      setShortlist(loadShortlist());
      setCheckedDocs(loadCheckedDocuments());
    };
    const openShortlist = () => setShortlistOpen(true);
    window.addEventListener(SHORTLIST_EVENT, syncLists);
    window.addEventListener(CHECKED_DOCS_EVENT, syncLists);
    window.addEventListener(OPEN_SHORTLIST_EVENT, openShortlist);
    window.addEventListener("storage", syncLists);
    return () => {
      window.removeEventListener(SHORTLIST_EVENT, syncLists);
      window.removeEventListener(CHECKED_DOCS_EVENT, syncLists);
      window.removeEventListener(OPEN_SHORTLIST_EVENT, openShortlist);
      window.removeEventListener("storage", syncLists);
    };
  }, []);

  useEffect(() => {
    if (user) {
      void syncShortlistWithServer().then(setShortlist);
    }
  }, [user]);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const filteredLanguages = ALL_LANGUAGES.filter((item) => {
    const q = langQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.englishName.toLowerCase().includes(q) ||
      item.nativeName.toLowerCase().includes(q) ||
      item.code.toLowerCase().includes(q) ||
      item.script.toLowerCase().includes(q)
    );
  });

  const navLinks = [
    { href: "/", label: t.navChat },
    { href: "/schemes", label: t.navSchemes },
    { href: "/offices", label: t.navOffices },
    { href: "/how-we-decided", label: "How We Decided" },
    { href: "/profile", label: t.navProfile },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-amber-200/70 bg-white/95 backdrop-blur">
        <div className="border-b border-slate-100 bg-slate-50/90 px-4 py-1 text-center text-[11px] font-medium text-slate-600">
          <span className="font-semibold text-slate-700">{t.notGovtPortal}</span>
          {" · "}
          <span>AI extracts profile, deterministic rules verify, official portals confirm.</span>
        </div>

        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex shrink-0 items-center gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-sm font-bold text-white shadow-sm">
                S
              </span>
              <div>
                <span className="text-lg font-bold tracking-tight text-slate-900">{t.brand}</span>
                <p className="hidden text-[11px] text-slate-500 lg:block">{t.tagline}</p>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Primary Navigation">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    pathname === item.href
                      ? "bg-emerald-50 font-semibold text-emerald-800"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              {user?.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    pathname === "/admin"
                      ? "bg-amber-50 text-amber-800"
                      : "text-amber-700 hover:bg-amber-50"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {t.navAdmin}
                </Link>
              )}
            </nav>
          </div>

          <div ref={dropdownRef} className="relative flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              data-testid="navbar-shortlist-btn"
              onClick={() => setShortlistOpen(true)}
              aria-label={`Open saved scheme shortlist (${shortlist.length} saved)`}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                shortlist.length > 0
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Shortlist</span>
              <span
                data-testid="navbar-shortlist-count"
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  shortlist.length > 0
                    ? "bg-emerald-700 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {shortlist.length}
              </span>
            </button>

            <div
              data-testid="font-scale-controls"
              className="hidden items-center overflow-hidden rounded-lg border border-slate-200 bg-white sm:inline-flex"
              role="group"
              aria-label="Adjust font size"
            >
              <button
                type="button"
                onClick={decreaseFont}
                disabled={fontScale === "sm"}
                aria-label="Decrease text size"
                title="Decrease text size"
                className="min-h-[34px] px-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                A-
              </button>
              <span className="h-4 w-px bg-slate-200" />
              <button
                type="button"
                onClick={increaseFont}
                disabled={fontScale === "lg"}
                aria-label="Increase text size"
                title="Increase text size"
                className="min-h-[34px] px-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              data-testid="theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>

            <button
              type="button"
              data-testid="unified-language-selector"
              aria-expanded={langMenuOpen}
              aria-label="Select language from 23 Languages (22 Scheduled + EN)"
              onClick={() => setLangMenuOpen((o) => !o)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-50/40"
              title="23 Languages (22 Scheduled + EN)"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-600" />
              <span>{activeLangMeta.nativeName}</span>
              <span className="hidden rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 sm:inline">
                23
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {langMenuOpen && (
              <div className="absolute right-0 top-11 z-50 w-76 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                  <span>23 Languages (22 Scheduled + EN)</span>
                  <button
                    type="button"
                    onClick={() => setLangMenuOpen(false)}
                    className="rounded px-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    ✕
                  </button>
                </div>
                <input
                  type="text"
                  value={langQuery}
                  onChange={(e) => setLangQuery(e.target.value)}
                  placeholder="Search language or script..."
                  className="mb-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-500"
                />
                <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
                  {filteredLanguages.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setLang(item.code);
                        setLangMenuOpen(false);
                        setLangQuery("");
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                        lang === item.code
                          ? "bg-emerald-50 font-semibold text-emerald-900 ring-1 ring-emerald-200"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span>
                        {item.nativeName}{" "}
                        <span className="text-slate-500">({item.englishName})</span>
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                        {item.code}
                      </span>
                    </button>
                  ))}
                  {filteredLanguages.length === 0 && (
                    <div className="py-3 text-center text-xs text-slate-400">
                      No matching language
                    </div>
                  )}
                </div>
              </div>
            )}

            {user ? (
              <button
                type="button"
                onClick={logout}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.navLogout}</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[36px] items-center rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#047857] dark:bg-[#10b981] dark:text-slate-950"
              >
                {t.navLogin}
              </Link>
            )}
          </div>
        </div>

        <SavedShortlistDrawer
          open={shortlistOpen}
          items={shortlist}
          checkedDocs={checkedDocs}
          lang={lang}
          authenticated={Boolean(user)}
          onToggleDoc={(docLabel, currentlyChecked) => {
            const next = toggleDocumentChecked(docLabel, currentlyChecked, checkedDocs);
            setCheckedDocs(next);
            saveCheckedDocuments(next);
          }}
          onRemove={(schemeId) => {
            setShortlist((prev) => removeShortlistScheme(schemeId, prev));
            void pushShortlistToggleToServer(schemeId, false);
          }}
          onClear={() => {
            setShortlist(clearShortlist());
            void clearShortlistOnServer();
          }}
          onClose={() => setShortlistOpen(false)}
        />
      </header>

      {/* Mobile bottom thumb-friendly navigation bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 py-1.5 backdrop-blur md:hidden"
      >
        <Link
          href="/"
          className={`flex min-h-[44px] flex-col items-center justify-center px-2 text-[10px] font-medium ${
            pathname === "/" ? "text-emerald-700" : "text-slate-600"
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          <span>{t.navChat}</span>
        </Link>
        <Link
          href="/schemes"
          className={`flex min-h-[44px] flex-col items-center justify-center px-2 text-[10px] font-medium ${
            pathname === "/schemes" ? "text-emerald-700" : "text-slate-600"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>{t.navSchemes}</span>
        </Link>
        <Link
          href="/how-we-decided"
          className={`flex min-h-[44px] flex-col items-center justify-center px-2 text-[10px] font-medium ${
            pathname === "/how-we-decided" ? "text-emerald-700" : "text-slate-600"
          }`}
        >
          <Scale className="h-4 w-4" />
          <span>Rules</span>
        </Link>
        <Link
          href="/offices"
          className={`flex min-h-[44px] flex-col items-center justify-center px-2 text-[10px] font-medium ${
            pathname === "/offices" ? "text-emerald-700" : "text-slate-600"
          }`}
        >
          <MapPin className="h-4 w-4" />
          <span>{t.navOffices}</span>
        </Link>
        <Link
          href="/profile"
          className={`flex min-h-[44px] flex-col items-center justify-center px-2 text-[10px] font-medium ${
            pathname === "/profile" ? "text-emerald-700" : "text-slate-600"
          }`}
        >
          <UserCheck className="h-4 w-4" />
          <span>{t.navProfile}</span>
        </Link>
      </nav>
    </>
  );
}
