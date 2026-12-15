"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { AppConfig } from "@/lib/config/types";
import { Icon } from "@/components/ui/Icon";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { visibleNavItems } from "@/lib/nav-items";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { AdminLoginButton } from "@/components/auth/AdminLoginButton";

type NavConfig = AppConfig["navigation"];
type BrandConfig = AppConfig["brand"];
type ThemeConfig = AppConfig["theme"];

export function SiteNav({
  nav,
  brand,
  theme,
  doctor,
  isAdmin,
  adminLoginEnabled,
  signOutLabel,
  signedOutToast
}: {
  nav: NavConfig;
  brand: BrandConfig;
  theme: ThemeConfig;
  doctor: { name: string; hospitalName: string } | null;
  isAdmin: boolean;
  adminLoginEnabled: boolean;
  signOutLabel: string;
  signedOutToast: string;
}) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);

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
          {visibleNavItems(nav.items, Boolean(doctor)).map((item) => (
            <Link
              key={item.id}
              href={item.href ?? "/"}
              className={`nav-item ${isActive(item) ? "active" : ""}`}
            >
              <span className="nav-idx">{item.index}</span>
              <span>{item.label}</span>
            </Link>
          ))}
          {doctor ? (
            <Link
              href="/hospital/doctors"
              className={`nav-item ${pathname.startsWith("/hospital/doctors") ? "active" : ""}`}
            >
              <span className="nav-idx">{nav.manageDoctorsIndex}</span>
              <span>{nav.manageDoctorsLabel}</span>
            </Link>
          ) : null}
          {isAdmin ? (
            <Link
              href="/admin"
              className={`nav-item ${pathname.startsWith("/admin") ? "active" : ""}`}
            >
              <span className="nav-idx">{nav.adminDashboardIndex}</span>
              <span>{nav.adminDashboardLabel}</span>
            </Link>
          ) : null}
        </nav>

        <div className="nav-controls">
          <span className="hospital-chip" title={nav.sessionTitle}>
            <span className="pulse-beacon" />
            <span id="sessionHospitalLabel">
              {doctor ? doctor.hospitalName : nav.signedOutLabel}
            </span>
          </span>
          <ThemeToggle
            lightLabel={theme.lightLabel}
            darkLabel={theme.darkLabel}
            toggleLightAria={theme.toggleLightAria}
            toggleDarkAria={theme.toggleDarkAria}
          />
          {adminLoginEnabled && !doctor ? <AdminLoginButton copy={nav} /> : null}
          {doctor ? <SignOutButton label={signOutLabel} toastMessage={signedOutToast} /> : null}
        </div>
      </header>
    </div>
  );
}
