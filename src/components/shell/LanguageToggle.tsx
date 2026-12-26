"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AppConfig } from "@/lib/config/types";
import { LANG_COOKIE, type SiteLang } from "@/lib/lang";

type LanguageCopy = AppConfig["common"]["language"];

export function LanguageToggle({
  initialLang,
  copy
}: {
  initialLang: SiteLang;
  copy: LanguageCopy;
}) {
  const router = useRouter();
  const [lang, setLang] = useState<SiteLang>(initialLang);

  useEffect(() => {
    setLang(initialLang);
  }, [initialLang]);

  function choose(next: SiteLang) {
    if (next === lang) return;
    setLang(next);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    router.refresh();
  }

  const switchLabel = lang === "bn" ? copy.switchToEnglish : copy.switchToBengali;

  return (
    <div
      className="lang-toggle"
      role="group"
      aria-label={copy.label}
      title={switchLabel}
      data-lang={lang}
    >
      <button
        type="button"
        className={`lang-btn${lang === "en" ? " is-active" : ""}`}
        aria-pressed={lang === "en"}
        onClick={() => choose("en")}
      >
        {copy.enShort}
      </button>
      <button
        type="button"
        className={`lang-btn${lang === "bn" ? " is-active" : ""}`}
        aria-pressed={lang === "bn"}
        lang="bn"
        onClick={() => choose("bn")}
      >
        {copy.bnShort}
      </button>
    </div>
  );
}
