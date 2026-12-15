import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { ensureDoctorForGoogleLogin } from "@/lib/repositories/doctors";
import { adminLoginEnabled, verifyAdminCredentials } from "@/lib/server/admin-auth";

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
      ? "carethread-development-only-secret"
      : undefined),
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        if (!user.email) return "/login?error=not-provisioned";
        try {
          await ensureDoctorForGoogleLogin({ email: user.email, name: user.name });
        } catch {
          return "/login?error=default";
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.email = user.email;
        token.name = user.name;
        token.picture = user.image;
        token.role = user.role;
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
