import { getPrefs } from "@/lib/prefs";
import { supportWhatsApp } from "@/lib/utils";
import { MqPage } from "@/components/mq/mq-page";
import { CONTENT, esc, kit, legalPage } from "../_mq/kit";

export async function generateMetadata() {
  const { lang } = await getPrefs();
  return { title: lang === "en" ? "Privacy" : "الخصوصية" };
}

export default async function PrivacyPage() {
  const { lang } = await getPrefs();
  const { T } = kit(lang);
  const support = process.env.SUPPORT_EMAIL;
  const wa = supportWhatsApp("طلب يخص بياناتي في متقن");
  const x =
    support || wa
      ? `<p class="lgx">${T("لطلبات البيانات والخصوصية:", "For data and privacy requests:")} ${
          support
            ? `<a class="tx ltr" href="mailto:${esc(support)}">${esc(support)}</a>`
            : `<a class="tx" href="${esc(wa!)}" target="_blank" rel="noopener noreferrer">${T("تواصل معنا على واتساب", "Contact us on WhatsApp")}</a>`
        }</p>`
      : "";
  return (
    <MqPage
      html={legalPage(
        lang,
        CONTENT.PRIV,
        T("الخصوصيـة", "Privacy"),
        T("وش نجمع من بيانات، وليش، ومين يشوفها، ووين تُحفظ، وحقوقك عليها.", "What data we collect, why, who sees it, where it is stored, and your rights over it."),
        x,
      )}
    />
  );
}
