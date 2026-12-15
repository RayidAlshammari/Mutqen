import "server-only";
import type { BriefAsset, BriefQuestionRow, Category, StructuredBrief } from "@/db/schema";
import { CODE_TYPES, CONTENT_DEFAULTS, IDK, MEDIA_DEFAULTS, MEDIA_TYPES, estimateBrief, estimateText } from "./pricing";
import { CATEGORIES } from "./constants";
import { chatJSON, cleanText, detectCategory } from "./ai";

export type BriefQuestion = BriefQuestionRow;

export { IDK };

const BUSINESS: BriefQuestion = { id: "business", q: "وش نشاطك، ومين عملاؤك؟", hint: "مثال: مقهى مختص في حائل، عملاؤه شباب وعائلات", required: true, page: "scope" };

/**
 * Brief Questionnaire v1.0. Four pages, each with one job, in the order a freelancer needs
 * the information: the request (the first sentence), scope (drives price and time), look &
 * voice, then assets & must-haves. Wording and order are fixed: the client sees exactly this.
 * Required questions are the ones the flow or the price depends on.
 */
export const QUESTION_BANK: Record<Category, BriefQuestion[]> = {
  content: [
    BUSINESS,
    { id: "quantity", q: "كم قطعة تحتاج؟", options: ["8 منشورات", "12 منشور", "30 منشور (يومي لشهر)", IDK], hint: "أو اكتب العدد اللي تبيه", required: true, page: "scope" },
    { id: "platform", q: "لأي منصة؟", options: ["انستقرام", "تيك توك", "سناب", "إكس", "لينكدإن", IDK], multi: true, required: true, page: "scope" },
    { id: "includes", q: "تبي نص فقط، أو نص مع تصميم؟", options: ["نص فقط", "نص + تصميم", IDK], required: true, page: "scope" },
    { id: "purpose", q: "وش تبي المحتوى يحقق؟", options: ["تعريف بالنشاط", "حماس قبل افتتاح أو إطلاق", "زيادة الطلبات والمبيعات", "تفاعل ومتابعين"], page: "scope" },
    { id: "voice", q: "بأي لهجة ونبرة؟", options: ["سعودية بيضاء", "فصحى مبسطة", "نجدية", "حجازية", "إنجليزي"], page: "look" },
    { id: "must", q: "فيه شي لازم ينذكر أو ممنوع ينذكر؟", hint: "عروض، أسعار، مواعيد، كلمات ما تبيها", page: "assets" },
  ],
  media: [
    BUSINESS,
    { id: "type", q: "وش نوع العمل؟", options: [...MEDIA_TYPES], required: true, page: "scope" },
    { id: "quantity", q: "كم قطعة أو كم مدة؟", options: ["قطعة وحدة", "3 إلى 5", "6 إلى 10", IDK], hint: "أو اكتب: 6 تصاميم مربعة + 3 ستوري، فيديو 15 ثانية…", required: true, page: "scope" },
    { id: "use", q: "وين بينعرض؟", options: ["انستقرام", "تيك توك", "سناب", "مطبوعات", "الموقع", IDK], multi: true, required: true, page: "scope" },
    { id: "must", q: "فيه شي لازم يظهر أو ممنوع يظهر؟", hint: "نص معيّن، سعر، عرض، أشخاص، موسيقى", page: "assets" },
  ],
  code: [
    BUSINESS,
    { id: "type", q: "وش تبي ينبني؟", options: [...CODE_TYPES], required: true, page: "scope" },
    { id: "users", q: "مين بيستخدمه، ووش أهم ٣ أشياء يسويها فيه؟", hint: "مثال: العملاء يحجزون موعد، يدفعون، ويوصلهم تأكيد على الواتساب", required: true, page: "scope" },
    { id: "integrations", q: "يحتاج يرتبط بشي؟", options: ["الدفع الإلكتروني", "واتساب", "سلة", "زد", "Google Sheets", "لا، ما يحتاج"], multi: true, page: "scope" },
    { id: "must", q: "وش اللي يخليك تقول: هذا مضبوط؟", hint: "مثال: العميل يحجز موعد من الجوال في أقل من دقيقة. إجاباتك هنا هي اللي تعتمد عليها التسليم.", required: true, page: "scope" },
  ],
};

