import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/mq/auth-shell";
import { getCurrentUser } from "@/lib/session";
import { getPrefs } from "@/lib/prefs";
import { safeNextPath } from "@/lib/validation";

export async function generateMetadata() {
  return { title: (await getPrefs()).lang === "en" ? "Log in" : "تسجيل الدخول" };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect(safeNextPath(next) ?? "/dashboard");
  const { lang } = await getPrefs();
  return (
    <AuthShell>
      <SignInForm next={next} lang={lang} />
    </AuthShell>
  );
}
