/* Shared pieces for pages built from the designer's final HTML (03_Website/2_Developer_Files, js/app.js).
   Each page renders the designer's markup as a string, inside <MqPage>, with live data in place of the samples. */
import { ICON } from "@/components/mq/marks";
import type { Category } from "@/db/schema";
import type { ServiceCardData } from "@/lib/queries";
import C from "./content.json";

export type Lang = "ar" | "en";
export type Pair = [string, string];

export const CONTENT = C as unknown as {
  CATS: Record<Category, { img: string; n: Pair; h: Pair; p: Pair; tools: string[]; ex: number[] }>;
  EX: Pair[];
  TN: Record<"basic" | "standard" | "premium", Pair>;
  HOW: { c: Pair[]; f: Pair[]; g: [Pair, Pair][]; fee: [Pair, Pair][] };
  TERMS: [Pair, Pair[]][];
  PRIV: [Pair, Pair[]][];
};

export const esc = (s: string) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function kit(lang: Lang) {
  const en = lang === "en";
  const T = (a: string, e: string) => (en ? e : a);
  const t = (p: Pair) => (en ? p[1] : p[0]);
  const num = (n: number) => Number(n).toLocaleString("en-US");
  const money = (n: number) => (en ? "SAR " + num(n) : num(n) + " ر.س");
  const days = (d: number) =>
    en ? `${num(d)} ${d === 1 ? "day" : "days"}` : d === 1 ? "يوم واحد" : d === 2 ? "يومين" : d <= 10 ? `${num(d)} أيام` : `${num(d)} يوم`;
  const im = (n: string, c = "") => `<img src="/site/img/${n}.webp" alt="" draggable="false"${c ? ` class="${c}"` : ""}>`;
  const VER = () =>
    `<span class="ver" title="${T("اجتاز اختبار متقن العملي في استخدام الذكاء الاصطناعي", "Passed Mutqen’s practical AI test")}">${ICON.ck}${T("موثّق AI", "AI verified")}</span>`;
  const rate = (avg: number, count: number) =>
    count > 0 ? `<span class="rt1">${ICON.st}<b>${avg.toFixed(1)}</b> <span>(${num(count)})</span></span>` : "";
  const initials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join(" ");
  const cat = (c: Category) => t(CONTENT.CATS[c].n);
  /* the designer's service card (services list, freelancer page) */
  const card = (s: ServiceCardData) =>
    `<a class="sc1" href="/services/${esc(s.id)}" data-a data-svc="${esc(s.id)}"><div class="ph">${im(serviceImage(s))}<span class="s">${cat(s.category)}</span></div><div class="who"><span class="av">${esc(initials(s.sellerName))}</span><b>${esc(s.sellerName)}</b>${s.sellerStatus === "approved" ? VER() : ""}${rate(s.ratingAvg, s.ratingCount)}</div><h3>${esc(s.title)}</h3><div class="z"><div class="tools">${s.aiTools
      .slice(0, 4)
      .map((x) => `<span>${esc(x)}</span>`)
      .join(" ")}</div><div class="pr">${T("يبدأ من", "From")} · ${days(s.minDeliveryDays)} <strong>${money(s.minPrice)}</strong></div></div></a>`;
  return { en, T, t, num, money, days, im, VER, rate, initials, cat, card };
}

const CAT_IMG: Record<Category, string> = { content: "k1", media: "k2", code: "k3" };

/* The designer's photo for a service: the two sample services had their own art, the rest use their field's. */
export function serviceImage(s: { title: string; category: Category }) {
  if (/انستقرام|instagram/i.test(s.title)) return "insta";
  if (/ريلز|تيك ?توك|reel|tiktok|سكربت إعلان/i.test(s.title)) return "reel";
  return CAT_IMG[s.category];
}

/* Terms and privacy: the designer's pLegal (js/app.js), a numbered table of contents that follows the reading. */
export function legalPage(lang: Lang, L: [Pair, Pair[]][], h: string, p: string, x = "") {
  const { T, t } = kit(lang);
  return `<section class="fr ph1"><canvas data-gl="5" data-s="3"></canvas><div class="pw0" data-a><h1>${h}</h1><p>${p}</p></div></section><div class="pw lgl"><nav class="toc" aria-label="${T("المحتويات", "Contents")}">${L.map(
    ([a], i) => `<button type="button" data-s0="${i}"><span>${i + 1}</span>${t(a)}</button>`,
  ).join("")}</nav><div>${L.map(
    ([a, b], i) => `<section id="s${i}"><h2><span>${i + 1}</span>${t(a)}</h2>${b.length > 1 ? `<ul>${b.map((y) => `<li>${t(y)}</li>`).join("")}</ul>` : `<p>${t(b[0])}</p>`}</section>`,
  ).join("")}${x}</div></div>`;
}