/** The asset list on the last page: per item, the client has it (and uploads it) or doesn't. */
export const ASSET_ITEMS: Record<Category, string[]> = {
  content: ["الشعار", "الهوية أو دليل الألوان", "صور المنتجات أو المكان", "محتوى أو نصوص جاهزة", "ملف آخر"],
  media: ["الشعار", "الهوية أو دليل الألوان", "صور المنتجات أو المكان", "محتوى أو نصوص جاهزة", "ملف آخر"],
  code: ["دومين", "استضافة", "تصميم", "محتوى وصور", "حسابات (سلة / زد / واتساب)", "ملف آخر"],
};

export type ResolvedAnswers = { values: Record<string, string>; suggested: string[] };

/** Fills "I don't know" with a concrete default (a catalog package), so no brief goes out without a count and a place. */
export function resolveAnswers(category: Category, raw: Record<string, string>): ResolvedAnswers {
  const values: Record<string, string> = {};
  const suggested: string[] = [];
  const idk = (v?: string) => !v || v.includes(IDK);
  // The "I don't know" option itself contains a comma, so remove it before splitting the picks.
  const clean = (v?: string) => (v ?? "").replaceAll(IDK, "").split("،").map((x) => x.trim()).filter(Boolean).join("، ");
  for (const [k, v] of Object.entries(raw)) if (v) values[k] = clean(v) || v;
  const suggest = (id: string, value: string) => {
    values[id] = value;
    suggested.push(value);
  };
  if (category === "content") {
    if (idk(raw.quantity) && !clean(raw.quantity)) suggest("quantity", CONTENT_DEFAULTS.quantity);
    if (idk(raw.platform) && !clean(raw.platform)) suggest("platform", CONTENT_DEFAULTS.platform);
    if (raw.includes?.includes(IDK)) suggest("includes", CONTENT_DEFAULTS.includes);
  }
  if (category === "media") {
    const type = MEDIA_TYPES.find((t) => clean(raw.type).includes(t));
    if (idk(raw.quantity) && !clean(raw.quantity)) suggest("quantity", type ? MEDIA_DEFAULTS[type] : "3 إلى 5 قطع");
    if (idk(raw.use) && !clean(raw.use)) suggest("use", "انستقرام");
  }
  return { values, suggested };
}

export function missingRequired(questions: BriefQuestion[], answers: Record<string, string>) {
  return questions.filter((q) => q.required && !answers[q.id]?.trim()).map((q) => q.q);
}

/** The bank for a category, with the business question pre-filled from the client's sentence. */
export function questionsFor(category: Category, business?: string): BriefQuestion[] {
  return QUESTION_BANK[category].map((q) => (q.id === "business" && business ? { ...q, prefill: business } : q));
}

/** Step 1: understand the request. The model only picks the category and reads the business out of the sentence; the questions are fixed (v1.0). */
export async function startBrief(input: string): Promise<{ category: Category; questions: BriefQuestion[]; source: "ai" | "fallback" }> {
  const fallbackCategory = detectCategory(input);
  const system = `أنت مسؤول حسابات في وكالة سعودية. عميل كتب احتياجه بجملة. مهمتك:
1) حدّد الفئة: content (محتوى مكتوب وسوشال)، media (تصميم، فيديو، صوت، صور)، code (مواقع، متاجر، بوتات، أتمتة).
2) استخرج من الجملة نشاط العميل وعملاءه إذا ذكرها، بعبارة قصيرة. إذا ما ذكرها اترك business فاضي. لا تخترع.
أعد JSON فقط: {"category":"content|media|code","business":"..."}`;
  const out = await chatJSON<{ category?: string; business?: string }>(system, input.slice(0, 1500));
  if (!out) return { category: fallbackCategory, questions: QUESTION_BANK[fallbackCategory], source: "fallback" };
  const category = (["content", "media", "code"] as const).includes(out.category as Category) ? (out.category as Category) : fallbackCategory;
  return { category, questions: questionsFor(category, cleanText(out.business ?? "", 200) || undefined), source: "ai" };
}

export type BriefInputs = {
  input: string;
  category: Category;
  answers: { id: string; q: string; a: string }[];
  style: string[];
  colors: string[];
  references: string[];
  assets: BriefAsset[];
};

