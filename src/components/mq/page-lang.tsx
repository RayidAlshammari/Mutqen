"use client";

import { usePathname } from "next/navigation";

/* Pages translated to English so far. Others keep their Arabic content and right-to-left layout
   inside the English header and footer until they are translated. */
const EN_PAGES = [/^\/$/, /^\/services(\/[^/]+)?$/, /^\/freelancers\/[^/]+$/, /^\/how-it-works$/, /^\/terms$/, /^\/privacy$/, /^\/(login|signup|forgot-password|reset-password)$/];

export function PageLang({ lang, children }: { lang: "ar" | "en"; children: React.ReactNode }) {
  const path = usePathname();
  if (lang === "en" && !EN_PAGES.some((r) => r.test(path)))
    return (
      <div dir="rtl" lang="ar">
        {children}
      </div>
    );
  return <>{children}</>;
}
