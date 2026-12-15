"use client";

import { useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";

/**
 * Injects the pre-hydration theme script into the server-rendered document.
 * `useServerInsertedHTML` renders the script outside the React tree, so React
 * does not log its dev "script tag" warning (a raw <script> or next/script in
 * the layout both trigger it under React 19 / Next 16). The callback runs on
 * every server flush, so the ref guard inserts it exactly once.
 */
export function ThemeInitScript({ html }: { html: string }) {
  const inserted = useRef(false);

  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: html }} />;
  });

  return null;
}
