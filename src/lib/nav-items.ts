import type { AppConfig } from "@/lib/config/types";

/**
 * Nav visibility by auth state: signed-in users never see the Login item;
 * signed-out users only see Overview + Login (everything else needs a session).
 * Kept in a plain module (not a Client Component) so both the client sidebar
 * and the server footer can import it.
 */
export function visibleNavItems(
  items: AppConfig["navigation"]["items"],
  signedIn: boolean
) {
  return items.filter((item) =>
    signedIn ? item.id !== "login" : item.id === "overview" || item.id === "login"
  );
}
