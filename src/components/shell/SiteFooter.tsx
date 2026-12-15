import Link from "next/link";
import type { AppConfig } from "@/lib/config/types";
import { visibleNavItems, type NavAudience } from "@/lib/nav-items";

export function SiteFooter({
  footer,
  nav,
  audience
}: {
  footer: AppConfig["footer"];
  nav: AppConfig["navigation"];
  audience: NavAudience;
}) {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <strong>{footer.copy}</strong>
          <div style={{ marginTop: "0.25rem", fontSize: "0.8125rem" }}>{footer.disclaimer}</div>
        </div>
        <nav className="footer-links" aria-label={footer.linksTitle}>
          {visibleNavItems(nav.items, audience).map((item) => (
            <Link key={item.id} href={item.href ?? "/patients"}>
              {item.index} · {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
