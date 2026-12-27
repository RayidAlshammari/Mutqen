import { listServices } from "@/lib/queries";
import { CATEGORY_KEYS, ALL_AI_TOOLS } from "@/lib/constants";
import type { Category } from "@/db/schema";
import { getPrefs } from "@/lib/prefs";
import { ICON } from "@/components/mq/marks";
import { MqPage } from "@/components/mq/mq-page";
import { CONTENT, esc, kit } from "../_mq/kit";

export const dynamic = "force-dynamic";

type SP = { category?: string; q?: string; tool?: string; maxPrice?: string; maxDays?: string; sort?: string };

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }) {
  const { lang } = await getPrefs();
  const c = (await searchParams).category as Category;
  const { T, t } = kit(lang);
  return { title: CONTENT.CATS[c] ? T("خدمات ", "") + t(CONTENT.CATS[c].n) + T("", " services") : T("كل الخدمات", "All services") };
}

/* Services, and one page per field (content, media, code): the designer's pServices (js/app.js). */
export default async function ServicesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { lang } = await getPrefs();
  const { T, t, im, money, card } = kit(lang);
  const c = CATEGORY_KEYS.includes(sp.category as Category) ? (sp.category as Category) : undefined;
  const C = c ? CONTENT.CATS[c] : undefined;
  const services = await listServices(c ? { category: c } : {}, 120);
  const tools = C ? C.tools : ALL_AI_TOOLS;
  const q = (sp.q ?? "").slice(0, 80);

  /* filters can arrive in the address, as the old filter form sent them */
  const init: Record<string, string> = {
    ft: sp.tool ?? "",
    fb: sp.maxPrice ?? "",
    fd: sp.maxDays ?? "",
    fo: ({ popular: "o", rating: "r", price_asc: "a", price_desc: "d", newest: "n" } as Record<string, string>)[sp.sort ?? ""] ?? "o",
  };
  const sel = (id: string, l: string, o: [string | number, string][]) =>
    `<label class="fs"><span>${l}</span><select id="${id}">${o
      .map(([v, n]) => `<option value="${v}"${String(v) === init[id] ? " selected" : ""}>${esc(n)}</option>`)
      .join("")}</select></label>`;
  const tabs = [["", T("الكل", "All")] as const, ...CATEGORY_KEYS.map((x) => [x, t(CONTENT.CATS[x].n)] as const)]
    .map(([x, n]) => `<a href="/services${x ? "?category=" + x : ""}"${x === (c ?? "") ? ' aria-current="page"' : ""}>${n}</a>`)
    .join("");
  const ask = `<a class="sc1 askc" href="/brief" data-a><canvas data-gl="3" data-s="7"></canvas><h3>${T("مو متأكد وش تختار؟", "Not sure what to choose?")}</h3><p>${T(
    "<b>اكتب احتياجك بجملة</b> ومتقن يرشّح لك المستقلين المناسبين.",
    "<b>Write what you need in one sentence</b> and Mutqen will match you with the right freelancers.",
  )}</p><span class="btn">${T("رشّحوا لي", "Match me")}</span></a>`;
  const ex = (C ? C.ex : [0, 1, 2]).map((i) => `<a class="chip" href="/brief?q=${encodeURIComponent(t(CONTENT.EX[i]))}">${esc(t(CONTENT.EX[i]))}</a>`).join("");
  const empty = `<div class="empt" id="empt" data-a hidden>${im(C ? C.img : "ord")}<div><h2>${T("ما لقينا خدمات تطابق <em>بحثك</em>", "No services match your search")}</h2><p>${T(
    "جرّب توسّع الفلاتر، أو اكتب احتياجك ومتقن يرشّح لك.",
    "Try widening the filters, or write what you need and Mutqen will match you.",
  )}</p><div class="exs">${ex}</div><div class="rw"><a class="bp" href="/brief">${T("اكتب احتياجك", "Write what you need")}</a><button type="button" class="gh" data-do="clr" hidden>${T("مسح الفلاتر", "Clear filters")}</button></div></div></div>`;

  const html = `<section class="fr ph0">${im(C ? C.img : "ord")}<div data-a><h1>${C ? t(C.h) : T("كل <em>الخدمات</em>", "All services")}</h1><p>${
    C ? t(C.p) : T("محتوى، ميديا، وبرمجة من مستقلين موثقين في استخدام الذكاء الاصطناعي.", "Content, media and code from freelancers verified in using AI.")
  }</p></div></section>
<div class="pw"><div class="bar" data-a><div class="tabs">${tabs}</div>
<label class="srch">${ICON.se}<input id="fq" type="search" value="${esc(q)}" aria-label="${T("بحث", "Search")}" placeholder="${T("مثلاً: ريلز، متجر، مقالات", "e.g. reels, store, articles")}"></label><button type="button" class="gh fbt" id="fbt" aria-expanded="false">${T("الفلاتر", "Filters")}</button></div>
<div class="flt" id="flt" data-a>${sel("ft", T("أداة الذكاء الاصطناعي", "AI tool"), [["", T("أي أداة", "Any tool")], ...tools.map((x) => [x, x] as [string, string])])}${sel(
    "fb",
    T("الميزانية القصوى", "Max budget"),
    [["", T("بدون حد", "No limit")], ...[200, 500, 1000, 2500, 5000].map((n) => [n, T("حتى ", "Up to ") + money(n)] as [number, string])],
  )}${sel("fd", T("مدة التسليم", "Delivery time"), [
    ["", T("أي مدة", "Any time")],
    [1, T("خلال 24 ساعة", "Within 24 hours")],
    [2, T("خلال 48 ساعة", "Within 48 hours")],
    [3, T("خلال 3 أيام", "Within 3 days")],
    [7, T("خلال أسبوع", "Within a week")],
  ])}${sel("fo", T("الترتيب", "Sort by"), [
    ["o", T("الأكثر طلباً", "Most requested")],
    ["r", T("الأعلى تقييماً", "Highest rated")],
    ["a", T("السعر: الأقل أولاً", "Price: low to high")],
    ["d", T("السعر: الأعلى أولاً", "Price: high to low")],
    ["n", T("الأحدث", "Newest")],
  ])}<button type="button" class="tx" id="fx" hidden>${T("مسح الفلاتر", "Clear filters")}</button></div>
<p class="cnt" id="cnt" role="status"></p><div class="grid" id="grid">${services.map(card).join("")}${ask}</div>${empty}</div>`;

  const data = {
    svc: services.map((s) => ({
      id: s.id,
      text: [s.title, s.sellerName, s.sellerHeadline ?? "", ...s.aiTools].join(" ").toLowerCase(),
      tools: s.aiTools,
      price: s.minPrice,
      days: s.minDeliveryDays,
      o: s.ordersCount,
      r: s.ratingAvg,
      n: new Date(s.createdAt).getTime(),
    })),
    cnt: T("0 خدمة|خدمة وحدة|خدمتين|# خدمات", "0 services|1 service|2 services|# services").split("|") as [string, string, string, string],
  };
  return <MqPage html={html} data={data} />;
}
