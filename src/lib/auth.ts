import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/db";
import { sendEmail } from "./notify";
import { hit } from "./rate-limit";

export const auth = betterAuth({
  appName: "متقن",
  baseURL: process.env.BETTER_AUTH_URL,
  // Both addresses stay valid while the site moves to its own domain.
  trustedOrigins: [
    "https://mutqen.cc.cd",
    "https://mutqen-launch.vercel.app",
    ...(process.env.TRUSTED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean),
  ],
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
    resetPasswordTokenExpiresIn: 60 * 30,
    revokeSessionsOnPasswordReset: true,
    // The link opens our own page, which submits the token with the new password.
    // Retired accounts get no reset link: they cannot sign in, and their addresses are not real inboxes.
    sendResetPassword: async ({ user, token }) => {
      const [u] = await db.select({ archivedAt: schema.user.archivedAt }).from(schema.user).where(eq(schema.user.id, user.id)).limit(1);
      if (!u || u.archivedAt) return;
      await sendEmail(user.email, "إعادة تعيين كلمة المرور", "طلبت إعادة تعيين كلمة المرور. الرابط صالح لمدة 30 دقيقة. إذا ما طلبتها، تجاهل هذي الرسالة.", `/reset-password?token=${encodeURIComponent(token)}`);
    },
  },
  user: {
    additionalFields: {
      // never accepted from the client; set server-side only
      role: { type: "string", defaultValue: "buyer", input: false },
      phone: { type: "string", required: false, input: false },
      phoneVerified: { type: "boolean", defaultValue: false, input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14,
  },
  // Retired accounts (archived_at set) cannot start a session.
  databaseHooks: {
    session: {
      create: {
        before: async (s) => {
          const [u] = await db.select({ archivedAt: schema.user.archivedAt }).from(schema.user).where(eq(schema.user.id, s.userId)).limit(1);
          if (u?.archivedAt) throw new APIError("FORBIDDEN", { message: "Account archived" });
        },
      },
    },
  },
  // Limits for calls that reach /api/auth directly. Stored in Postgres, because an
  // in-memory counter resets on every serverless instance and would not limit anything.
  rateLimit: {
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 900, max: 10 },
      "/sign-up/email": { window: 3600, max: 20 },
      "/request-password-reset": { window: 3600, max: 5 },
      "/forget-password": { window: 3600, max: 5 },
      "/reset-password": { window: 900, max: 10 },
    },
    customStorage: {
      consume: async (key, rule) => {
        const r = await hit(`auth:${key}`, rule.max, rule.window);
        return { allowed: r.ok, retryAfter: r.ok ? null : rule.window };
      },
    },
  },
  // nextCookies must be the last plugin so server actions can set auth cookies
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
