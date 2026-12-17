"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { AppConfig } from "@/lib/config/types";
import { Icon, type IconName } from "@/components/ui/Icon";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { visibleNavItems, type NavAudience } from "@/lib/nav-items";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { AdminLoginButton } from "@/components/auth/AdminLoginButton";

type NavConfig = AppConfig["navigation"];
type BrandConfig = AppConfig["brand"];
type ThemeConfig = AppConfig["theme"];

export type NavSession = {
  role: NavAudience;
  name: string;
  hospitalName: string | null;
};

const NAV_ICONS: Record<string, IconName> = {
  overview: "home",
  login: "login",
  patients: "users",
  newVisit: "addCircle",
  summary: "summary",
  patientProfile: "user",
  patientRequests: "inbox",
  patientSummary: "summary",
  patientHospitals: "hospital"
};

export function SiteNav({
  nav,
  brand,
  theme,
  session,
  adminLoginEnabled,
  signOutLabel,
  signedOutToast
}: {
  nav: NavConfig;
  brand: BrandConfig;
  theme: ThemeConfig;
  session: NavSession | null;
  adminLoginEnabled: boolean;
  signOutLabel: string;
  signedOutToast: string;
}) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const audience: NavAudience = session?.role ?? "signedOut";
  const chipLabel = session ? session.hospitalName ?? session.name : nav.signedOutLabel;

  useEffect(() => {
    setExpanded(window.localStorage.getItem("carethread_sidebar_expanded") === "true");
  }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle("sidebar-expanded", expanded);
    window.localStorage.setItem("carethread_sidebar_expanded", String(expanded));
  }, [expanded]);

  function isActive(item: NavConfig["items"][number]): boolean {
    if (!item.href) return false;
    return item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  }

  return (
    <div className="site-nav-shell">
      <header className="site-nav">
        <div className="sidebar-top">
          <button
            id="mobileMenuBtn"
            className="icon-btn sidebar-toggle"
            type="button"
            aria-expanded={expanded}
            aria-controls="primaryNavRail"
            aria-label={expanded ? nav.collapseLabel : nav.expandLabel}
            onClick={() => setExpanded((value) => !value)}
          >
            <Icon name="menu" />
          </button>
          <Link href="/" className="brand-anchor" aria-label={`${brand.name} home`}>
            <BrandLogo size={40} className="brand-seal" />
            <span className="brand-meta">
              <span className="brand-name">{brand.name}</span>
              <span className="brand-tag">{brand.tagline}</span>
            </span>
          </Link>
        </div>

        <nav id="primaryNavRail" className="nav-rail" aria-label="Primary navigation">
          {visibleNavItems(nav.items, audience).map((item) => (
            <Link
              key={item.id}
              href={item.href ?? "/"}
              className={`nav-item ${isActive(item) ? "active" : ""}`}
            >
              <Icon name={NAV_ICONS[item.id] ?? "summary"} size={20} className="nav-icon" />
              <span>{item.label}</span>
            </Link>
          ))}
          {audience === "hospital" || audience === "admin" ? (
            <Link
              href="/hospital/doctors"
              className={`nav-item ${pathname.startsWith("/hospital/doctors") ? "active" : ""}`}
            >
              <Icon name="personAdd" size={20} className="nav-icon" />
              <span>{nav.manageDoctorsLabel}</span>
            </Link>
          ) : null}
          {audience === "admin" ? (
            <Link
              href="/admin"
              className={`nav-item ${pathname.startsWith("/admin") ? "active" : ""}`}
            >
              <Icon name="shield" size={20} className="nav-icon" />
              <span>{nav.adminDashboardLabel}</span>
            </Link>
          ) : null}
        </nav>

        <div className="nav-controls">
          <span className="hospital-chip" title={nav.sessionTitle}>
            <span className="pulse-beacon" />
            <span id="sessionHospitalLabel">{chipLabel}</span>
          </span>
          <ThemeToggle
            lightLabel={theme.lightLabel}
            darkLabel={theme.darkLabel}
            toggleLightAria={theme.toggleLightAria}
            toggleDarkAria={theme.toggleDarkAria}
          />
          {adminLoginEnabled && !session ? <AdminLoginButton copy={nav} /> : null}
          {session ? <SignOutButton label={signOutLabel} toastMessage={signedOutToast} /> : null}
        </div>
      </header>
    </div>
  );
}
