"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";
export type FontScaleStep = "sm" | "md" | "lg";

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (next: ThemeMode) => void;
  fontScale: FontScaleStep;
  decreaseFont: () => void;
  increaseFont: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
  fontScale: "md",
  decreaseFont: () => {},
  increaseFont: () => {},
});

const FONT_PX_MAP: Record<FontScaleStep, string> = {
  sm: "14px",
  md: "16px",
  lg: "18px",
};

function applyThemeToDocument(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = mode;
  if (mode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

function applyFontScaleToDocument(scale: FontScaleStep) {
  if (typeof document === "undefined") return;
  document.documentElement.style.fontSize = FONT_PX_MAP[scale];
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [fontScale, setFontScaleState] = useState<FontScaleStep>("md");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sahayai-theme");
      if (saved === "light" || saved === "dark") {
        setThemeState(saved);
        applyThemeToDocument(saved);
      } else {
        const prefersDark =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches;
        const resolved: ThemeMode = prefersDark ? "dark" : "light";
        setThemeState(resolved);
        applyThemeToDocument(resolved);
      }
      const savedFont = localStorage.getItem("sahayai-font-scale") as FontScaleStep | null;
      if (savedFont === "sm" || savedFont === "md" || savedFont === "lg") {
        setFontScaleState(savedFont);
        applyFontScaleToDocument(savedFont);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    applyThemeToDocument(next);
    try {
      localStorage.setItem("sahayai-theme", next);
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  const setScale = (next: FontScaleStep) => {
    setFontScaleState(next);
    applyFontScaleToDocument(next);
    try {
      localStorage.setItem("sahayai-font-scale", next);
    } catch {
      // ignore
    }
  };

  const decreaseFont = () => {
    setScale(fontScale === "lg" ? "md" : "sm");
  };

  const increaseFont = () => {
    setScale(fontScale === "sm" ? "md" : "lg");
  };

  return (
    <ThemeContext.Provider
      value={{ theme, toggleTheme, setTheme, fontScale, decreaseFont, increaseFont }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
