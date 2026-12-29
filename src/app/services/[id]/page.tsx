import { notFound } from "next/navigation";
import { getService } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";
import { getPrefs } from "@/lib/prefs";
import { ICON } from "@/components/mq/marks";
import { MqPage } from "@/components/mq/mq-page";
import { arCount, COUNT, relativeTime } from "@/lib/utils";
import { CONTENT, esc, kit, serviceImage } from "../../_mq/kit";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const data = await getService((await params).id);
  // A hidden service keeps its name out of the tab title too.
  return { title: data?.service.active ? data.service.title : "خدمة" };
}

/* A service: the designer's pService (js/app.js), with the service's own packages, seller and reviews. */
export default async function ServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [data, user, { lang }] = await Promise.all([getService(id), getCurrentUser(), getPrefs()]);
  if (!data || (!data.service.active && user?.id !== data.service.sellerId)) notFound();
  const { service: s, seller, reviews } = data;
  const { en, T, num, money, days, im, VER, rate, initials, cat } = kit(lang);
  const isOwner = user?.id === s.sellerId;
  const blocked = isOwner
    ? T("هذي خدمتك. العملاء يشوفون زر الطلب هنا.", "This is your service. Clients see the order button here.")
    : seller.status !== "approved"
      ? T("المستقل غير موثّق حالياً.", "This freelancer isn’t verified right now.")
      : "";
  const packs = s.packages;
  const first = packs[Math.min(1, packs.length - 1)]?.tier;
  const tierName = (p: (typeof packs)[number]) => (en ? CONTENT.TN[p.tier][1] : p.name);
  const revs = (n: number) => (n ? (en ? `${num(n)} ${n === 1 ? "revision" : "revisions"}` : arCount(n, COUNT.revisions)) : T("بدون تعديلات", "No revisions"));
  const pack = (p: (typeof packs)[number]) =>
    `<div data-pack="${p.tier}"${p.tier === first ? "" : " hidden"}><div class="amt"><strong>${money(p.price)}</strong><span>${T("السعر النهائي، بدون رسوم إضافية", "Final price, no extra fees")}</span></div><div class="mt"><span>${ICON.cl}${T("التسليم خلال ", "Delivery in ") + days(p.deliveryDays)}</span><span>${ICON.rf}${revs(p.revisions)}</span></div><ul class="cks">${p.features
      .map((x) => `<li>${ICON.ck}${esc(x)}</li>`)
      .join("")}</ul>${
      blocked
        ? `<p class="hold">${esc(blocked)}</p>`
        : `<a class="bp" href="/brief?service=${esc(s.id)}&tier=${p.tier}">${T("اطلب الباقة ال", "Order the ") + esc(tierName(p)) + T("", " package")}</a><p class="hold">${ICON.lk}${T(
            "المبلغ يُحجز لدى متقن ولا يُحوَّل للمستقل إلا بعد موافقتك",
            "Mutqen holds the money and transfers it only after you approve",
          )}</p>`
    }</div>`;
  const shots = seller.portfolio.filter((p) => p.image).slice(0, 3);
  const sellerCard = `<div class="cd slr" data-a><div class="who"><span class="av big">${esc(initials(seller.displayName))}</span><div><b>${esc(seller.displayName)}</b>${
    seller.headline ? `<p>${esc(seller.headline)}</p>` : ""
  }</div></div><div class="tgs">${seller.status === "approved" ? VER() : ""}${
    seller.verificationScore != null ? `<span>${T("نتيجة اختبار AI", "AI test score")}: ${num(seller.verificationScore)}/100</span>` : ""
  }${seller.identityVerified ? `<span>${T("الهوية موثّقة", "Identity verified")}</span>` : ""}${seller.city ? `<span>${esc(seller.city)}</span>` : ""}</div>${
    shots.length ? `<div class="mini">${shots.map((w) => `<img src="${esc(w.image!)}" alt="${esc(w.title)}" loading="lazy">`).join("")}</div>` : ""
  }<a class="gh" href="/freelancers/${esc(seller.userId)}">${T("عرض الملف الكامل", "View full profile")}</a></div>`;
  const orders = s.ordersCount > 0 ? `<span class="mu">${en ? `${num(s.ordersCount)} ${s.ordersCount === 1 ? "order" : "orders"}` : arCount(s.ordersCount, COUNT.orders)}</span>` : "";
  const reviewList = reviews.length
    ? reviews
        .map(
          (r) =>
            `<div class="cd rv"><div class="who"><span class="av">${esc(initials(r.buyerName))}</span><b>${esc(r.buyerName)}</b><span class="rt1">${ICON.st}<b>${r.rating}</b></span><span class="mu">${
              en ? r.createdAt.toISOString().slice(0, 10) : relativeTime(r.createdAt)
            }</span></div>${r.comment ? `<p>${esc(r.comment)}</p>` : ""}</div>`,
        )
        .join("")
    : `<p class="mu">${T("ما فيه تقييمات بعد.", "No reviews yet.")}</p>`;

  const html = `<div class="pw top0"><nav class="bc" data-a><a href="/services">${T("الخدمات", "Services")}</a><i></i><a href="/services?category=${s.category}">${cat(s.category)}</a></nav><div class="two svp"><div><h1 class="h1s" data-a>${esc(s.title)}</h1><div class="who" data-a><a class="wl0" href="/freelancers/${esc(seller.userId)}"><span class="av">${esc(initials(seller.displayName))}</span><b>${esc(seller.displayName)}</b></a>${seller.status === "approved" ? VER() : ""}${rate(s.ratingAvg, s.ratingCount)}${orders}</div><div class="cov" data-a>${im(serviceImage(s))}</div><section data-a><h2>${T("عن <em>الخدمة</em>", "About this service")}</h2><p class="lg0">${esc(s.description)}</p></section><section class="cd" data-a><h2>${T("أدوات الذكـاء الاصطناعي في هذي الخدمة", "AI tools in this service")}</h2><div class="tgs">${s.aiTools.map((x) => `<span>${esc(x)}</span>`).join("")}</div><p>${T(
    "المستقل يستخدم هذي الأدوات لتسريع الإنجاز، ويراجع ويعدّل المخرجات بنفسه قبل التسليم. هذا اللي اختبرناه فيه قبل توثيقه.",
    "The freelancer uses these tools to work faster, and reviews and edits the output personally before delivery. This is what we tested before verifying them.",
  )}</p></section><section data-a><h2>${T("التقييمـات", "Reviews")}${reviews.length ? ` <span class="mu">(${num(reviews.length)})</span>` : ""}</h2>${reviewList}</section></div>
<aside class="stk"><div class="cd pk" data-a><div class="seg" role="tablist">${packs
    .map((p) => `<button type="button" role="tab" data-t="${p.tier}" aria-selected="${p.tier === first}">${esc(tierName(p))}</button>`)
    .join("")}</div><div id="pack">${packs.map(pack).join("")}</div></div>${sellerCard}</aside></div></div>`;
  return <MqPage html={html} />;
}
