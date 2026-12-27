import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { ICON } from "@/components/mq/marks";
import { MqLights } from "@/components/mq/mq-lights";
import { serviceImage } from "../_mq/kit";
import { BriefStart } from "@/components/brief-start";
import { db, schema } from "@/db";
import { getService } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";
import { readBriefKey } from "@/lib/brief-access";
import { relativeTime } from "@/lib/utils";

export const metadata = { title: "اطلب خدمة" };
export const dynamic = "force-dynamic";

const STEPS = [
  ["1", "جملة وحدة", "اكتب وش تحتاج بكلامك."],
  ["2", "أسئلة قصيرة", "عن النطاق والشكل والملفات، حسب نوع طلبك."],
  ["3", "ملخص واضح", "نكتب الملخص ومعايير القبول عنك، مع تقدير السعر والمدة."],
  ["4", "مرشحين يطابقون طلبك", "بسجلهم ونتيجة اختبارهم، وأنت تختار."],
];

export default async function BriefStartPage({ searchParams }: { searchParams: Promise<{ q?: string; service?: string; tier?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  // A freelancer account sells on Mutqen; the request flow is for clients.
  if (user?.role === "seller") redirect("/dashboard");
  const picked = sp.service ? await getService(sp.service) : null;
  const key = await readBriefKey();
  const mine = user ? eq(schema.brief.ownerId, user.id) : key ? and(eq(schema.brief.ownerKey, key), isNull(schema.brief.ownerId)) : null;
  const open = mine
    ? await db
        .select({ id: schema.brief.id, input: schema.brief.input, status: schema.brief.status, category: schema.brief.category, structured: schema.brief.structured, updatedAt: schema.brief.updatedAt })
        .from(schema.brief)
        .where(and(mine, inArray(schema.brief.status, ["draft", "ready", "managed"])))
        .orderBy(desc(schema.brief.updatedAt))
        .limit(3)
    : [];
  // Arrived from a service page with a finished brief for the same category: no need to answer the questions again.
  const reusable = picked?.service.active ? open.find((b) => b.status === "ready" && b.structured && b.category === picked.service.category) : undefined;
  const state = (st: string) => (st === "managed" ? "يديره متقن" : st === "ready" ? "جاهز" : "مسودة");
  return (
    <div className="mq mq-page">
      {/* The designer's request page (js/app.js pBrief) */}
      <section className="fr ph1 say">
        <canvas data-gl="5" data-s="6" />
        <div className="pw0 ctr">
          <h1>
            قل لنا وش <em>تحتاج</em>، <span className="l">والملخص علينا</span>
          </h1>
          <p>ما تحتاج تعرف كيف تكتب طلب لمستقل. جاوب على أسئلة قصيرة، ونطلّع لك ملخص يشتغل منه المستقل بدون ما يرجع يسألك.</p>
          {reusable && picked && (
            <div className="cd rdy">
              <div>
                <span className="mu">عندك ملخص جاهز</span>
                <b>{reusable.structured?.title}</b>
              </div>
              <Link className="bp" href={`/order/new?brief=${reusable.id}&service=${picked.service.id}${sp.tier ? `&tier=${sp.tier}` : ""}`}>
                اطلب بهذا الملخص
              </Link>
            </div>
          )}
          <BriefStart
            initial={sp.q?.slice(0, 2000)}
            serviceId={picked?.service.active ? picked.service.id : undefined}
            tier={sp.tier}
            picked={
              picked?.service.active ? (
                <div className="pkd">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/site/img/${serviceImage(picked.service)}.webp`} alt="" />
                  <div>
                    <b>{picked.service.title}</b>
                    <span>{picked.seller.displayName}</span>
                  </div>
                </div>
              ) : undefined
            }
          />
        </div>
      </section>
      <div className="pw">
        {open.length > 0 && (
          <section>
            <h2>
              أو كمّل ملخص <em>بدأته</em>
            </h2>
            <div className="dr0">
              {open.map((b) => (
                <Link key={b.id} className="cd" href={`/brief/${b.id}`}>
                  <b>{b.input}</b>
                  <span className="mu">
                    {state(b.status)} · {relativeTime(b.updatedAt)}
                  </span>
                  <span dangerouslySetInnerHTML={{ __html: ICON.ar }} />
                </Link>
              ))}
            </div>
          </section>
        )}
        <ol className="s4">
          {STEPS.map(([n, t, d]) => (
            <li key={n}>
              <b>{n}</b>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
      </div>
      <MqLights />
    </div>
  );
}
