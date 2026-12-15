"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { composeBriefAction } from "@/app/actions/brief";
import type { BriefAsset, BriefQuestionRow, Category } from "@/db/schema";
import { PALETTES, PALETTE_EXTRA, STYLE_CHOICES } from "@/lib/constants";
import { IDK, estimateBrief, estimateText } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { Button, FormError, Input, Textarea } from "./ui";
import { useUpload } from "./upload-field";

type Question = BriefQuestionRow;
type Answer = { picked: string[]; other: string };
export type WizardInitial = { answers: Record<string, string>; style: string[]; colors: string[]; references: string[]; assets: BriefAsset[]; have?: string };

const PAGE_TITLES = { scope: "النطاق", look: "الشكل والنبرة", assets: "الملفات والملاحظات" } as const;
type PageKey = keyof typeof PAGE_TITLES;

const chip = (on: boolean) =>
  cn("rounded-xl px-3.5 py-2 text-sm font-medium ring-1 transition", on ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-stone-800 ring-sand-300 hover:bg-sand-100");

function splitInitial(q: Question, value: string | undefined): Answer {
  if (!value) return { picked: [], other: q.options ? "" : (q.prefill ?? "") };
  if (!q.options) return { picked: [], other: value };
  // Options can contain a comma themselves ("ما أدري، اقترحوا علي"), so take whole options out first.
  let rest = value;
  const picked: string[] = [];
  for (const o of q.options) {
    if (rest.includes(o)) {
      picked.push(o);
      rest = rest.replace(o, "");
    }
  }
  return { picked, other: rest.split("،").map((p) => p.trim()).filter(Boolean).join("، ") };
}

/** "عندي: الشعار، دومين · ما عندي: استضافة" → per-item marks. */
function parseHave(have: string | undefined, items: string[]): Record<string, "yes" | "no"> {
  const out: Record<string, "yes" | "no"> = {};
  if (!have) return out;
  const [yes = "", no = ""] = have.split("·").map((p) => p.trim());
  for (const i of items) {
    if (yes.startsWith("عندي:") && yes.includes(i)) out[i] = "yes";
    else if ((no.startsWith("ما عندي:") && no.includes(i)) || (yes.startsWith("ما عندي:") && yes.includes(i))) out[i] = "no";
  }
  return out;
}

export function BriefWizard({
  briefId,
  category,
  input,
  questions,
  initial,
  uploads,
  assetItems,
}: {
  briefId: string;
  category: Category;
  input: string;
  questions: Question[];
  initial: WizardInitial;
  uploads: boolean;
  assetItems: string[];
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, Answer>>(() => Object.fromEntries(questions.map((q) => [q.id, splitInitial(q, initial.answers[q.id])])));
  const [style, setStyle] = useState<string[]>(initial.style);
  const [palette, setPalette] = useState<string | null>(initial.colors[0] ?? null);
  const [refs, setRefs] = useState<string[]>([...initial.references, "", ""].slice(0, 2));
  const [assets, setAssets] = useState<BriefAsset[]>(initial.assets);
  const [has, setHas] = useState<Record<string, "yes" | "no">>(() => {
    const marks = parseHave(initial.have, assetItems);
    for (const a of initial.assets) if (assetItems.includes(a.label)) marks[a.label] = "yes";
    return marks;
  });
  const [linkFor, setLinkFor] = useState<Record<string, string>>({});
  const [uploadLabel, setUploadLabel] = useState(assetItems[0]);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const { send, busy, error: uploadError } = useUpload(`briefs/${briefId}`);

  const valueOf = (q: Question) => {
    const a = answers[q.id];
    return [...a.picked, a.other.trim()].filter(Boolean).join("، ");
  };
  const raw = Object.fromEntries(questions.map((q) => [q.id, valueOf(q)]));
  const pageOf = (q: Question): PageKey => q.page ?? "scope";
  // Style, colors and references only matter when design is part of the order.
  const includes = raw.includes ?? "";
  const wantsDesign = category === "media" || (category === "content" && (/تصميم/.test(includes) || includes.includes(IDK))) || (category === "code" && !questions.some((q) => q.page));
  const lookQuestions = questions.filter((q) => pageOf(q) === "look");
  const steps = useMemo<PageKey[]>(() => ["scope", ...(lookQuestions.length || wantsDesign ? (["look"] as const) : []), "assets"], [lookQuestions.length, wantsDesign]);
  const current = steps[Math.min(step, steps.length - 1)];
  const scopeQuestions = questions.filter((q) => pageOf(q) === "scope");
  const estimate = estimateBrief(category, raw);
  const answered = scopeQuestions.filter((q) => valueOf(q)).length;

  function toggle(q: Question, option: string) {
    setAnswers((s) => {
      const a = s[q.id];
      const picked = q.multi ? (a.picked.includes(option) ? a.picked.filter((p) => p !== option) : [...a.picked, option]) : a.picked.includes(option) ? [] : [option];
      return { ...s, [q.id]: { ...a, picked } };
    });
  }

  function addAsset(url: string, label: string) {
    try {
      const u = new URL(url.trim());
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
    } catch {
      setError("الرابط لازم يبدأ بـ https://");
      return false;
    }
    setError(null);
    setAssets((a) => [...a, { label, url: url.trim() }].slice(0, 8));
    return true;
  }

  function haveSummary() {
    const yes = assetItems.filter((i) => has[i] === "yes");
    const no = assetItems.filter((i) => has[i] === "no");
    return [yes.length ? `عندي: ${yes.join("، ")}` : "", no.length ? `ما عندي: ${no.join("، ")}` : ""].filter(Boolean).join(" · ");
  }

  function next() {
    setError(null);
    const missing = questions.filter((q) => pageOf(q) === current && q.required && !valueOf(q));
    if (missing.length) {
      setError(`جاوب على: ${missing.map((q) => q.q).join("، ")}.${missing.some((q) => q.options?.includes(IDK)) ? " إذا ما تدري اختر «ما أدري، اقترحوا علي»." : ""}`);
      return;
    }
    if (step < steps.length - 1) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    start(async () => {
      const res = await composeBriefAction(briefId, {
        answers: questions.map((q) => ({ id: q.id, a: valueOf(q) })).filter((a) => a.a),
        have: haveSummary() || undefined,
        style: wantsDesign ? style : [],
        colors: wantsDesign && palette ? [palette] : [],
        references: wantsDesign ? refs.map((r) => r.trim()).filter(Boolean) : [],
        assets,
      });
      if (res?.error) setError(res.error);
      else router.refresh();
    });
  }

  const renderQuestion = (q: Question, n: number) => (
    <fieldset key={q.id} className="rounded-2xl bg-white p-5 ring-1 ring-sand-200">
      <legend className="float-right mb-3 w-full font-bold text-brand-950">
        <span className="ml-2 text-brand-600">{n.toLocaleString("ar-SA")}.</span>
        {q.q}
        {q.required && <span className="mr-1 text-red-600" aria-label="مطلوب">*</span>}
        {q.multi && <span className="mr-2 text-xs font-normal text-stone-500">(تقدر تختار أكثر من واحد)</span>}
      </legend>
      {q.options ? (
        <div className="clear-both space-y-3">
          <div className="flex flex-wrap gap-2">
            {q.options.map((o) => (
              <button key={o} type="button" aria-pressed={answers[q.id].picked.includes(o)} onClick={() => toggle(q, o)} className={chip(answers[q.id].picked.includes(o))}>
                {o}
              </button>
            ))}
          </div>
          <Input aria-label={`${q.q} — إجابة أخرى`} value={answers[q.id].other} onChange={(e) => setAnswers((s) => ({ ...s, [q.id]: { ...s[q.id], other: e.target.value } }))} maxLength={300} placeholder={q.hint ?? "شي ثاني؟ اكتبه هنا (اختياري)"} />
        </div>
      ) : (
        <>
          <Textarea aria-label={q.q} className="clear-both min-h-20" rows={2} maxLength={600} value={answers[q.id].other} onChange={(e) => setAnswers((s) => ({ ...s, [q.id]: { ...s[q.id], other: e.target.value } }))} placeholder={q.hint} />
          {q.prefill && answers[q.id].other === q.prefill && <p className="mt-2 text-xs text-stone-500">عبّيناها من جملتك. تأكد منها أو عدّلها.</p>}
        </>
      )}
    </fieldset>
  );

  let n = 0;
  const numbered = (qs: Question[]) => qs.map((q) => renderQuestion(q, ++n));
  // Numbering runs across pages, so the client always knows where they are.
  const before = (page: PageKey) => steps.slice(0, steps.indexOf(page)).reduce((s, p) => s + questions.filter((q) => pageOf(q) === p).length, 0);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-brand-50 px-5 py-4 ring-1 ring-brand-100">
        <p className="text-xs font-semibold text-brand-700">طلبك</p>
        <p className="mt-1 leading-7 text-brand-950">{input}</p>
      </div>

      <ol className="flex items-center gap-2 text-sm" aria-label="خطوات الملخص">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold", i < step ? "bg-brand-700 text-white" : i === step ? "bg-brand-700 text-white ring-4 ring-brand-100" : "bg-sand-200 text-stone-600")}>{i < step ? "✓" : (i + 1).toLocaleString("ar-SA")}</span>
            <span className={cn("font-semibold", i === step ? "text-brand-950" : "text-stone-500")}>{PAGE_TITLES[s]}</span>
            {i < steps.length - 1 && <span className="h-px flex-1 bg-sand-300" />}
          </li>
        ))}
      </ol>

      {current === "scope" && (
        <div className="space-y-6">
          {numbered(scopeQuestions)}
          {estimate && (
            <div className="rounded-2xl bg-saffron-50/70 p-5 ring-1 ring-saffron-200" aria-live="polite">
              <p className="text-xs font-semibold text-stone-600">تقدير مبدئي</p>
              <p className="mt-1 text-lg font-bold text-brand-950">
                {estimateText(estimate).price} · خلال {estimateText(estimate).time}
              </p>
              <p className="mt-1 text-xs leading-6 text-stone-600">على أساس: {estimate.basis}. السعر النهائي هو سعر باقة المستقل اللي تختاره.</p>
            </div>
          )}
        </div>
      )}

      {current === "look" && (
        <div className="space-y-6">
          {(() => {
            n = before("look");
            return numbered(lookQuestions);
          })()}
          {wantsDesign && (
            <>
              <div className="rounded-2xl bg-white p-5 ring-1 ring-sand-200">
                <p className="font-bold text-brand-950">أي اتجاه أقرب لذوقك؟</p>
                <p className="mt-1 text-sm text-stone-600">اختر من كل سطر اللي يشبهك. إذا ما يفرق معك، اتركه.</p>
                <div className="mt-4 space-y-2">
                  {STYLE_CHOICES.map(([a, b]) => (
                    <div key={a} className="grid grid-cols-2 gap-2">
                      {[a, b].map((v) => (
                        <button key={v} type="button" aria-pressed={style.includes(v)} onClick={() => setStyle((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s.filter((x) => x !== a && x !== b), v]))} className={cn(chip(style.includes(v)), "py-3")}>
                          {v}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl bg-white p-5 ring-1 ring-sand-200">
                <p className="font-bold text-brand-950">أي ألوان أقرب للي في بالك؟</p>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {PALETTES.map((p) => (
                    <button key={p.name} type="button" aria-pressed={palette === p.name} onClick={() => setPalette(palette === p.name ? null : p.name)} className={cn("overflow-hidden rounded-xl text-right ring-1 transition", palette === p.name ? "ring-2 ring-brand-600" : "ring-sand-300 hover:ring-brand-300")}>
                      <span className="flex h-12">
                        {p.colors.map((c) => (
                          <span key={c} className="flex-1" style={{ background: c }} />
                        ))}
                      </span>
                      <span className="block px-3 py-2 text-sm font-medium">{p.name}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {PALETTE_EXTRA.map((p) => (
                    <button key={p} type="button" aria-pressed={palette === p} onClick={() => setPalette(palette === p ? null : p)} className={chip(palette === p)}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl bg-white p-5 ring-1 ring-sand-200">
                <p className="font-bold text-brand-950">فيه شغل شفته وأعجبك؟ (روابط، اختياري)</p>
                <p className="mt-1 text-sm text-stone-600">رابط حساب انستقرام، موقع، أو تصميم. المثال يختصر على المستقل نص الطريق.</p>
                <div className="mt-3 space-y-2">
                  {refs.map((r, i) => (
                    <Input key={i} dir="ltr" inputMode="url" aria-label={`مرجع ${i + 1}`} value={r} onChange={(e) => setRefs((s) => s.map((x, j) => (j === i ? e.target.value : x)))} placeholder="https://" />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {current === "assets" && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white p-5 ring-1 ring-sand-200">
            <p className="font-bold text-brand-950">عندك ملفات تساعد المستقل؟</p>
            <p className="mt-1 text-sm leading-6 text-stone-600">لكل بند: إذا عندك ارفعه أو حط رابطه، وإذا ما عندك قلنا. المستقل يعرف من البداية وش بيجهّز بنفسه.</p>
            {uploads && (
              <input
                ref={fileInput}
                type="file"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  const url = await send(f);
                  if (url) addAsset(url, uploadLabel);
                }}
              />
            )}
            <ul className="mt-4 divide-y divide-sand-200">
              {assetItems.map((item) => {
                const mine = assets.map((a, i) => ({ a, i })).filter(({ a }) => a.label === item);
                return (
                  <li key={item} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-brand-950">{item}</span>
                      <span className="flex gap-2">
                        <button type="button" aria-pressed={has[item] === "yes"} onClick={() => setHas((s) => ({ ...s, [item]: "yes" }))} className={chip(has[item] === "yes")}>
                          عندي، أرفعه
                        </button>
                        <button type="button" aria-pressed={has[item] === "no"} onClick={() => setHas((s) => ({ ...s, [item]: "no" }))} className={chip(has[item] === "no")}>
                          ما عندي
                        </button>
                      </span>
                    </div>
                    {has[item] === "yes" && (
                      <div className="mt-3 space-y-2">
                        {mine.map(({ a, i }) => (
                          <div key={a.url + i} className="flex items-center justify-between gap-3 rounded-xl bg-sand-50 px-3 py-2 text-sm ring-1 ring-sand-200">
                            <span className="ltr min-w-0 truncate text-xs text-stone-600">{a.url}</span>
                            <button type="button" onClick={() => setAssets((s) => s.filter((_, j) => j !== i))} className="shrink-0 text-xs font-semibold text-red-700 hover:underline">
                              احذف
                            </button>
                          </div>
                        ))}
                        <div className="flex flex-wrap gap-2">
                          {uploads && (
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={busy}
                              onClick={() => {
                                setUploadLabel(item);
                                fileInput.current?.click();
                              }}
                            >
                              {busy && uploadLabel === item ? "يرفع…" : "ارفع ملف"}
                            </Button>
                          )}
                          <div className="flex min-w-60 flex-1 gap-2">
                            <Input dir="ltr" inputMode="url" aria-label={`رابط: ${item}`} value={linkFor[item] ?? ""} onChange={(e) => setLinkFor((s) => ({ ...s, [item]: e.target.value }))} placeholder={uploads ? "أو حط رابط (Drive, Figma…)" : "رابط الملف (Google Drive, Figma…)"} />
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={!linkFor[item]?.trim()}
                              onClick={() => {
                                if (addAsset(linkFor[item] ?? "", item)) setLinkFor((s) => ({ ...s, [item]: "" }));
                              }}
                            >
                              أضف
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {uploadError && <p className="mt-2 text-xs text-red-700">{uploadError}</p>}
          </div>
          {(() => {
            n = before("assets");
            return numbered(questions.filter((q) => pageOf(q) === "assets"));
          })()}
        </div>
      )}

      <FormError message={error} />
      <div className="flex items-center justify-between gap-3">
        {step > 0 ? (
          <Button type="button" variant="ghost" onClick={() => setStep(step - 1)} disabled={pending}>
            رجوع
          </Button>
        ) : (
          <span className="text-xs text-stone-500">
            جاوبت على {answered.toLocaleString("ar-SA")} من {scopeQuestions.length.toLocaleString("ar-SA")}
          </span>
        )}
        <Button type="button" size="lg" onClick={next} disabled={pending || busy}>
          {pending ? "متقن يكتب الملخص…" : step < steps.length - 1 ? "التالي" : "جهّز الملخص"}
        </Button>
      </div>
    </div>
  );
}
