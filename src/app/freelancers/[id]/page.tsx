import { notFound } from "next/navigation";
import { getSeller } from "@/lib/queries";
import { getPrefs } from "@/lib/prefs";
import { relativeTime } from "@/lib/utils";
import { recordLines, sellerRecords } from "@/lib/match";
import { ICON } from "@/components/mq/marks";
import { MqPage } from "@/components/mq/mq-page";
import { esc, kit } from "../../_mq/kit";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const data = await getSeller((await params).id);
  return { title: data?.profile.status === "approved" ? data.profile.displayName : "مستقل" };
}

/* A freelancer's profile: the designer's pFree (js/app.js), with the freelancer's own work, services and record. */
export default async function FreelancerPage({ params }: { params: Promise<{ id: string }> }) {
  const [data, { lang }] = await Promise.all([getSeller((await params).id), getPrefs()]);
  if (!data || data.profile.status !== "approved") notFound();
  const { profile: p, services, reviews, ratingAvg, completed } = data;
  const { en, T, num, VER, initials, cat, card } = kit(lang);
  const record = (await sellerRecords([p.userId])).get(p.userId)!;
  const facts = en ? [] : recordLines(record, undefined, p.gender);
  const f = p.gender === "f";
  const G = (m: string, w: string) => (f ? w : m);

  const tags = `${VER()}${p.city ? `<span>${esc(p.city)}</span>` : ""}${p.identityVerified ? `<span>${T("الهوية موثّقة", "Identity verified")}</span>` : ""}${
    p.freelanceDocNumber ? `<span title="${T("أدخلها المستقل", "Entered by the freelancer")}">${T("وثيقة عمل حر (مُعلنة)", "Freelance licence (declared)")}</span>` : ""
  }${p.categories.map((c) => `<span>${cat(c)}</span>`).join("")}`;
  const work = p.portfolio.length
    ? `<section data-a><h2>${T(G("<em>أعماله</em>", "<em>أعمالها</em>"), G("His work", "Her work"))}</h2><div class="g2">${p.portfolio
        .map(
          (w) =>
            `<figure class="wk">${w.image ? `<img src="${esc(w.image)}" alt="" loading="lazy">` : ""}<figcaption><b>${
              w.url ? `<a href="${esc(w.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(w.title)}</a>` : esc(w.title)
            }</b>${w.description ? `<p>${esc(w.description)}</p>` : ""}</figcaption></figure>`,
        )
        .join("")}</div></section>`
    : "";
  const cards = services.map((s) =>
    card({
      ...s,
      sellerName: p.displayName,
      sellerHeadline: p.headline,
      sellerStatus: p.status,
    }),
  );
  const revs = reviews.length
    ? reviews
        .map(
          (r) =>
            `<div class="cd rv"><div class="who"><span class="av">${esc(initials(r.buyerName))}</span><b>${esc(r.buyerName)}</b><span class="rt1">${ICON.st}<b>${r.rating}</b></span><span class="mu">${
              en ? r.createdAt.toISOString().slice(0, 10) : relativeTime(r.createdAt)
            }</span></div><p class="mu">${esc(r.serviceTitle)}</p>${r.comment ? `<p>${esc(r.comment)}</p>` : ""}</div>`,
        )
        .join("")
    : `<p class="mu">${T("ما فيه تقييمات بعد.", "No reviews yet.")}</p>`;
  const newLine = T(
    G("جديد على متقن. اجتاز الاختبار العملي وراجع الفريق شغله، وما عنده طلبات مكتملة بعد.", "جديدة على متقن. اجتازت الاختبار العملي وراجع الفريق شغلها، وما عندها طلبات مكتملة بعد."),
    "New to Mutqen. Passed the practical test and our team reviewed the work. No completed orders yet.",
  );
  const rec = facts.length ? `<ul class="cks">${facts.map((x) => `<li>${ICON.ck}${esc(x)}</li>`).join("")}</ul>` : completed ? "" : `<p>${newLine}</p>`;

  const html = `<section class="fr ph1 prf"><canvas data-gl="5" data-s="4"></canvas><div class="pw0" data-a><span class="av xl">${esc(initials(p.displayName))}</span><div><h1>${esc(p.displayName)}</h1>${
    p.headline ? `<p>${esc(p.headline)}</p>` : ""
  }<div class="tgs">${tags}</div></div></div></section>
<div class="pw"><div class="two"><div>${work}<section><h2 data-a>${T(G("خدماته", "خدماتها"), G("His services", "Her services"))} (${num(services.length)})</h2><div class="g2">${cards.join("")}</div></section><section data-a><h2>${T(
    "آراء العمـلاء",
    "Client reviews",
  )}</h2>${revs}</section></div>
<aside class="stk"><div class="cd" data-a><h2>${T(G("سجله على <em>متقن</em>", "سجلها على <em>متقن</em>"), G("His record on Mutqen", "Her record on Mutqen"))}</h2><div class="st3"><div><b>${
    ratingAvg ? ratingAvg.toFixed(1) : "—"
  }</b><span>${T("التقييم", "Rating")}</span></div><div><b>${num(completed)}</b><span>${T("مكتمل", "Completed")}</span></div><div><b>${
    record.onTimeRate !== null ? `${num(Math.round(record.onTimeRate * 100))}%` : "—"
  }</b><span>${T("في الموعد", "On time")}</span></div></div>${rec}<p class="mu">${T(
    "الأرقام محسوبة من الطلبات الفعلية على المنصة، وما يقدر المستقل يعدّلها.",
    "Numbers are calculated from real orders on the platform, and freelancers can’t edit them.",
  )}</p></div>${p.bio ? `<div class="cd" data-a><h2>${T("نبـذة", "About")}</h2><p class="lg0">${esc(p.bio)}</p></div>` : ""}<div class="cd" data-a><h2>${T("أدوات الذكـاء الاصطناعي", "AI tools")}</h2><div class="tgs">${p.aiTools
    .map((x) => `<span>${esc(x)}</span>`)
    .join("")}</div>${
    p.verificationScore != null
      ? `<p>${T(G("اجتاز اختبار متقن العملي بنتيجة", "اجتازت اختبار متقن العملي بنتيجة"), "Passed Mutqen’s practical test with a score of")} <b>${num(p.verificationScore)}/100</b></p>`
      : ""
  }</div></aside></div></div>`;
  return <MqPage html={html} />;
}
