import { ForgotPasswordForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/mq/auth-shell";
import { getPrefs } from "@/lib/prefs";

export async function generateMetadata() {
  return { title: (await getPrefs()).lang === "en" ? "Forgot password" : "نسيت كلمة المرور" };
}

export default async function ForgotPasswordPage() {
  const { lang } = await getPrefs();
  return (
    <AuthShell>
      <ForgotPasswordForm lang={lang} />
    </AuthShell>
  );
}
