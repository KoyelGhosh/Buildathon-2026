import type { CSSProperties, ReactNode } from "react";

export function Badge({
  children,
  variant = "default",
  className = "",
  style
}: {
  children: ReactNode;
  variant?: "default" | "primary" | "danger" | "warning" | "success";
  className?: string;
  style?: CSSProperties;
}) {
  const tone = variant === "default" ? "" : `badge-${variant}`;
  return (
    <span className={`badge ${tone} ${className}`.trim()} style={style}>
      {children}
    </span>
  );
}

export function Card({
  children,
  className = "",
  hover = false,
  scroll
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  scroll?: "zoom-in" | "zoom-out" | "fade-up";
}) {
  return (
    <div
      className={`card ${hover ? "card-hover" : ""} ${className}`.trim()}
      data-scroll={scroll}
    >
      {children}
    </div>
  );
}

export function AlertBox({
  variant = "neutral",
  title,
  children
}: {
  variant?: "neutral" | "danger" | "warning" | "success";
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className={`alert-box ${variant}`}>
      <div>
        {title ? <div style={{ fontWeight: 700, fontSize: "1rem" }}>{title}</div> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Terminal({
  children,
  className = ""
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`terminal ${className}`.trim()}>{children}</div>;
}

export function PageHeader({
  badge,
  badgeVariant = "primary",
  title,
  emphasis,
  subtitle,
  actions
}: {
  badge?: string;
  badgeVariant?: "default" | "primary" | "danger" | "warning" | "success";
  title: ReactNode;
  emphasis?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="page-header" data-scroll="zoom-in">
      <div>
        {badge ? (
          <span className={`badge badge-${badgeVariant}`} style={{ marginBottom: "0.4rem" }}>
            {badge}
          </span>
        ) : null}
        <h1 className="page-title">
          {title}
          {emphasis ? (
            <>
              {" "}
              <span className="editorial-serif">{emphasis}</span>
            </>
          ) : null}
        </h1>
        {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="inline-actions">{actions}</div> : null}
    </div>
  );
}

export function Field({
  label,
  required,
  error,
  action,
  children
}: {
  label: string;
  required?: boolean;
  error?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="form-group">
      <div className={action ? "field-inline" : undefined}>
        <label className="label">
          {label}
          {required ? " *" : ""}
        </label>
        {action}
      </div>
      {children}
      {error ? <span className="form-error">{error}</span> : null}
    </div>
  );
}

export function Switch({
  checked,
  onToggle,
  ariaLabel,
  disabled
}: {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      className="switch-btn"
      onClick={onToggle}
      disabled={disabled}
    >
      <span className="switch-thumb" />
    </button>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty-state">{children}</div>;
}
