"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { whenMQ } from "./chrome-client";

/* An inner page from the designer's final HTML (js/app.js pServices, pService, pFree, pHow, pLegal).
   The server renders the markup; this mounts it, starts the moving backgrounds (canvas[data-gl]) and wires
   the same behaviours as the designer's init(): filters, package tabs, how-it-works timeline and fee
   calculator, and the legal table of contents. Internal links navigate without a full reload. */
export function MqPage({ html, data }: { html: string; data?: unknown }) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = ref.current!;
    const $ = <E extends Element = HTMLElement>(s: string) => root.querySelector<E & HTMLElement>(s);
    const $$ = <E extends Element = HTMLElement>(s: string) => [...root.querySelectorAll<E & HTMLElement>(s)];
    const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
    const off: (() => void)[] = [];
    const on = (el: EventTarget | null, ev: string, f: EventListener, o?: AddEventListenerOptions) => {
      if (!el) return;
      el.addEventListener(ev, f, o);
      off.push(() => el.removeEventListener(ev, f));
    };

    off.push(whenMQ((mq) => mq.lights()));

    /* links inside the page use the app router */
    on(root, "click", (e) => {
      const a = (e.target as HTMLElement).closest("a");
      const me = e as MouseEvent;
      if (!a || me.metaKey || me.ctrlKey || me.shiftKey || a.target === "_blank") return;
      const h = a.getAttribute("href");
      if (!h || !h.startsWith("/") || h.startsWith("//")) return;
      e.preventDefault();
      router.push(h);
    });

    /* services: search, filters and sort on the cards in the page (pServices.init) */
    const grid = $("#grid");
    if (grid && data && typeof data === "object" && "svc" in data) {
      const D = data as {
        svc: { id: string; text: string; tools: string[]; price: number; days: number; o: number; r: number; n: number }[];
        cnt: [string, string, string, string];
      };
      const f = { q: $<HTMLInputElement>("#fq")!, t: $<HTMLSelectElement>("#ft")!, b: $<HTMLSelectElement>("#fb")!, d: $<HTMLSelectElement>("#fd")!, o: $<HTMLSelectElement>("#fo")! };
      const cards = new Map($$("#grid [data-svc]").map((c) => [c.dataset.svc!, c]));
      const ask = $("#grid .askc");
      const empty = $("#empt");
      const draw = () => {
        const w = f.q.value.trim().toLowerCase();
        const L = D.svc
          .filter(
            (s) =>
              (!w || s.text.includes(w)) &&
              (!f.t.value || s.tools.includes(f.t.value)) &&
              (!f.b.value || s.price <= +f.b.value) &&
              (!f.d.value || s.days <= +f.d.value),
          )
          .sort((a, b) => ({ o: b.o - a.o, r: b.r - a.r, a: a.price - b.price, d: b.price - a.price, n: b.n - a.n })[f.o.value as "o"] ?? 0);
        cards.forEach((c) => (c.hidden = true));
        L.forEach((s) => {
          const c = cards.get(s.id);
          if (c) {
            c.hidden = false;
            grid.insertBefore(c, ask);
          }
        });
        const n = L.length;
        $("#cnt")!.textContent = n === 0 ? D.cnt[0] : n === 1 ? D.cnt[1] : n === 2 ? D.cnt[2] : D.cnt[3].replace("#", n.toLocaleString("en-US"));
        const any = Boolean(w || f.t.value || f.b.value || f.d.value);
        $("#fx")!.hidden = !any;
        if (ask) ask.hidden = n === 0;
        if (empty) {
          empty.hidden = n > 0;
          const c = $("[data-do=clr]");
          if (c) c.hidden = !any;
        }
        whenMQ((mq) => mq.lights());
      };
      const clr = () => {
        f.q.value = f.t.value = f.b.value = f.d.value = "";
        draw();
      };
      Object.values(f).forEach((e) => on(e, "input", draw));
      on($("#fx"), "click", clr);
      on(root, "click", (e) => (e.target as HTMLElement).closest("[data-do=clr]") && clr());
      on($("#fbt"), "click", (e) => {
        const o = $("#flt")!.classList.toggle("open");
        (e.currentTarget as HTMLElement).setAttribute("aria-expanded", String(o));
      });
      draw();
    }

    /* service: package tabs (pService.init) */
    const seg = $$(".pk .seg button");
    if (seg.length) {
      const packs = $$(".pk [data-pack]");
      seg.forEach((b) =>
        on(b, "click", () => {
          seg.forEach((x) => x.setAttribute("aria-selected", String(x === b)));
          packs.forEach((p) => (p.hidden = p.dataset.pack !== b.dataset.t));
        }),
      );
    }

    /* how it works: timeline, clients/freelancers switch, fee calculator (pHow.init) */
    const tl = $("#tl");
    if (tl) {
      const line = () => {
        const r = tl.getBoundingClientRect(),
          p = Math.min(1, Math.max(0, (innerHeight * 0.62 - r.top) / r.height));
        tl.style.setProperty("--p", String(p));
        $$("#tl li").forEach((l) => l.classList.toggle("on", calm || l.getBoundingClientRect().top < innerHeight * 0.62));
      };
      on(window, "scroll", line, { passive: true });
      line();
      const hw = $$("#hw button");
      hw.forEach((b) =>
        on(b, "click", () => {
          hw.forEach((x) => x.setAttribute("aria-selected", String(x === b)));
          $$("#tl [data-w]").forEach((l) => (l.hidden = l.dataset.w !== b.dataset.w));
          line();
        }),
      );
      const cp = $<HTMLInputElement>("#cp"),
        cr = $<HTMLInputElement>("#cr");
      if (cp && cr) {
        const D = (data ?? {}) as { rate?: number; repeat?: number; cur?: [string, string] };
        const fmt = (n: number) => (D.cur ? D.cur[0] + n.toLocaleString("en-US") + D.cur[1] : String(n));
        const calc = () => {
          const v = +cp.value,
            r = cr.checked ? (D.repeat ?? 0.1) : (D.rate ?? 0.15),
            m = Math.round(v * r);
          cp.style.setProperty("--v", (v - 200) / 48 + "%");
          $("#co")!.textContent = $("#c1")!.textContent = fmt(v);
          $("#c2")!.textContent = fmt(v - m);
          $("#c3")!.textContent = fmt(m);
          $("#cb1")!.style.flexGrow = String(1 - r);
          $("#cb2")!.style.flexGrow = String(r);
        };
        on(cp, "input", calc);
        on(cr, "input", calc);
        calc();
      }
    }

    /* terms and privacy: table of contents follows the reading (pLegal.init) */
    const B = $$("[data-s0]");
    if (B.length) {
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            const i = +e.target.id.slice(1);
            B.forEach((b, j) => b.classList.toggle("on", j === i));
            if (innerWidth <= 900) {
              const n = B[i],
                w = n.parentNode as HTMLElement;
              w.scrollTo({ left: n.offsetLeft - w.offsetLeft - 16, behavior: "smooth" });
            }
          }),
        { rootMargin: "-22% 0px -68% 0px" },
      );
      B.forEach((b, i) => {
        const s = $("#s" + i);
        if (s) io.observe(s);
        on(b, "click", () =>
          window.scrollTo({
            top: (s?.getBoundingClientRect().top ?? 0) + scrollY - (innerWidth <= 900 ? 130 : 110),
            behavior: calm ? "auto" : "smooth",
          }),
        );
      });
      B[0].classList.add("on");
      off.push(() => io.disconnect());
    }

    return () => off.forEach((f) => f());
  }, [html, data, router]);

  return <div ref={ref} className="mq mq-page" dangerouslySetInnerHTML={{ __html: html }} />;
}
