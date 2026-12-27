import { redirect } from "next/navigation";
import { listServices, categoryCounts } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";
import { getPrefs } from "@/lib/prefs";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/constants";
import { arCount, COUNT, daysLabel } from "@/lib/utils";
import { HOME_AR, HOME_EN } from "./_home/templates";
import { HomeClient } from "./_home/home-client";
import { ICON } from "@/components/mq/marks";
import { CAT_EN } from "@/components/site-chrome";
import type { ServiceCardData } from "@/lib/queries";

export const dynamic = "force-dynamic";

/* Home page: the designer's final HTML (03_Website/2_Developer_Files/index.html, template t-home),
   with the live category counts and services in place of the sample ones. */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const ASKS: [string, string, string][] = [
  ["q1", "أبي شعار وهوية لمقهى مختص", "I need a logo and identity for a specialty café"],
  ["q2", "أبي 12 منشور انستقرام لمحل حلويات قبل العيد", "I need 12 Instagram posts for a sweets shop before Eid"],
  ["q3", "أبي شات بوت واتساب يرد على عملاء متجري", "I need a WhatsApp chatbot that answers my store’s customers"],
  ["q4", "أبي صفحة هبوط لدورة تدريبية", "I need a landing page for a training course"],
];
const CAT_IMG = { content: "k1", media: "k2", code: "k3" } as const;
const ARROW = ICON.ar;

/* The designer's photo for a service: the two sample services had their own art. */
function serviceImage(s: ServiceCardData) {
  if (/انستقرام|instagram/i.test(s.title)) return "insta";
  if (/ريلز|تيك ?توك|reel|tiktok|سكربت إعلان/i.test(s.title)) return "reel";
  return CAT_IMG[s.category];
}

function svcCard(s: ServiceCardData, en: boolean) {
  const init = s.sellerName.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join(" ");
  const days = en ? `${s.minDeliveryDays} ${s.minDeliveryDays === 1 ? "day" : "days"}` : daysLabel(s.minDeliveryDays);
  const price = en ? `SAR ${s.minPrice.toLocaleString("en-US")}` : `${s.minPrice.toLocaleString("en-US")} ر.س`;
  const rating =
    s.ratingCount > 0
      ? `<span class="rt">${ICON.st}<b>${s.ratingAvg.toFixed(1)}</b> <span class="p">(${s.ratingCount})</span></span>`
      : "";
  const ok =
    s.sellerStatus === "approved"
      ? `<span class="ok" title="${en ? "Passed Mutqen’s practical AI test" : "اجتاز اختبار متقن العملي في استخدام الذكاء الاصطناعي"}">${en ? "AI verified" : "موثّق AI"}</span>`
      : "";
  return `<a class="svc bd" href="/services/${esc(s.id)}"><div class="ph"><img src="/site/img/${serviceImage(s)}.webp" alt=""><span class="s">${en ? CAT_EN[s.category] : CATEGORIES[s.category].label}</span></div><div class="who"><span class="av">${esc(init)}</span><span class="s">${esc(s.sellerName)}</span>${ok}${rating}</div><h3>${esc(s.title)}</h3><div class="z"><div class="tools">${s.aiTools
    .slice(0, 3)
    .map((t) => `<span>${esc(t)}</span>`)
    .join(" ")}</div><div class="pr">${en ? "From" : "يبدأ من"} · ${days} <strong>${price}</strong></div></div></a>`;
}

function askCard([img, ar, enText]: [string, string, string], en: boolean) {
  const q = en ? enText : ar;
  return `<a class="rq" data-q href="/brief?q=${encodeURIComponent(q)}"><img src="/site/img/${img}.webp" alt=""><span>${esc(q)}</span>${ARROW}</a>`;
}

export default async function Home() {
  const user = await getCurrentUser();
  // Freelancers and admins work from their own dashboards; the home page is the client storefront.
  if (user?.role === "seller") redirect("/dashboard");
  if (user?.role === "admin") redirect("/admin");

  const [{ lang }, featured, counts] = await Promise.all([getPrefs(), listServices({ sort: "popular" }, 6), categoryCounts()]);
  const en = lang === "en";

  // Same rhythm as the design: a service, two requests, a service, two requests, then any other services.
  const rail: string[] = [];
  featured.forEach((s, i) => {
    rail.push(svcCard(s, en));
    if (i < 2) rail.push(askCard(ASKS[i * 2], en), askCard(ASKS[i * 2 + 1], en));
  });
  for (let i = Math.min(featured.length, 2) * 2; i < ASKS.length; i++) rail.push(askCard(ASKS[i], en));

  let html = en ? HOME_EN : HOME_AR;
  CATEGORY_KEYS.forEach((c, i) => {
    const n = counts[c] ?? 0;
    html = html.replace(`{{N${i}}}`, en ? `${n} ${n === 1 ? "service" : "services"}` : arCount(n, COUNT.services));
  });
  html = html.replace("{{RAIL}}", rail.join(""));

  return <HomeClient html={html} />;
}
