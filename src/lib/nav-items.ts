import type { AppConfig } from "@/lib/config/types";

export type NavAudience = "signedOut" | "hospital" | "patient" | "admin";

const AUDIENCE_ITEMS: Record<NavAudience, string[]> = {
  signedOut: ["overview", "login"],
  hospital: ["overview", "patients", "newVisit", "summary"],
  admin: ["overview", "patients", "newVisit", "summary"],
  patient: ["overview", "patientProfile", "patientRequests", "patientSummary", "patientHospitals"]
};

/**
 * Nav visibility by principal: patients only see their own portal, hospitals
 * see the clinical screens, signed-out users only Overview + Login. Kept in a
 * plain module (not a Client Component) so both the client sidebar and the
 * server footer can import it.
 */
export function visibleNavItems(
  items: AppConfig["navigation"]["items"],
  audience: NavAudience
) {
  const allowed = AUDIENCE_ITEMS[audience];
  return items.filter((item) => allowed.includes(item.id));
}
