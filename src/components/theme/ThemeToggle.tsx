"use client";

import { Icon } from "@/components/ui/Icon";
import { useTheme } from "@/components/theme/ThemeProvider";

export function ThemeToggle({
  lightLabel,
  darkLabel,
  toggleLightAria,
  toggleDarkAria
}: {
  lightLabel: string;
  darkLabel: string;
  toggleLightAria: string;
  toggleDarkAria: string;
}) {
  const { mode, toggle } = useTheme();
  const isDark = mode === "dark";
  return (
    <button
      id="themeToggle"
      className="icon-btn"
      type="button"
      onClick={toggle}
      aria-label={isDark ? toggleLightAria : toggleDarkAria}
    >
      <span id="themeIcon" style={{ display: "inline-flex" }}>
        <Icon name={isDark ? "sun" : "moon"} />
      </span>
      <span id="themeLabel">{isDark ? lightLabel : darkLabel}</span>
    </button>
  );
}
