"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { LANG_LABELS, Lang, UI_TEXT } from "@/lib/i18n";
import { Globe, LogOut, ShieldCheck } from "lucide-react";

export function Navbar() {
  const { user, lang, setLang, logout } = useAuth();
  const pathname = usePathname();
  const t = UI_TEXT[lang];

  const navLinks = [
    { href: "/", label: t.navChat },
    { href: "/schemes", label: t.navSchemes },
    { href: "/offices", label: t.navOffices },
    { href: "/profile", label: t.navProfile },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-amber-200/70 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-sm font-bold text-white shadow-sm">
              S
            </span>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">{t.brand}</span>
              <p className="hidden text-[11px] text-slate-500 sm:block">{t.tagline}</p>
            </div>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  pathname === item.href
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {item.label}
              </Link>
            ))}
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  pathname === "/admin"
                    ? "bg-amber-50 text-amber-800"
                    : "text-amber-700 hover:bg-amber-50"
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                {t.navAdmin}
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
            <Globe className="h-3.5 w-3.5 text-slate-500" />
            {(["en", "hi", "or"] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`rounded px-2 py-0.5 text-xs font-medium transition ${
                  lang === code
                    ? "bg-emerald-600 text-white"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                {LANG_LABELS[code]}
              </button>
            ))}
          </div>

          {user ? (
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.navLogout}</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {t.navLogin}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
