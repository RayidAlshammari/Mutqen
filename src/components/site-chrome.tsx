import Link from "next/link";
import { Suspense } from "react";
import { and, count, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/session";
import { getPrefs, pick } from "@/lib/prefs";
import { signOutAction } from "@/app/actions/auth";
import { CATEGORIES, CATEGORY_KEYS, DEMO_MODE } from "@/lib/constants";
import { supportWhatsApp } from "@/lib/utils";
import { ICON, LOGO_TICK_D, LOGO_WORD_D, THEME_ICON } from "./mq/marks";
import { ChromeClient } from "./mq/chrome-client";

/* Header, menu sheet and footer from the designer's final HTML (index.html .top, #sheet, footer.fr).
   Data and actions stay the app's own: session, notifications, role menus, sign-out. */

export const CAT_EN: Record<string, string> = { content: "Content", media: "Media", code: "Code" };

export function MqLogo({ word = "#f3f7ff" }: { word?: string }) {
  return (
    <svg viewBox="-182 -711 2287 980" role="img" aria-label="متقن">
      <path fill={word} d={LOGO_WORD_D} />
      <path className="tick" fill="url(#tg)" d={LOGO_TICK_D} />
    </svg>
  );
}

const html = (s: string) => ({ __html: s });

export async function SiteHeader() {
  const [user, { lang, theme }] = await Promise.all([getCurrentUser(), getPrefs()]);
  const T = pick(lang);
  const [{ n: unread }] = user
    ? await db
        .select({ n: count() })
        .from(schema.notification)
        .where(and(eq(schema.notification.userId, user.id), isNull(schema.notification.readAt)))
    : [{ n: 0 }];
  const links: [string, string][] = [
    ...CATEGORY_KEYS.map((c) => [`/services?category=${c}`, T(CATEGORIES[c].label, CAT_EN[c])] as [string, string]),
    user?.role === "seller" ? ["/seller/services", T("خدماتي", "My services")] : ["/brief", T("اطلب خدمة", "Request a service")],
    ["/how-it-works", T("كيف يعمل", "How it works")],
  ];
  const nav = links.map(([h, n]) => (
    <Link key={h} href={h} data-nav={h}>
      {n}
    </Link>
  ));
  const initials = user
    ? user.name
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join(" ")
    : "";
  const menu: [string, string][] = !user
    ? []
    : user.role === "admin"
      ? [
          ["/admin", T("لوحة الإدارة", "Admin")],
          ["/admin/orders", T("كل الطلبات", "All orders")],
          ["/admin/managed", T("الطلبات المُدارة", "Managed requests")],
          ["/admin/freelancers", T("المستقلون", "Freelancers")],
          ["/admin/payouts", T("التحويلات المستحقة", "Payouts due")],
        ]
      : [
          ["/dashboard", T("لوحة التحكم", "Dashboard")],
          ["/dashboard/orders", user.role === "seller" ? T("الطلبات", "Orders") : T("طلباتي", "My requests")],
          ...(user.role === "seller"
            ? ([
                ["/seller/services", T("خدماتي", "My services")],
                ["/seller/profile", T("ملفي كمستقل", "My freelancer profile")],
              ] as [string, string][])
            : []),
        ];
  const n = Number(unread);
  return (
    <>
      {DEMO_MODE && (
        <p className="mq-demo">
          {T("بيئة تجربة: الحسابات والطلبات المعروضة بيانات عرض، والدفع في وضع الاختبار.", "Demo environment: sample accounts and orders, payments in test mode.")}
        </p>
      )}
      <header className="top sc" id="top">
        <Link className="logo" href="/" aria-label={T("متقن، الرئيسية", "Mutqen, home")}>
          <MqLogo />
        </Link>
        <nav id="nav" aria-label={T("الأقسام", "Sections")}>
          {nav}
        </nav>
        <div className="rt0">
          <button type="button" className="ib" id="lang" aria-label={T("English", "العربية")}>
            {T("EN", "ع")}
          </button>
          <button type="button" className="ib" id="theme" aria-label={theme === "dark" ? T("الوضع الفاتح", "Light mode") : T("الوضع الداكن", "Dark mode")} dangerouslySetInnerHTML={html(THEME_ICON)} />
          <span id="acct">
            {user ? (
              <>
                <Link href="/notifications" className="ib nt" aria-label={n ? T(`الإشعارات: ${n} جديد`, `Notifications: ${n} new`) : T("الإشعارات", "Notifications")}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0" />
                  </svg>
                  {n > 0 && <span className="nb">{Math.min(n, 99)}</span>}
                </Link>
                <button type="button" className="ava" id="ava" aria-expanded="false" aria-haspopup="true" aria-label={user.name}>
                  <span className="av">{initials}</span>
                </button>
                <div className="drop" id="drop" hidden>
                  <b>{user.name}</b>
                  <span>{user.email}</span>
                  {menu.map(([h, t]) => (
                    <Link key={h} href={h}>
                      {t}
                    </Link>
                  ))}
                  <Link href="/dashboard/settings">{T("الإعدادات", "Settings")}</Link>
                  <form action={signOutAction}>
                    <button type="submit">{T("تسجيل الخروج", "Log out")}</button>
                  </form>
                </div>
              </>
            ) : (
              <>
                <Link className="lgn" href="/login">
                  {T("دخول", "Log in")}
                </Link>
                <Link className="btn" href="/signup">
                  {T("ابدأ الآن", "Get started")}
                </Link>
              </>
            )}
          </span>
          <button type="button" className="ib mb" id="menu" aria-expanded="false" aria-label={T("القائمة", "Menu")}>
            <i></i>
            <i></i>
          </button>
        </div>
      </header>
      <div className="sheet" id="sheet" hidden>
        <nav>{nav}</nav>
        <div className="shb">
          {user ? (
            <Link className="btn" href={user.role === "admin" ? "/admin" : "/dashboard"}>
              {user.role === "admin" ? T("لوحة الإدارة", "Admin") : T("لوحة التحكم", "Dashboard")}
            </Link>
          ) : (
            <>
              <Link className="btn" href="/signup">
                {T("ابدأ الآن", "Get started")}
              </Link>
              <Link className="gh" href="/login">
                {T("دخول", "Log in")}
              </Link>
            </>
          )}
        </div>
      </div>
      <Suspense fallback={null}>
        <ChromeClient />
      </Suspense>
    </>
  );
}

export async function SiteFooter() {
  const { lang } = await getPrefs();
  const T = pick(lang);
  const wa = supportWhatsApp("السلام عليكم، عندي سؤال عن متقن");
  return (
    <footer className="fr">
      <canvas data-gl="6"></canvas>
      <div id="foot">
        <div className="ft2">
          <div className="fq">
            <Link href="/" aria-label={T("متقن", "Mutqen")}>
              <MqLogo />
            </Link>
            <p>
              {T(
                "منصة سعودية تربط الأفراد والشركات بمستقلين متحقق من تمكنهم في أدوات الذكاء الاصطناعي، لإنجاز مهام المحتوى والميديا والبرمجة بسرعة وجودة.",
                "A Saudi platform that connects people and companies with freelancers proven in AI tools, to get content, media and code done fast and well.",
              )}
            </p>
          </div>
          <nav aria-label={T("التصنيفات", "Categories")}>
            <h3>{T("التصنيفـات", "Categories")}</h3>
            <ul>
              {CATEGORY_KEYS.map((k) => (
                <li key={k}>
                  <Link href={`/services?category=${k}`}>{T(CATEGORIES[k].label, CAT_EN[k])}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label={T("متقن", "Mutqen")}>
            <h3>{lang === "en" ? "Mutqen" : <em>متقن</em>}</h3>
            <ul>
              <li>
                <Link href="/how-it-works">{T("كيف يعمل", "How it works")}</Link>
              </li>
              <li>
                <Link href="/brief">{T("اطلب خدمة", "Request a service")}</Link>
              </li>
              <li>
                <Link href="/signup?as=seller">{T("انضم كمستقل", "Join as a freelancer")}</Link>
              </li>
            </ul>
          </nav>
          {wa && (
            <a className="wa" href={wa} target="_blank" rel="noopener noreferrer">
              <span className="wi" dangerouslySetInnerHTML={html(ICON.wa)} />
              <span>
                <b>{T("كلّم فريق متقن", "Talk to the Mutqen team")}</b>
                <small>{T("واتساب", "WhatsApp")}</small>
              </span>
            </a>
          )}
        </div>
        <div className="fb">
          <span>
            © {new Date().getFullYear()} {T("متقن", "Mutqen")}
          </span>
          <Link href="/terms">{T("الشروط وسياسة الاستخدام", "Terms of use")}</Link>
          <Link href="/privacy">{T("الخصوصية", "Privacy")}</Link>
          <span className="fh">
            <span className="wi" dangerouslySetInnerHTML={html(ICON.lk)} />
            {T("المبلغ محجوز لدى متقن حتى تعتمد التسليم.", "Mutqen holds your money until you approve the delivery.")}
          </span>
        </div>
      </div>
    </footer>
  );
}
