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
    try {
      const rawUser = localStorage.getItem("sahayai_user");
      if (rawUser) {
        setUser(JSON.parse(rawUser));
      }
      const savedLang = localStorage.getItem("sahayai_lang") as Lang | null;
      if (savedLang && LANGUAGE_CODE_SET.has(savedLang)) {
        setLangState(savedLang);
      }
    } catch {
      clearAuthSession();
    } finally {
      setReady(true);
    }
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
