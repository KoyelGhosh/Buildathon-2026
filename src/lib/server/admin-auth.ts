import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { getDoctors } from "@/lib/repositories/doctors";
import { verifyPassword } from "@/lib/server/password-hash";

const adminPasswordSecret =
  process.env.ADMIN_PASSWORD?.trim() || process.env.ADMIN_PASSWORD_HASH?.trim() || "";

export const adminLoginEnabled =
  process.env.NODE_ENV !== "production" &&
  process.env.ADMIN_LOGIN_ENABLED === "true" &&
  Boolean(process.env.ADMIN_USERNAME?.trim()) &&
  Boolean(adminPasswordSecret);

type AttemptState = {
  count: number;
  firstAt: number;
  lockedUntil: number;
};

type GlobalAttempts = typeof globalThis & {
  __mycuresyncAdminAttempts?: Map<string, AttemptState>;
};

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 5 * 60 * 1000;
const LOCK_MS = 5 * 60 * 1000;

function attemptsMap(): Map<string, AttemptState> {
  const globalStore = globalThis as GlobalAttempts;
  if (!globalStore.__mycuresyncAdminAttempts) {
    globalStore.__mycuresyncAdminAttempts = new Map();
  }
  return globalStore.__mycuresyncAdminAttempts;
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function digestEqual(left: string, right: string): boolean {
  return timingSafeEqual(digest(left), digest(right));
}

function attemptKey(username: string, request?: Request): string {
  const forwardedFor = request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwardedFor || request?.headers.get("x-real-ip") || "local";
  return `${ip}:${username.trim().toLowerCase()}`;
}

function isLocked(key: string): boolean {
  const state = attemptsMap().get(key);
  if (!state) return false;
  const now = Date.now();
  if (state.lockedUntil > now) return true;
  if (now - state.firstAt > WINDOW_MS) attemptsMap().delete(key);
  return false;
}

function recordFailure(key: string): void {
  const now = Date.now();
  const state = attemptsMap().get(key);
  if (!state || now - state.firstAt > WINDOW_MS) {
    attemptsMap().set(key, { count: 1, firstAt: now, lockedUntil: 0 });
    return;
  }
  state.count += 1;
  if (state.count >= MAX_ATTEMPTS) state.lockedUntil = now + LOCK_MS;
}

export async function verifyAdminCredentials(
  credentials: Partial<Record<"username" | "password", unknown>> | null,
  request?: Request
) {
  if (!adminLoginEnabled) return null;

  const username = typeof credentials?.username === "string" ? credentials.username.trim() : "";
  const password = typeof credentials?.password === "string" ? credentials.password : "";
  if (!username || !password) return null;

  const key = attemptKey(username, request);
  if (isLocked(key)) return null;

  const expectedUsername = process.env.ADMIN_USERNAME?.trim() ?? "";
  const usernameOk = digestEqual(username, expectedUsername);
  // ADMIN_PASSWORD may be a plain dev password, or a scrypt$... hash if set.
  const passwordOk = usernameOk
    ? adminPasswordSecret.startsWith("scrypt$")
      ? verifyPassword(password, adminPasswordSecret)
      : digestEqual(password, adminPasswordSecret)
    : false;

  if (!usernameOk || !passwordOk) {
    recordFailure(key);
    return null;
  }

  attemptsMap().delete(key);
  const doctor = (await getDoctors())[0];

  // Dev-only convenience: sign in as the primary doctor in the database so
  // existing hospital/consent flows keep working, while marking the session as admin.
  // Zero-data bootstrap: with no doctor rows yet there is nobody to impersonate,
  // so sign in as a synthetic admin identity instead (hospital approvals work;
  // doctor-scoped clinical actions stay unavailable until a doctor exists).
  if (!doctor) {
    return {
      id: "admin",
      name: "Administrator",
      email: "admin@mycuresync.local",
      image: null,
      role: "admin"
    };
  }

  return {
    id: doctor.id,
    name: "Administrator",
    email: doctor.email,
    image: null,
    role: "admin"
  };
}
