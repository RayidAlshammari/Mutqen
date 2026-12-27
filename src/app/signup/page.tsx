import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/mq/auth-shell";
import { getCurrentUser } from "@/lib/session";
import { getPrefs } from "@/lib/prefs";
import { safeNextPath } from "@/lib/validation";

export async function generateMetadata() {
  return { title: (await getPrefs()).lang === "en" ? "Create an account" : "إنشاء حساب" };
}

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string; as?: string }> }) {
  const { next, as } = await searchParams;
  if (await getCurrentUser()) redirect(safeNextPath(next) ?? "/dashboard");
  const { lang } = await getPrefs();
  return (
    <AuthShell>
      <SignUpForm next={next} defaultRole={as === "seller" ? "seller" : "buyer"} lang={lang} />
    </AuthShell>
  );
}