const list = (v: unknown, max: number, len = 300) => (Array.isArray(v) ? v.map((x) => cleanText(x, len)).filter(Boolean).slice(0, max) : []);
const hasNumber = (t: string) => /[0-9٠-٩]/.test(t);

/** "عندي: الشعار · ما عندي: صور المنتجات" → one line for what the client provides, one for what they don't have. */
function haveLines(have?: string): string[] {
  if (!have) return [];
  return have
    .split("·")
    .map((p) => p.trim())
    .map((p) => (p.startsWith("عندي:") ? `يوفّره العميل: ${p.slice(5).trim()}` : p.startsWith("ما عندي:") ? `ما هو متوفر عند العميل: ${p.slice(8).trim()}` : p))
    .filter(Boolean);
}

function fallbackCompose(i: BriefInputs, r: ResolvedAnswers): StructuredBrief {
  const v = r.values;
  const mark = (x: string) => (r.suggested.includes(x) ? `${x} (اقتراح متقن، تقدر تعدّله)` : x);
  const look = [i.colors[0] ? `الألوان: ${i.colors[0]}` : "", i.style.length ? `الأسلوب: ${i.style.join("، ")}` : ""].filter(Boolean).join("، ");
  let deliverables: string[] = [];
  let acceptance: string[] = [];
  if (i.category === "content") {
    const design = (v.includes ?? "").includes("تصميم");
    deliverables = [
      `${mark(v.quantity)} على ${mark(v.platform)}، مع الكابشن والهاشتاقات${design ? " والتصميم" : ""}`,
      "عيّنة أولى من قطعتين لاعتماد النبرة قبل باقي القطع",
      "ملف واحد منظّم بكل القطع، جاهز للنشر",
    ];
    acceptance = [
      `العدد ${v.quantity} على ${v.platform}`,
      v.voice ? `اللهجة ${v.voice}` : "اللهجة والنبرة كما اتفقنا في العيّنة",
      "بدون أخطاء إملائية",
      v.must ? `يلتزم بالمطلوب: ${v.must}` : "يذكر النشاط وكيف يوصل له العميل",
    ];
  } else if (i.category === "media") {
    deliverables = [
      `${v.type}: ${mark(v.quantity)}`,
      `بمقاسات جاهزة لـ${mark(v.use)}`,
      "عيّنة أولى لاعتماد الاتجاه البصري",
      "الملفات المصدرية مع التسليم",
    ];
    acceptance = [
      `العدد ${v.quantity}، بمقاسات ${v.use}`,
      look ? `يلتزم بـ${look}` : (v.have ?? "").includes("شعار") ? "يلتزم بالشعار والهوية المرفقة" : "يلتزم بالاتجاه المعتمد في العيّنة",
      "النصوص والأسماء مكتوبة صح وواضحة",
      v.must ? `يلتزم بالمطلوب: ${v.must}` : "تسليم ملفات المصدر",
    ];
  } else {
    const integrations = v.integrations && !v.integrations.includes("لا، ما يحتاج") ? v.integrations : "";
    deliverables = [
      `${v.type} يخدم: ${v.users}`,
      ...(integrations ? [`الربط مع: ${integrations}`] : []),
      "عيّنة أولى: الصفحة أو المسار الأساسي يشتغل على رابط تجريبي",
      "الكود المصدري وشرح مكتوب للتشغيل",
    ];
    // The client's own definition of "done" comes first: it is the checklist the delivery is accepted against.
    acceptance = [
      ...(v.must ? v.must.split(/\n|،/).map((x) => x.trim()).filter(Boolean).slice(0, 3) : []),
      `الوظائف المذكورة تشتغل: ${v.users}`,
      "يشتغل على الجوال والكمبيوتر",
      ...(integrations ? [`الربط مع ${integrations} يشتغل فعلياً`] : []),
    ].slice(0, 5);
  }
  return {
    title: cleanText(i.input.split(/[.\n،!؟?]/)[0], 80) || `طلب ${CATEGORIES[i.category].label}`,
    category: i.category,
    goal: cleanText([v.business, v.purpose ?? v.type].filter(Boolean).join(" — ") || i.input, 600),
    deliverables,
    acceptance,
    clientProvides: haveLines(v.have),
    audience: v.business,
    tone: v.voice,
  };
}

