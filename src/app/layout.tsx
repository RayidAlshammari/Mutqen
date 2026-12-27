import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { PageLang } from "@/components/mq/page-lang";
import { SVG_DEFS } from "@/components/mq/marks";
import { SITE } from "@/lib/constants";
import { getPrefs } from "@/lib/prefs";
import { SAKKAL_READY } from "@/lib/fonts";

export const metadata: Metadata = {
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: "منصة تربط الأفراد والشركات بمستقلين سعوديين متمكنين من الذكاء الاصطناعي في المحتوى والميديا والبرمجة.",
};

// viewport-fit=cover so iPhone Safari reports the notch height (env(safe-area-inset-top)) and the top bar sits below it.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { lang, theme } = await getPrefs();
  return (
    <html lang={lang} dir={lang === "en" ? "ltr" : "rtl"} data-theme={theme} suppressHydrationWarning>
      <head>
        {/* Designer's final HTML styles (03_Website/2_Developer_Files), scoped under .mq */}
        <link rel="stylesheet" href="/site/css/mq.css" />
        <link rel="stylesheet" href="/site/css/mq-pages.css" />
        <link rel="stylesheet" href="/site/css/mq-mobile.css" />
        {SAKKAL_READY && <link rel="stylesheet" href="/site/css/mq-ar.css" />}
      </head>
      <body className="min-h-screen">
        <div aria-hidden style={{ position: "absolute", width: 0, height: 0 }} dangerouslySetInnerHTML={{ __html: SVG_DEFS }} />
        <div className="mq mq-chrome">
          <SiteHeader />
        </div>
        <main id="main" tabIndex={-1}>
          <PageLang lang={lang}>{children}</PageLang>
        </main>
        <div className="mq mq-chrome">
          <SiteFooter />
        </div>
        {/* gsap + ScrollTrigger + the designer's engine.js and home.js (built by scripts/site/build.sh) */}
        <Script src="/site/js/site.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
