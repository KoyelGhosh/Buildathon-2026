import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { getDoctorAccountByEmail } from "@/lib/repositories/doctors";
import {
  ensurePatientForGoogleLogin,
  getPatientAccountByEmail
} from "@/lib/repositories/patients";
import { adminLoginEnabled, verifyAdminCredentials } from "@/lib/server/admin-auth";
import { verifyPassword } from "@/lib/server/password-hash";

export const googleAuthConfigured = Boolean(
  process.env.AUTH_GOOGLE_CLIENT_ID && process.env.AUTH_GOOGLE_CLIENT_SECRET
);

const providers = [];

if (googleAuthConfigured) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_CLIENT_ID,
      clientSecret: process.env.AUTH_GOOGLE_CLIENT_SECRET
    })
  );
}

// Patients sign in with the email + password stored on their patient row
// (seeded in patients.csv; Google-created patients can also use Google).
providers.push(
  Credentials({
    id: "patient",
    name: "Patient account",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" }
    },
    async authorize(credentials) {
      const email = typeof credentials?.email === "string" ? credentials.email.trim() : "";
      const password = typeof credentials?.password === "string" ? credentials.password : "";
      if (!email || !password) return null;

      const account = await getPatientAccountByEmail(email);
      if (!account?.passwordHash) return null;
      if (!verifyPassword(password, account.passwordHash)) return null;

      return {
        id: account.patient.id,
        name: account.patient.name,
        email: email.toLowerCase(),
        image: null,
        role: "patient"
      };
    }
  })
);

// v5: doctors are email + password accounts approved by an administrator.
providers.push(
  Credentials({
    id: "doctor",
    name: "Doctor account",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" }
    },
    async authorize(credentials) {
      const email = typeof credentials?.email === "string" ? credentials.email.trim() : "";
      const password = typeof credentials?.password === "string" ? credentials.password : "";
      if (!email || !password) return null;

      const account = await getDoctorAccountByEmail(email);
      if (!account?.passwordHash) return null;
      if (!verifyPassword(password, account.passwordHash)) return null;

      return {
        id: account.doctor.id,
        name: account.doctor.name,
        email: email.toLowerCase(),
        image: null,
        role: "doctor"
      };
    }
  })
);

if (adminLoginEnabled) {
  providers.push(
    Credentials({
      id: "admin",
      name: "Development admin access",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials, request) {
        return verifyAdminCredentials(credentials, request);
      }
    })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  secret:
    process.env.AUTH_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "mycuresync-development-only-secret"
      : undefined),
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async signIn({ user, account }) {
      // Google is the patient sign-in. Resolve the patient row by email,
      // creating it on first sign-in; Google no longer provisions doctors.
      if (account?.provider === "google") {
        if (!user.email) return "/login?error=not-provisioned";
        try {
          await ensurePatientForGoogleLogin({ email: user.email, name: user.name });
        } catch {
          return "/login?error=default";
        }
      }
      return true;
    },
    async jwt({ token, user, account }) {
      if (account?.provider === "google") token.role = "patient";
      if (user) {
        token.email = user.email;
        token.name = user.name;
        token.picture = user.image;
        if (user.role) token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.email = typeof token.email === "string" ? token.email : session.user.email;
        session.user.name = typeof token.name === "string" ? token.name : session.user.name;
        session.user.role = typeof token.role === "string" ? token.role : undefined;
      }
      return session;
    }
  }
});
