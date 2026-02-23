import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export const THEME = {
  dark: {
    name: "dark",
    bg: "#0f0f0f",
    panel: "#141414",
    panel2: "#101010",
    border: "#222",
    text: "#fff",
    muted: "rgba(255,255,255,0.72)",
    soft: "rgba(255,255,255,0.06)",
    p1: "#8b5cf6",
    p2: "#6d28d9",
    grad: "linear-gradient(135deg,#8b5cf6,#6d28d9)",
    glow:
      "radial-gradient(900px 520px at 20% 10%, rgba(139,92,246,0.24), transparent 60%), radial-gradient(900px 520px at 85% 10%, rgba(109,40,217,0.22), transparent 55%)",
  },
  light: {
    name: "light",
    bg: "#f7f7fb",
    panel: "#ffffff",
    panel2: "#fbfbff",
    border: "#e7e7ee",
    text: "#111111",
    muted: "rgba(17,17,17,0.70)",
    soft: "rgba(17,17,17,0.05)",
    p1: "#7c3aed",
    p2: "#5b21b6",
    grad: "linear-gradient(135deg,#7c3aed,#5b21b6)",
    glow:
      "radial-gradient(900px 520px at 20% 10%, rgba(124,58,237,0.18), transparent 60%), radial-gradient(900px 520px at 85% 10%, rgba(91,33,182,0.16), transparent 55%)",
  },
};

const ThemeCtx = createContext(null);

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(() => localStorage.getItem("homefit_theme") || "dark");

  useEffect(() => {
    localStorage.setItem("homefit_theme", mode);

    // Optional: helps native form elements look right
    document.documentElement.style.colorScheme = mode;
    document.body.style.background = THEME[mode].bg;
  }, [mode]);

  const value = useMemo(
    () => ({
      mode,
      setMode,
      toggle: () => setMode((m) => (m === "dark" ? "light" : "dark")),
      t: THEME[mode],
    }),
    [mode]
  );

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function useTheme() {
  const v = useContext(ThemeCtx);
  if (!v) throw new Error("useTheme must be used inside ThemeProvider");
  return v;
}
