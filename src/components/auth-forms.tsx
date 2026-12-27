"use client";

import { useFormAction } from "./use-form-action";
import { useState } from "react";
import Link from "next/link";
import { forgotPasswordAction, resetPasswordAction, signInAction, signUpAction } from "@/app/actions/auth";
import { ICON } from "./mq/marks";

/* Sign-in forms in the designer's markup (js/app.js pAuth): .fd fields, the eye button, .bp.full.
   They post to the same server actions as before. */

type Lang = "ar" | "en";
const tr = (lang: Lang) => (a: string, e: string) => (lang === "en" ? e : a);

function Field({
  id,
  label,
  type,
  ac,
  extra,
  lang,
  min,
}: {
  id: string;
  label: string;
  type: "text" | "email" | "password";
  ac: string;
  extra?: React.ReactNode;
  lang: Lang;
  min?: number;
}) {
  const T = tr(lang);
  const [show, setShow] = useState(false);
  return (
    <div className="fd">
      <div className="fh">
        <label htmlFor={id}>{label}</label>
        {extra}
      </div>
      <div className="iw">
        <input
          className={type === "text" ? "inp" : "inp ltr"}
          id={id}
          name={id}
          type={type === "password" && show ? "text" : type}
          autoComplete={ac}
          required
          minLength={min}
          dir={type === "text" ? undefined : "ltr"}
        />
        {type === "password" && (
          <button
            type="button"
            className={show ? "ib sm on" : "ib sm"}
            aria-label={show ? T("إخفاء كلمة المرور", "Hide password") : T("إظهار كلمة المرور", "Show password")}
            onClick={() => setShow(!show)}
            dangerouslySetInnerHTML={{ __html: ICON.ey }}
          />
        )}
      </div>
    </div>
  );
}

const Err = ({ m }: { m?: string }) => (m ? <p className="er" role="alert">{m}</p> : null);