/** A brief is only ready when a freelancer can count what to deliver and test it. */
function ensureMeasurable(b: StructuredBrief, r: ResolvedAnswers): StructuredBrief {
  if (b.category === "code") return b;
  const qty = r.values.quantity;
  const where = r.values.platform ?? r.values.use;
  const out = { ...b, deliverables: [...b.deliverables], acceptance: [...(b.acceptance ?? [])] };
  if (qty && !out.deliverables.some(hasNumber)) out.deliverables.unshift(`${qty}${where ? ` على ${where}` : ""}`);
  if (qty && !out.acceptance.some(hasNumber)) out.acceptance.unshift(`العدد ${qty}${where ? ` على ${where}` : ""}`);
  return out;
}

/** Step 2: turn the answers into a brief with deliverables and acceptance criteria. */
export async function composeBrief(i: BriefInputs): Promise<{ brief: StructuredBrief; source: "ai" | "fallback" }> {
  const raw = Object.fromEntries(i.answers.map((a) => [a.id, a.a]));
  const resolved = resolveAnswers(i.category, raw);
  // Price and time come from the pricing catalog, never from the model, so every brief quotes the same bands.
  const est = estimateBrief(i.category, raw);
  const priced = est ? { budgetHint: estimateText(est).price, timeline: estimateText(est).time } : {};
  const extras = { style: i.style, colors: i.colors, references: i.references, assets: i.assets, answers: i.answers.map(({ q, a }) => ({ q, a })) };
  const system = `أنت مسؤول حسابات في وكالة سعودية تكتب «ملخص طلب» يقرؤه مستقل وينفّذ منه بدون ما يرجع يسأل.
اكتب بلهجة سعودية بيضاء مختصرة. لا تخترع معلومات ما قالها العميل؛ إذا نقص شي مهم اكتبه في clientProvides كشيء يوفّره العميل.
أعد JSON فقط:
{"title":"عنوان قصير محدد","goal":"الهدف في جملتين: النشاط ووش يبي يحقق","deliverables":["مخرجات محددة بالعدد والمقاس والصيغة، 3 إلى 6"],"acceptance":["معايير قبول قابلة للتحقق بنعم أو لا، 3 إلى 5"],"clientProvides":["وش لازم يوفّره العميل"],"audience":"الجمهور","tone":"اللهجة والنبرة","timeline":"مدة معقولة","budgetHint":"نطاق سعر تقريبي بالريال"}
في طلبات البرمجة: إجابة العميل على «وش اللي يخليك تقول: هذا مضبوط؟» تدخل في معايير القبول كما هي.
معايير القبول هي اللي تحدد لاحقاً إن التعديل مشمول أو عمل إضافي، فخلها واضحة وما تحتمل تفسيرين.
لازم أول مخرج فيه العدد والمنصة أو المقاس بالأرقام. القيم في suggested_by_mutqen اقترحها متقن لأن العميل قال «ما أدري»: استخدمها واكتب بعدها «(اقتراح متقن، تقدر تعدّله)».`;
  const answers = i.answers.map((a) => ({ q: a.q, a: resolved.values[a.id] ?? a.a }));
  const user = JSON.stringify({ request: i.input.slice(0, 1500), category: CATEGORIES[i.category].label, answers, suggested_by_mutqen: resolved.suggested, style: i.style, colors: i.colors, has_files: i.assets.map((a) => a.label), references: i.references.length });
  const out = await chatJSON<Partial<StructuredBrief>>(system, user);
  const deliverables = list(out?.deliverables, 6);
  const acceptance = list(out?.acceptance, 5);
  if (!out || !out.title || deliverables.length < 2 || acceptance.length < 2) return { brief: { ...fallbackCompose(i, resolved), ...priced, ...extras }, source: "fallback" };
  return {
    source: "ai",
    brief: ensureMeasurable({
      title: cleanText(out.title, 120),
      category: i.category,
      goal: cleanText(out.goal, 600),
      deliverables,
      acceptance,
      clientProvides: list(out.clientProvides, 6),
      audience: cleanText(out.audience, 200) || undefined,
      tone: cleanText(out.tone, 120) || undefined,
      timeline: cleanText(out.timeline, 80) || undefined,
      budgetHint: cleanText(out.budgetHint, 80) || undefined,
      ...priced,
      ...extras,
    }, resolved),
  };
}
