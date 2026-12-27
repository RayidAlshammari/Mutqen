import { getPrefs } from "@/lib/prefs";
import { MqPage } from "@/components/mq/mq-page";
import { CONTENT, esc, kit, legalPage } from "../_mq/kit";

export async function generateMetadata() {
  const { lang } = await getPrefs();
  return { title: lang === "en" ? "Terms of use" : "الشروط وسياسة الاستخدام" };
}

export default async function TermsPage() {
  const { lang } = await getPrefs();
  const { T } = kit(lang);
  const support = process.env.SUPPORT_EMAIL;
  const x = support ? `<p class="lgx">${T("للتواصل مع فريق متقن:", "To reach the Mutqen team:")} <a class="tx ltr" href="mailto:${esc(support)}">${esc(support)}</a></p>` : "";
  return (
    <MqPage
      html={legalPage(
        lang,
        CONTENT.TERMS,
        T("الشروط وسياسة <em>الاستخدام</em>", "Terms of use"),
        T("قواعد العمل في متقن، مكتوبة بلغة واضحة. باستخدامك للمنصة أنت توافق عليها.", "The rules of working on Mutqen, in plain language. By using the platform you agree to them."),
        x,
      )}
    />
  );
}
