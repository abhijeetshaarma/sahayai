"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { AuthResponse, UserSummary, clearAuthSession, saveAuthSession } from "@/lib/api";
import { Lang } from "@/lib/i18n";
import { LANGUAGE_CODE_SET } from "@/lib/languages";

interface AuthContextValue {
  user: UserSummary | null;
  lang: Lang;
  setLang: (l: Lang) => void;
  setAuth: (resp: AuthResponse) => void;
  logout: () => void;
  ready: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  lang: "en",
  setLang: () => {},
  setAuth: () => {},
  logout: () => {},
  ready: false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [lang, setLangState] = useState<Lang>("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const syncAuthFromStorage = () => {
      try {
        const rawUser = localStorage.getItem("sahayai_user");
        const accessToken = localStorage.getItem("sahayai_access_token");
        if (rawUser && accessToken) {
          let validToken = true;
          const parts = accessToken.split(".");
          if (parts.length === 3) {
            try {
              const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
              if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) {
                validToken = false;
              }
            } catch {
              // ignore malformed base64 and rely on backend validation
            }
          }
          if (validToken) {
            setUser(JSON.parse(rawUser));
          } else {
            clearAuthSession();
            setUser(null);
          }
        } else {
          if (rawUser && !accessToken) {
            clearAuthSession();
          }
          setUser(null);
        }
        const savedLang = localStorage.getItem("sahayai_lang") as Lang | null;
        if (savedLang && LANGUAGE_CODE_SET.has(savedLang)) {
          setLangState(savedLang);
        }
      } catch {
        clearAuthSession();
        setUser(null);
      } finally {
        setReady(true);
      }
    };
    syncAuthFromStorage();
    window.addEventListener("storage", syncAuthFromStorage);
    return () => window.removeEventListener("storage", syncAuthFromStorage);
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("sahayai_lang", l);
  };

  const setAuth = (resp: AuthResponse) => {
    saveAuthSession(resp);
    setUser(resp.user);
    if (resp.user.preferredLang) {
      setLang(resp.user.preferredLang);
    }
  };

  const logout = () => {
    clearAuthSession();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, lang, setLang, setAuth, logout, ready }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
