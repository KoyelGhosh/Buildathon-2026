import Link from "next/link";
import type { AppConfig } from "@/lib/config/types";

export function SiteFooter({
  footer,
  nav
}: {
  footer: AppConfig["footer"];
  nav: AppConfig["navigation"];
}) {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <strong>{footer.copy}</strong>
          <div style={{ marginTop: "0.25rem", fontSize: "0.8125rem" }}>{footer.disclaimer}</div>
        </div>
        <nav className="footer-links" aria-label={footer.linksTitle}>
          {nav.items.map((item) => (
            <Link key={item.id} href={item.href ?? "/patients"}>
              {item.index} · {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
