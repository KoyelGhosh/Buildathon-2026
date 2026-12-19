import type { ReactNode } from "react";

export type IconName =
  | "menu"
  | "close"
  | "sun"
  | "moon"
  | "logout"
  | "login"
  | "arrow"
  | "shield"
  | "user"
  | "users"
  | "personAdd"
  | "plus"
  | "addCircle"
  | "summary"
  | "alert"
  | "check"
  | "clock"
  | "home"
  | "hospital"
  | "inbox";

export function Icon({
  name,
  size = 18,
  className
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  const paths: Record<IconName, ReactNode> = {
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </>
    ),
    moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />,
    logout: <path d="M15 4h4v16h-4M11 8l-4 4 4 4M7 12h10" />,
    login: (
      <>
        <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" />
        <path d="M3 12h12M11 8l4 4-4 4" />
      </>
    ),
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    shield: <path d="M12 3 5 6v6c0 4.4 3 7.4 7 9 4-1.6 7-4.6 7-9V6l-7-3Z" />,
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 21a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 7M17.5 21a6.5 6.5 0 0 0-2-4.7" />
      </>
    ),
    personAdd: (
      <>
        <circle cx="10" cy="8" r="3.5" />
        <path d="M3.5 20a6.5 6.5 0 0 1 11-4.7M19 8v6M16 11h6" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    addCircle: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v8M8 12h8" />
      </>
    ),
    summary: <path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7" />,
    alert: <path d="M12 3 2 21h20L12 3ZM12 9v5M12 18h.01" />,
    check: <path d="m4 12 5 5L20 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    home: <path d="m5 11 7-6 7 6v8a1 1 0 0 1-1 1h-4v-5h-4v5H6a1 1 0 0 1-1-1v-8Z" />,
    hospital: (
      <>
        <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M3 21h18M12 7v6M9 10h6" />
      </>
    ),
    inbox: (
      <>
        <path d="M3 13h6l1.2 2.4a1 1 0 0 0 .9.6h1.8a1 1 0 0 0 .9-.6L15 13h6" />
        <path d="M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
      </>
    )
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}
