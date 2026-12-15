/**
 * Accounts against a real (in-memory) database with every migration applied:
 * retired sample accounts stay locked and out of sight, and the password reset
 * email carries a working link that only the account's owner can use once.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq, like } from "drizzle-orm";

process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL;
process.env.BETTER_AUTH_URL = "https://mutqen.test";
process.env.BETTER_AUTH_SECRET = "unit-only-secret-not-used-anywhere-000000";
process.env.RESEND_API_KEY = "re_test";
process.env.EMAIL_FROM = "متقن <no-reply@mutqen.test>";

vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined, set: () => {} }) }));

type Sent = { to: string; subject: string; text: string };
const sent: Sent[] = [];
const realFetch = globalThis.fetch;

let db: typeof import("@/db").db;
let schema: typeof import("@/db").schema;
let auth: typeof import("@/lib/auth").auth;
let queries: typeof import("@/lib/queries");

async function signUp(email: string, password = "password123") {
  const res = await auth.api.signUpEmail({ body: { name: "اختبار", email, password } });
  return res.user.id;
}

async function canSignIn(email: string, password: string) {
  try {
    await auth.api.signInEmail({ body: { email, password } });
    return true;
  } catch {
    return false;
  }
}

async function resetToken() {
  const rows = await db.select().from(schema.verification).where(like(schema.verification.identifier, "reset-password:%"));
  const latest = rows.sort((a, b) => +b.createdAt - +a.createdAt)[0];
  return latest?.identifier.slice("reset-password:".length);
}

beforeAll(async () => {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).startsWith("https://api.resend.com/")) {
      sent.push(JSON.parse(String(init?.body)));
      return new Response("{}", { status: 200 });
    }
    return realFetch(input, init);
  }) as typeof fetch;
  ({ db, schema } = await import("@/db"));
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  await migrate(db as never, { migrationsFolder: "./drizzle" });
  ({ auth } = await import("@/lib/auth"));
  queries = await import("@/lib/queries");
}, 60_000);

afterAll(() => {
  globalThis.fetch = realFetch;
});

describe("archived sample accounts", () => {
  it("cannot sign in, and disappear from the catalog and admin figures, without being deleted", async () => {
    const sellerId = await signUp("old-seller@mutqen.demo");
    await signUp("live-seller@example.sa");
    await db.update(schema.user).set({ role: "seller" }).where(eq(schema.user.id, sellerId));
    await db.insert(schema.sellerProfile).values({ userId: sellerId, displayName: "حساب تجريبي", headline: "عرض", status: "approved", categories: ["content"] });
    await db.insert(schema.service).values({
      id: "svc_demo",
      sellerId,
      category: "content",
      title: "خدمة تجريبية",
      description: "عرض",
      packages: [{ tier: "basic", name: "أساسية", price: 100, deliveryDays: 2, revisions: 1, features: [] }],
      minPrice: 100,
      minDeliveryDays: 2,
    });
    expect((await queries.listServices()).map((s) => s.id)).toContain("svc_demo");
    const before = await queries.platformStats();

    // The same statements as drizzle/0005_archive_sample_data.sql.
    await db.update(schema.user).set({ archivedAt: new Date() }).where(like(schema.user.email, "%@mutqen.demo"));
    await db.update(schema.service).set({ active: false }).where(eq(schema.service.sellerId, sellerId));

    expect(await canSignIn("old-seller@mutqen.demo", "password123")).toBe(false);
    expect(await canSignIn("live-seller@example.sa", "password123")).toBe(true);
    expect((await queries.listServices()).map((s) => s.id)).not.toContain("svc_demo");
    expect(await queries.getSeller(sellerId)).toBeNull();
    expect((await queries.getService("svc_demo"))?.service.active).toBe(false);
    expect((await queries.platformStats()).users).toBe(before.users - 1);
    // Kept for later: the row and its service are still there.
    const [kept] = await db.select().from(schema.user).where(eq(schema.user.id, sellerId));
    expect(kept.archivedAt).not.toBeNull();
    expect(await db.select().from(schema.service).where(eq(schema.service.id, "svc_demo"))).toHaveLength(1);
  });

  it("get no password reset email", async () => {
    sent.length = 0;
    await auth.api.requestPasswordReset({ body: { email: "old-seller@mutqen.demo" } });
    expect(sent).toHaveLength(0);
  });
});

describe("password reset by email", () => {
  it("sends one link to the owner, which sets the new password once and signs out other sessions", async () => {
    const email = "client@example.sa";
    const userId = await signUp(email, "old-password-1");
    sent.length = 0;

    await auth.api.requestPasswordReset({ body: { email } });
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe(email);
    const token = await resetToken();
    expect(token).toBeTruthy();
    expect(sent[0].text).toContain(`https://mutqen.test/reset-password?token=${encodeURIComponent(token!)}`);

    const oldSessions = (await db.select().from(schema.session).where(eq(schema.session.userId, userId))).map((x) => x.id);
    expect(oldSessions.length).toBeGreaterThan(0);
    await auth.api.resetPassword({ body: { token: token!, newPassword: "new-password-2" } });
    const left = (await db.select().from(schema.session).where(eq(schema.session.userId, userId))).map((x) => x.id);
    expect(left.filter((id) => oldSessions.includes(id))).toHaveLength(0);
    expect(await canSignIn(email, "old-password-1")).toBe(false);
    expect(await canSignIn(email, "new-password-2")).toBe(true);
    await expect(auth.api.resetPassword({ body: { token: token!, newPassword: "third-password-3" } })).rejects.toThrow();
  });

  it("answers the same for an unknown address and sends nothing", async () => {
    sent.length = 0;
    await auth.api.requestPasswordReset({ body: { email: "nobody@example.sa" } });
    expect(sent).toHaveLength(0);
  });
});