export function SignInForm({ next, lang = "ar" }: { next?: string; lang?: Lang }) {
  const T = tr(lang);
  const [state, action, pending] = useFormAction(signInAction, undefined);
  return (
    <form onSubmit={action} className="afx">
      <h1>{T("أهلاً بعودتـك", "Welcome back")}</h1>
      <p className="mu">{T("سجّل دخولك لمتابعة طلباتك.", "Log in to follow your requests.")}</p>
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <Field id="email" label={T("البريد الإلكتروني", "Email")} type="email" ac="email" lang={lang} />
        <Field
          id="password"
          label={T("كلمة المرور", "Password")}
          type="password"
          ac="current-password"
          lang={lang}
          extra={
            <Link className="tx" href="/forgot-password">
              {T("نسيتها؟", "Forgot it?")}
            </Link>
          }
        />
      </div>
      <Err m={state?.error} />
      <button type="submit" className="bp full" disabled={pending}>
        {pending ? T("جارٍ الدخول…", "Logging in…") : T("دخول", "Log in")}
      </button>
      <p className="alt">
        {T("ما عندك حساب؟", "No account?")}{" "}
        <Link className="tx" href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`}>
          {T("سجّل الآن", "Sign up now")}
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm({ next, defaultRole = "buyer", lang = "ar" }: { next?: string; defaultRole?: "buyer" | "seller"; lang?: Lang }) {
  const T = tr(lang);
  const [state, action, pending] = useFormAction(signUpAction, undefined);
  const ordering = Boolean(next && /^\/(order|brief)\b/.test(next));
  const [role, setRole] = useState<"buyer" | "seller">(ordering ? "buyer" : defaultRole);
  return (
    <form onSubmit={action} className="afx">
      <h1>
        {lang === "en" ? (
          "Create your Mutqen account"
        ) : (
          <>
            أنشئ حسابك في <em>متقن</em>
          </>
        )}
      </h1>
      <p className="mu">{ordering ? T("ملخص طلبك محفوظ. أنشئ حسابك وتكمل الدفع مباشرة.", "Your brief is saved. Create your account and go straight to payment.") : T("دقيقة وحدة وتبدأ.", "One minute and you’re in.")}</p>
      <input type="hidden" name="next" value={next ?? ""} />
      <input type="hidden" name="role" value={role} />
      <div>
        {!ordering && (
          <div className="fd">
            <span className="lb">{T("أبي أسجل كـ", "I’m signing up as")}</span>
            <div className="rls" role="radiogroup">
              {(
                [
                  ["buyer", T("عميل", "Client"), T("أبي أنجز شغلي", "I need work done")],
                  ["seller", T("مستقل", "Freelancer"), T("أبي أقدم خدماتي", "I want to offer my services")],
                ] as const
              ).map(([value, a, b]) => (
                <button key={value} type="button" role="radio" className="rl0" aria-checked={role === value} onClick={() => setRole(value)}>
                  <b>{a}</b>
                  <span>{b}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <Field id="name" label={T("الاسم", "Name")} type="text" ac="name" lang={lang} />
        <Field id="email" label={T("البريد الإلكتروني", "Email")} type="email" ac="email" lang={lang} />
        <Field id="password" label={T("كلمة المرور", "Password")} type="password" ac="new-password" lang={lang} min={8} />
      </div>
      <Err m={state?.error} />
      <button type="submit" className="bp full" disabled={pending}>
        {pending
          ? T("جارٍ إنشاء الحساب…", "Creating your account…")
          : role === "seller"
            ? T("أنشئ حسابي وابدأ التوثيق", "Create my account and start verification")
            : T("أنشئ حسابي", "Create my account")}
      </button>
      <p className="mu sm0">
        {T("بإنشاء الحساب أنت توافق على", "By creating an account you agree to the")}{" "}
        <Link className="tx" href="/terms" target="_blank">
          {T("الشروط", "Terms")}
        </Link>{" "}
        {T("و", "and")}{" "}
        <Link className="tx" href="/privacy" target="_blank">
          {T("الخصوصية", "Privacy")}
        </Link>
        .
      </p>
      <p className="alt">
        {T("عندك حساب؟", "Have an account?")}{" "}
        <Link className="tx" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>
          {T("سجّل دخولك", "Log in")}
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm({ lang = "ar" }: { lang?: Lang }) {
  const T = tr(lang);
  const [state, action, pending] = useFormAction(forgotPasswordAction, undefined);
  if (state?.sent)
    return (
      <div className="afx">
        <div className="okb" dangerouslySetInnerHTML={{ __html: ICON.ck }} />
        <h1>{lang === "en" ? "Check your email" : <>شيّك على <em>بريدك</em></>}</h1>
        <p className="mu">
          {T("إذا البريد مسجّل عندنا، وصلك رابط إعادة التعيين. الرابط صالح 30 دقيقة.", "If this email is registered with us, a reset link is on its way. The link works for 30 minutes.")}
        </p>
        <Link className="bp full" href="/login">
          {T("رجوع لتسجيل الدخول", "Back to log in")}
        </Link>
      </div>
    );
  return (
    <form onSubmit={action} className="afx">
      <h1>{T("نسيت كلمة المـرور؟", "Forgot your password?")}</h1>
      <p className="mu">{T("اكتب بريدك ونرسل لك رابط تعيّن منه كلمة جديدة.", "Enter your email and we’ll send you a link to set a new one.")}</p>
      <div>
        <Field id="email" label={T("البريد الإلكتروني", "Email")} type="email" ac="email" lang={lang} />
      </div>
      <Err m={state?.error} />
      <button type="submit" className="bp full" disabled={pending}>
        {pending ? T("يرسل…", "Sending…") : T("أرسل رابط إعادة التعيين", "Send reset link")}
      </button>
      <p className="alt">
        <Link className="tx" href="/login">
          {T("رجوع لتسجيل الدخول", "Back to log in")}
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token, lang = "ar" }: { token?: string; lang?: Lang }) {
  const T = tr(lang);
  const [state, action, pending] = useFormAction(resetPasswordAction, undefined);
  if (!token)
    return (
      <div className="afx">
        <h1>{T("كلمة مرور جديدة", "New password")}</h1>
        <p className="mu">
          {T("الرابط ناقص.", "The link is incomplete.")}{" "}
          <Link className="tx" href="/forgot-password">
            {T("اطلب رابط جديد", "Ask for a new link")}
          </Link>
        </p>
      </div>
    );
  if (state?.done)
    return (
      <div className="afx">
        <div className="okb" dangerouslySetInnerHTML={{ __html: ICON.ck }} />
        <h1>{T("تم تغيير كلمة المرور", "Your password is changed")}</h1>
        <Link className="bp full" href="/login">
          {T("سجّل دخولك", "Log in")}
        </Link>
      </div>
    );
  return (
    <form onSubmit={action} className="afx">
      <h1>{T("كلمة مرور جديدة", "New password")}</h1>
      <input type="hidden" name="token" value={token} />
      <div>
        <Field id="password" label={T("كلمة المرور الجديدة", "New password")} type="password" ac="new-password" lang={lang} min={8} />
        <Field id="confirm" label={T("أعد كتابتها", "Type it again")} type="password" ac="new-password" lang={lang} min={8} />
      </div>
      <Err m={state?.error} />
      <button type="submit" className="bp full" disabled={pending}>
        {pending ? T("يحفظ…", "Saving…") : T("غيّر كلمة المرور", "Change password")}
      </button>
    </form>
  );
}
