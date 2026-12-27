import { ResetPasswordForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/mq/auth-shell";
import { getPrefs } from "@/lib/prefs";

export async function generateMetadata() {
  return { title: (await getPrefs()).lang === "en" ? "New password" : "كلمة مرور جديدة" };
}

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const { lang } = await getPrefs();
  return (
    <AuthShell>
      <ResetPasswordForm token={token} lang={lang} />
    </AuthShell>
  );
}
