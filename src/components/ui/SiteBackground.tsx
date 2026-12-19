"use client";

import { useEffect, useState } from "react";
import Antigravity from "./Antigravity";

const PALETTES = {
  light: ["#1D4ED8", "#DC2626", "#B45309"],
  dark: ["#2C64ED", "#F84240", "#FFD200"]
};

export function SiteBackground() {
  const [mode, setMode] = useState<"light" | "dark">("light");

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setMode(root.classList.contains("dark") ? "dark" : "light");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return (
    <Antigravity
      colors={PALETTES[mode]}
      colorMode="flow"
      count={1000}
      magnetRadius={18}
      ringRadius={16}
      particleSize={1}
      autoAnimate
      clickRipple
      colorSpeed={0.05}
      particleShape="capsule"
      particleVariance={0.3}
      fieldMode="repel"
      fieldStrength={10}
      waveAmplitude={1}
      waveCount={3}
      waveSpeed={0.4}
      rotationSpeed={0}
      pulseSpeed={3}
      depthFactor={0.25}
      ambient={0.12}
      lerpSpeed={0.05}
      clickBurst={false}
      interactive
      intro
      lightMode={mode === "light"}
      className="site-backdrop"
    />
  );
}
