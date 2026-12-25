import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import * as SecureStore from "expo-secure-store";

export type ThemeMode = "light" | "dark";

export interface MobileThemeTokens {
  mode: ThemeMode;
  bg: string;
  surface: string;
  surfaceCard: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  spam: string;
  safe: string;
  cardRadius: number;
  controlRadius: number;
}

const LIGHT_TOKENS: MobileThemeTokens = {
  mode: "light",
  bg: "#edf7f2",
  surface: "#e5eeea",
  surfaceCard: "#f7fcf9",
  border: "#cfd8d3",
  text: "#000000",
  textSecondary: "#383838",
  textMuted: "#515151",
  accent: "#0e7a5f",
  accentText: "#fcfcfd",
  spam: "#c8303a",
  safe: "#0e7a5f",
  cardRadius: 16,
  controlRadius: 9999
};

const DARK_TOKENS: MobileThemeTokens = {
  mode: "dark",
  bg: "#0a0a0c",
  surface: "#121315",
  surfaceCard: "#16161a",
  border: "#222325",
  text: "#faf8f9",
  textSecondary: "#e5e5e4",
  textMuted: "#d6d6d5",
  accent: "#c8303a",
  accentText: "#fcfcfd",
  spam: "#c8303a",
  safe: "#22c55e",
  cardRadius: 16,
  controlRadius: 9999
};

const STORAGE_KEY = "truthcall_theme";

interface ThemeContextValue {
  theme: MobileThemeTokens;
  mode: ThemeMode;
  setMode: (next: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: LIGHT_TOKENS,
  mode: "light",
  setMode: () => {}
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("light");

  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(STORAGE_KEY)
      .then((saved) => {
        if (active && (saved === "light" || saved === "dark")) {
          setModeState(saved);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function setMode(next: ThemeMode) {
    setModeState(next);
    SecureStore.setItemAsync(STORAGE_KEY, next).catch(() => {});
  }

  return (
    <ThemeContext.Provider
      value={{
        theme: mode === "dark" ? DARK_TOKENS : LIGHT_TOKENS,
        mode,
        setMode
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
