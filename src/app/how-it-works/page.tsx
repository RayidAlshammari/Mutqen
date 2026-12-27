import { FEES } from "@/lib/constants";
import { getPrefs } from "@/lib/prefs";
import { MqPage } from "@/components/mq/mq-page";
import { CONTENT, kit } from "../_mq/kit";

export async function generateMetadata() {
  const { lang } = await getPrefs();
  return { title: lang === "en" ? "How Mutqen works" : "كيف يعمل متقن" };
}

/* How it works: the designer's pHow (js/app.js): the steps timeline, what protects you, and the fee calculator. */
export default async function HowItWorks({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const { lang } = await getPrefs();
  const { T, t } = kit(lang);
  const who = (await searchParams).for === "freelancers" ? "f" : "c";
  const H = CONTENT.HOW;
  const steps = (["c", "f"] as const)
    .flatMap((w) => H[w].map((x, i) => `<li data-w="${w}"${w === who ? "" : " hidden"}><b>${i + 1}</b><p>${t(x)}</p></li>`))
    .join("");

  const html = `<section class="fr ph1"><canvas data-gl="5" data-s="2"></canvas><div class="pw0 ctr" data-a><h1>${T('كيف يعمل <span class="l il"><em>متقن</em>؟</span>', 'How does <span class="l il">Mutqen work?</span>')}</h1><p>${T(
    "متقن يربط من يحتاج شغل محتوى أو ميديا أو برمجة بمستقلين أثبتوا عملياً إنهم يتقنون أدوات الذكاء الاصطناعي، ويشيل عن العميل أصعب جزء: إنه يعرف يوصف وش يبي.",
    "Mutqen connects people who need content, media or code with freelancers who have proven in practice that they master AI tools. It takes the hardest part off the client: knowing how to describe what they want.",
  )}</p><div class="seg wide" id="hw" role="tablist"><button type="button" role="tab" data-w="c" aria-selected="${who === "c"}">${T("للعملاء", "For clients")}</button><button type="button" role="tab" data-w="f" aria-selected="${who === "f"}">${T("للمستقلين", "For freelancers")}</button></div></div></section>
<div class="pw"><ol class="tl" id="tl">${steps}</ol></div>
<section class="fr dk grt"><h2 data-a>${T("وش <em>يضمن</em> حقك", "How you’re protected")}</h2><div class="g3">${H.g.map(([a, b]) => `<div class="gx" data-a><h3>${t(a)}</h3><p>${t(b)}</p></div>`).join("")}</div><p class="nt" data-a>${T(
    "العيّنة أو التسليم اللي ما ترد عليه خلال 3 أيام يُعتمد تلقائياً، عشان ما يتعلق حق المستقل.",
    "A sample or delivery you don’t respond to within 3 days is approved automatically, so the freelancer isn’t left waiting.",
  )}</p></section>
<div class="pw"><div class="two fee"><div><h2 class="h2b" data-a>${T('الرسوم <span class="l il">بوضـوح</span>', 'Fees, <span class="l il">clearly</span>')}</h2><ul class="fl0">${H.fee
    .map(([a, b]) => `<li data-a><b>${t(a)}</b><p>${t(b)}</p></li>`)
    .join("")}<li data-a><p>${T("التسجيل وإضافة الخدمات مجاني.", "Signing up and adding services is free.")}</p></li></ul></div>
<div class="cd calc" data-a><div class="ct"><label for="cp">${T("مثال: باقة بسعر", "Example: a package priced at")}</label><output id="co"></output></div><input type="range" id="cp" min="200" max="5000" step="50" value="1000"><label class="tg"><input type="checkbox" id="cr"><i></i><span>${T(
    "بعد 3 طلبات مكتملة مع نفس العميل",
    "After 3 completed orders with the same client",
  )}</span></label><div class="cb"><i id="cb1"></i><i id="cb2"></i></div><dl><div><dt>${T("يدفع العميل", "Client pays")}</dt><dd id="c1"></dd></div><div class="k"><dt>${T(
    "يستلم المستقل",
    "Freelancer receives",
  )}</dt><dd id="c2"></dd></div><div><dt>${T("إيراد متقن", "Mutqen earns")}</dt><dd id="c3"></dd></div></dl></div></div>
<div class="rw ctr" data-a><a class="bp" href="/brief">${T("ابدأ طلبك", "Start your request")}</a><a class="gh" href="/signup?as=seller">${T("انضم كمستقل", "Join as a freelancer")}</a></div></div>`;

  return <MqPage html={html} data={{ rate: FEES.commissionRate, repeat: FEES.repeatCommissionRate, cur: lang === "en" ? ["SAR ", ""] : ["", " ر.س"] }} />;
}
