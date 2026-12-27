"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/* Behaviour of the designer's header (js/app.js: chrome, sheet, drop, theme and language toggles),
   wired to Next.js routing. Theme and language are kept in cookies so the server renders them. */

type MQApi = { lights(): void; repaint(): void; home(): () => void; tick(): void };
declare global {
  interface Window {
    MQ?: MQApi;
  }
}

/** Run once the designer's scripts (public/site/js/site.js) are ready. */
export function whenMQ(f: (mq: MQApi) => void) {
  if (window.MQ) {
    f(window.MQ);
    return () => {};
  }
  const on = () => window.MQ && f(window.MQ);
  window.addEventListener("mq:ready", on, { once: true });
  return () => window.removeEventListener("mq:ready", on);
}

const YEAR = 60 * 60 * 24 * 365;
const setPref = (k: string, v: string) => {
  document.cookie = `${k}=${v}; path=/; max-age=${YEAR}; samesite=lax`;
};
const swap = (f: () => void) => {
  const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (matchMedia("(prefers-reduced-motion:reduce)").matches || !d.startViewTransition) f();
  else d.startViewTransition(f);
};

export function ChromeClient() {
  const router = useRouter();
  const path = usePathname();
  const search = useSearchParams();

  // One-time wiring: buttons, scroll, links, the request box.
  useEffect(() => {
    const ac = new AbortController();
    const o = { signal: ac.signal };
    const HT = document.documentElement;
    const $ = (s: string) => document.querySelector<HTMLElement>(s);
    const top = $("#top")!;
    const bar = () => top.classList.toggle("sc", scrollY > 60 || HT.classList.contains("inner"));
    const sheet = (v: boolean) => {
      const s = $("#sheet");
      if (!s) return;
      s.hidden = !v;
      $("#menu")?.setAttribute("aria-expanded", String(v));
      top.classList.toggle("open", v);
      document.body.style.overflow = v ? "hidden" : "";
    };
    const drop = (v: boolean) => {
      const d = $("#drop");
      if (!d) return;
      d.hidden = !v;
      $("#ava")?.setAttribute("aria-expanded", String(v));
    };
    addEventListener("scroll", bar, { passive: true, signal: ac.signal });
    bar();
    $("#menu")?.addEventListener("click", () => sheet(Boolean($("#sheet")?.hidden)), o);
    addEventListener("keydown", (e) => e.key === "Escape" && (drop(false), sheet(false)), o);
    addEventListener("resize", () => innerWidth > 900 && !$("#sheet")?.hidden && sheet(false), o);
    $("#theme")?.addEventListener(
      "click",
      () =>
        swap(() => {
          const t = HT.dataset.theme === "dark" ? "light" : "dark";
          HT.dataset.theme = t;
          setPref("mq_theme", t);
          const en = HT.lang === "en";
          $("#theme")?.setAttribute("aria-label", t === "dark" ? (en ? "Light mode" : "الوضع الفاتح") : en ? "Dark mode" : "الوضع الداكن");
          window.MQ?.repaint();
        }),
      o,
    );
    $("#lang")?.addEventListener(
      "click",
      () => {
        setPref("mq_lang", HT.lang === "en" ? "ar" : "en");
        location.reload();
      },
      o,
    );
    document.addEventListener(
      "click",
      (e) => {
        const t = e.target as HTMLElement;
        if (!t.closest("#acct")) drop(false);
        if (t.closest("#ava")) drop(Boolean($("#drop")?.hidden));
        const a = t.closest<HTMLAnchorElement>("a[href^='/']");
        if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (a.target || a.hasAttribute("download") || a.closest("[data-native-links]")) return;
        e.preventDefault();
        sheet(false);
        drop(false);
        router.push(a.getAttribute("href")!);
      },
      o,
    );
    window.addEventListener("mq:go", (e) => router.push((e as CustomEvent<string>).detail), o);
    const stop = whenMQ((mq) => mq.tick());
    return () => {
      ac.abort();
      stop();
    };
  }, [router]);

  // Per page: header state, current link, moving backgrounds.
  useEffect(() => {
    const HT = document.documentElement;
    HT.classList.toggle("inner", path !== "/");
    // A link in the menu sheet or the account menu has navigated: close them.
    const sh = document.querySelector<HTMLElement>("#sheet");
    if (sh && !sh.hidden) {
      sh.hidden = true;
      document.querySelector("#menu")?.setAttribute("aria-expanded", "false");
      document.querySelector("#top")?.classList.remove("open");
      document.body.style.overflow = "";
    }
    const dr = document.querySelector<HTMLElement>("#drop");
    if (dr) dr.hidden = true;
    document.querySelector("#top")?.classList.toggle("sc", scrollY > 60 || path !== "/");
    const here = path + (search.toString() ? `?${search}` : "");
    document.querySelectorAll<HTMLAnchorElement>("[data-nav]").forEach((a) => {
      const h = a.dataset.nav!;
      if (h === here || (h === "/brief" && path.startsWith("/brief"))) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    let raf = 0;
    const stop = whenMQ((mq) => {
      raf = requestAnimationFrame(() => mq.lights());
    });
    return () => {
      cancelAnimationFrame(raf);
      stop();
    };
  }, [path, search]);

  return null;
}
