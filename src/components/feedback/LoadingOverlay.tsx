"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { LifeLine } from "react-loading-indicators";

const MIN_VISIBLE_MS = 350;
const NAVIGATION_TIMEOUT_MS = 10000;
const SILENT_HEADER = "x-carethread-silent";

export function LoadingOverlay({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const pendingRef = useRef(0);
  const shownAtRef = useRef(0);
  const hideTimerRef = useRef<number | null>(null);
  const navigationRef = useRef(false);
  const navigationTimerRef = useRef<number | null>(null);

  const begin = useCallback(() => {
    pendingRef.current += 1;
    if (pendingRef.current === 1) {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      shownAtRef.current = performance.now();
      setVisible(true);
    }
  }, []);

  const end = useCallback(() => {
    pendingRef.current = Math.max(0, pendingRef.current - 1);
    if (pendingRef.current > 0) return;
    const elapsed = performance.now() - shownAtRef.current;
    const wait = Math.max(0, MIN_VISIBLE_MS - elapsed);
    hideTimerRef.current = window.setTimeout(() => {
      if (pendingRef.current === 0) setVisible(false);
    }, wait);
  }, []);

  const endNavigation = useCallback(() => {
    if (!navigationRef.current) return;
    navigationRef.current = false;
    if (navigationTimerRef.current !== null) {
      window.clearTimeout(navigationTimerRef.current);
      navigationTimerRef.current = null;
    }
    end();
  }, [end]);

  useEffect(() => {
    endNavigation();
  }, [pathname, endNavigation]);

  useEffect(() => {
    const originalFetch = window.fetch;

    window.fetch = async (input, init) => {
      const request = input instanceof Request ? input : null;
      const rawUrl =
        typeof input === "string" ? input : input instanceof URL ? input.href : request?.url;
      if (!rawUrl) return originalFetch(input, init);

      let url: URL;
      try {
        url = new URL(rawUrl, window.location.href);
      } catch {
        return originalFetch(input, init);
      }
      if (url.origin !== window.location.origin) return originalFetch(input, init);

      const headers = new Headers(init?.headers ?? request?.headers);
      if (headers.get(SILENT_HEADER) === "1") return originalFetch(input, init);

      const isApi = url.pathname.startsWith("/api/");
      const isRsc = headers.get("rsc") === "1" || url.searchParams.has("_rsc");
      const isPrefetch =
        headers.get("next-router-prefetch") === "1" ||
        headers.get("next-router-segment-prefetch") === "1" ||
        headers.get("purpose") === "prefetch" ||
        Boolean(headers.get("sec-purpose")?.toLowerCase().includes("prefetch"));
      if (!isApi && !(isRsc && !isPrefetch)) return originalFetch(input, init);

      begin();
      try {
        return await originalFetch.call(window, input, init);
      } finally {
        end();
      }
    };

    function handleDocumentClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const element = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(element instanceof HTMLAnchorElement)) return;
      if (element.hasAttribute("download")) return;
      if (element.target && element.target !== "_self") return;

      let url: URL;
      try {
        url = new URL(element.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;
      if (navigationRef.current) return;

      navigationRef.current = true;
      begin();
      navigationTimerRef.current = window.setTimeout(
        endNavigation,
        NAVIGATION_TIMEOUT_MS
      );
    }

    document.addEventListener("click", handleDocumentClick);
    return () => {
      window.fetch = originalFetch;
      document.removeEventListener("click", handleDocumentClick);
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
      if (navigationTimerRef.current !== null) {
        window.clearTimeout(navigationTimerRef.current);
      }
    };
  }, [begin, end, endNavigation]);

  return (
    <>
      {children}
      {visible ? (
        <div
          className="app-loading-overlay"
          role="status"
          aria-live="polite"
          aria-label="Loading"
          aria-busy="true"
        >
          <div className="app-loading-indicator">
            <LifeLine color="#32cd32" size="medium" text="" textColor="" />
          </div>
        </div>
      ) : null}
    </>
  );
}
