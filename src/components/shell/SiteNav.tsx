"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig } from "@/lib/config/types";
import { Icon } from "@/components/ui/Icon";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { AdminLoginButton } from "@/components/auth/AdminLoginButton";

type NavConfig = AppConfig["navigation"];
type BrandConfig = AppConfig["brand"];
type ThemeConfig = AppConfig["theme"];

function patientHref(template: string, patientId: string | null): string {
  return patientId ? template.replace("{id}", patientId) : "/patients";
}

export function SiteNav({
  nav,
  brand,
  theme,
  doctor,
  isAdmin,
  adminLoginEnabled,
  signOutLabel,
  signedOutToast,
  selectPatientMessage
}: {
  nav: NavConfig;
  brand: BrandConfig;
  theme: ThemeConfig;
  doctor: { name: string; hospitalName: string } | null;
  isAdmin: boolean;
  adminLoginEnabled: boolean;
  signOutLabel: string;
  signedOutToast: string;
  selectPatientMessage: string;
}) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<string | null>(null);

  useEffect(() => {
    setExpanded(window.localStorage.getItem("carethread_sidebar_expanded") === "true");
    setSelectedPatient(window.localStorage.getItem("carethread_patient"));
  }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle("sidebar-expanded", expanded);
    window.localStorage.setItem("carethread_sidebar_expanded", String(expanded));
  }, [expanded]);

  function isActive(item: NavConfig["items"][number]): boolean {
    if (item.href) {
      return item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
    }
    if (item.id === "patientDetail") return /^\/patients\/[^/]+$/.test(pathname);
    if (item.id === "newVisit") return pathname.endsWith("/visit");
    if (item.id === "summary") return pathname.endsWith("/summary");
    return false;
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
          {nav.items.map((item) => {
            const scoped = Boolean(item.patientScoped && item.hrefTemplate);
            const href = scoped
              ? patientHref(item.hrefTemplate as string, selectedPatient)
              : item.href ?? "/";
            return (
              <Link
                key={item.id}
                href={href}
                className={`nav-item ${isActive(item) ? "active" : ""}`}
                onClick={() => {
                  if (scoped && !selectedPatient) toast.info(selectPatientMessage);
                }}
              >
                <span className="nav-idx">{item.index}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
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
