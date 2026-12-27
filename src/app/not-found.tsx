import { getPrefs } from "@/lib/prefs";
import { MqPage } from "@/components/mq/mq-page";
import { kit } from "./_mq/kit";

/* The designer's p404 (js/app.js). */
export default async function NotFound() {
  const { lang } = await getPrefs();
  const { T, im } = kit(lang);
  const html = `<div class="pw top0"><div class="empt">${im("ord")}<div><h1>${T("ما لقينا هذي <em>الصفحة</em>", "We couldn’t find this page")}</h1><div class="rw"><a class="bp" href="/">${T("الرئيسية", "Home")}</a><a class="gh" href="/services">${T("كل الخدمات", "All services")}</a></div></div></div></div>`;
  return <MqPage html={html} />;
}
