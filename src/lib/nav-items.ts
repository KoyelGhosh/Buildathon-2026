import type { AppConfig } from "@/lib/config/types";

export type NavAudience = "signedOut" | "doctor" | "patient" | "admin";

const AUDIENCE_ITEMS: Record<NavAudience, string[]> = {
  signedOut: ["overview", "login"],
  doctor: ["overview", "patients"],
  admin: ["overview", "patients"],
  patient: ["overview", "patientProfile", "patientDoctors", "patientSummary"]
};

/**
 * Nav visibility by principal: patients only see their own portal, doctors
 * see the read-only patient list, signed-out users only Overview + Login.
 * Kept in a plain module (not a Client Component) so both the client sidebar
 * and the server footer can import it.
 */
export function visibleNavItems(
  items: AppConfig["navigation"]["items"],
  audience: NavAudience
) {
  const allowed = AUDIENCE_ITEMS[audience];
  return items.filter((item) => allowed.includes(item.id));
}
