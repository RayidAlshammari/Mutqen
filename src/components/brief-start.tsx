"use client";

import { useRef } from "react";
import { useFormAction } from "./use-form-action";
import { startBriefAction } from "@/app/actions/brief";

/* The request box in the designer's markup (js/app.js pBrief: .sayb). */
const EXAMPLES = [
  "أبي شعار وهوية لمقهى مختص بفتحه في حائل",
  "أبي 12 منشور انستقرام لمحل حلويات قبل العيد",
  "أبي صفحة هبوط لدورة تدريبية مع نموذج تسجيل",
  "أبي فيديو قصير 15 ثانية يعرّف بمنتجي الجديد",
];

export function BriefStart({ initial, serviceId, tier, picked }: { initial?: string; serviceId?: string; tier?: string; picked?: React.ReactNode }) {
  const [state, onSubmit, pending] = useFormAction(startBriefAction, undefined);
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <form onSubmit={onSubmit} className="cd sayb bd" id="say">
      {picked}
      {serviceId && <input type="hidden" name="serviceId" value={serviceId} />}
      {tier && <input type="hidden" name="tier" value={tier} />}
      <label htmlFor="need">وش تحتاج؟ اكتبها بجملة وحدة</label>
      <textarea
        ref={ref}
        id="need"
        name="text"
        rows={2}
        required
        minLength={8}
        maxLength={2000}
        defaultValue={state?.input ?? initial}
        placeholder="مثال: أبي شعار وهوية لمقهى مختص بفتحه في حائل"
      />
      {state?.error ? (
        <p className="er" role="alert">
          {state.error}
        </p>
      ) : null}
      {!serviceId && (
        <div className="exs">
          {EXAMPLES.map((e) => (
            <button
              key={e}
              type="button"
              className="chip"
              onClick={() => {
                if (ref.current) {
                  ref.current.value = e;
                  ref.current.focus();
                }
              }}
            >
              {e}
            </button>
          ))}
        </div>
      )}
      <div className="rw sb">
        <p className="mu">ما تحتاج تكتب تفاصيل. بنسألك أسئلة قصيرة حسب طلبك، ونكتب الملخص عنك.</p>
        <button type="submit" className="bp" disabled={pending}>
          {pending ? "نجهّز أسئلتك…" : "التالي"}
        </button>
      </div>
    </form>
  );
}
