"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type ThemeMode = "light" | "dark";

type ThemeContextValue = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({
  children,
  defaultMode,
  storageKey
}: {
  children: ReactNode;
  defaultMode: ThemeMode;
  storageKey: string;
}) {
  const [mode, setModeState] = useState<ThemeMode>(defaultMode);

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (saved === "light" || saved === "dark") setModeState(saved);
  }, [storageKey]);

  function setMode(next: ThemeMode) {
    setModeState(next);
    window.localStorage.setItem(storageKey, next);
  }

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", mode === "dark");
    root.classList.toggle("light", mode === "light");
  }, [mode]);

  return (
    <ThemeContext.Provider
      value={{ mode, setMode, toggle: () => setMode(mode === "dark" ? "light" : "dark") }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
