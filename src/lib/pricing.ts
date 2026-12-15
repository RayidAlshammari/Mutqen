/**
 * Service Catalog & Pricing Benchmark v1.0 (15 Dec 2026), in SAR.
 * Min–max is the price band for freelancers on Mutqen. The brief shows an early estimate from
 * this band; the final price is always the package of the freelancer the client chooses.
 */
import type { Category } from "@/db/schema";

export const PRICING_VERSION = "1.0";
export const IDK = "ما أدري، اقترحوا علي";

type Band = { name: string; min: number; max: number; days: [number, number] };

export const CATALOG = {
  logo: { name: "تصميم شعار", min: 300, max: 1200, days: [3, 5] },
  identity: { name: "هوية بصرية مبدئية", min: 1000, max: 3500, days: [5, 8] },
  socialPost: { name: "تصميم منشور سوشال", min: 50, max: 200, days: [1, 1] },
  socialPack: { name: "باقة 8 تصاميم سوشال", min: 400, max: 1300, days: [3, 5] },
  profile: { name: "بروفايل شركة حتى 10 صفحات", min: 600, max: 2500, days: [4, 7] },
  reel: { name: "مونتاج ريلز حتى 60 ثانية", min: 100, max: 500, days: [1, 3] },
  videoAd: { name: "إعلان فيديو بالذكاء الاصطناعي 15 إلى 30 ثانية", min: 400, max: 1500, days: [2, 5] },
  voiceOver: { name: "تعليق صوتي حتى 60 ثانية", min: 100, max: 500, days: [1, 1] },
  productPhotos: { name: "5 صور منتجات بالذكاء الاصطناعي", min: 200, max: 900, days: [1, 3] },
  copy12: { name: "كتابة 12 منشور مع الكابشن", min: 300, max: 1200, days: [2, 4] },
  landing: { name: "صفحة هبوط", min: 600, max: 2500, days: [2, 5] },
  companySite: { name: "موقع تعريفي حتى 5 صفحات", min: 1500, max: 6000, days: [5, 10] },
  store: { name: "تجهيز متجر سلة أو زد", min: 1000, max: 5000, days: [4, 10] },
  chatbot: { name: "شات بوت خدمة عملاء", min: 1500, max: 6000, days: [4, 10] },
  automation: { name: "أتمتة بين الأنظمة", min: 700, max: 2800, days: [2, 7] },
  dashboard: { name: "لوحة بيانات من ملفات Excel", min: 1200, max: 5000, days: [4, 12] },
} satisfies Record<string, Band>;

/** Brief options that map to a catalog line. Labels are exactly what the client taps. */
export const MEDIA_TYPES = ["شعار وهوية", "تصاميم سوشال", "بروفايل شركة", "فيديو قصير", "إعلان فيديو أو موشن", "صور منتجات", "تعليق صوتي"] as const;
export const CODE_TYPES = ["صفحة هبوط", "موقع تعريفي (حتى 5 صفحات)", "متجر إلكتروني", "شات بوت", "أتمتة بين أنظمة", "لوحة بيانات"] as const;

const CODE_LINE: Record<(typeof CODE_TYPES)[number], keyof typeof CATALOG> = {
  "صفحة هبوط": "landing",
  "موقع تعريفي (حتى 5 صفحات)": "companySite",
  "متجر إلكتروني": "store",
  "شات بوت": "chatbot",
  "أتمتة بين أنظمة": "automation",
  "لوحة بيانات": "dashboard",
};

/** What Mutqen proposes when the client answers "I don't know": each one is a catalog package. */
export const MEDIA_DEFAULTS: Record<(typeof MEDIA_TYPES)[number], string> = {
  "شعار وهوية": "شعار + لوحة ألوان وخطوط + 5 قوالب سوشال",
  "تصاميم سوشال": "8 تصاميم",
  "بروفايل شركة": "بروفايل واحد حتى 10 صفحات",
  "فيديو قصير": "فيديو واحد من 15 إلى 30 ثانية بمقاس 9:16",
  "إعلان فيديو أو موشن": "إعلان فيديو واحد من 15 إلى 30 ثانية",
  "صور منتجات": "5 صور منتجات",
  "تعليق صوتي": "تعليق صوتي واحد حتى 60 ثانية",
};
export const CONTENT_DEFAULTS = { quantity: "12 منشور", platform: "انستقرام", includes: "نص + تصميم بسيط بقالب ثابت" };

export type Estimate = { min: number; max: number; daysMin: number; daysMax: number; basis: string };

const toLatin = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
const firstNumber = (s: string) => {
  const m = toLatin(s).match(/\d+/);
  return m ? Number(m[0]) : null;
};
const round = (n: number) => Math.max(50, Math.round(n / 50) * 50);
const isIdk = (v?: string) => !v?.trim() || v.includes(IDK);

/** "3 إلى 5" → [3, 5]; "قطعة وحدة" → [1, 1]; "6 تصاميم" → [6, 6]. */
function countRange(v: string | undefined): [number, number] | null {
  if (!v) return null;
  if (["قطعة وحدة", "واحد", "وحدة"].some((w) => v.includes(w))) return [1, 1];
  const nums = toLatin(v).match(/\d+/g)?.map(Number) ?? [];
  if (v.includes("إلى") && nums.length >= 2) return [nums[0], nums[1]];
  return nums.length ? [nums[0], nums[0]] : null;
}

function scaled(b: Band, lo: number, hi: number, perUnit: number): Estimate {
  const fLo = lo / perUnit;
  const fHi = hi / perUnit;
  const dayF = Math.max(1, fHi);
  return {
    min: round(b.min * fLo),
    max: round(b.max * fHi),
    daysMin: b.days[0],
    daysMax: Math.ceil(b.days[1] * (dayF > 1 ? Math.sqrt(dayF) : 1)),
    basis: b.name,
  };
}

function add(a: Estimate, b: Estimate, basis: string): Estimate {
  return { min: a.min + b.min, max: a.max + b.max, daysMin: a.daysMin + b.daysMin, daysMax: a.daysMax + b.daysMax, basis };
}

/**
 * An early price and time range for the brief, from the catalog. Answers are the client's raw
 * picks ("ما أدري، اقترحوا علي" included). Returns null when the request is outside the catalog.
 */
export function estimateBrief(category: Category, answers: Record<string, string | undefined>): Estimate | null {
  if (category === "content") {
    const n = isIdk(answers.quantity) ? 12 : firstNumber(answers.quantity ?? "") ?? 12;
    const copy = scaled(CATALOG.copy12, n, n, 12);
    const includes = answers.includes ?? "";
    const design = includes.includes("تصميم") || includes.includes(IDK);
    if (!design) return copy;
    const per = CATALOG.socialPost;
    const designPart: Estimate = { min: round(per.min * n), max: round(per.max * n), daysMin: 1, daysMax: Math.ceil(n / 4), basis: per.name };
    return add(copy, designPart, `كتابة ${n} منشور مع التصميم`);
  }
  if (category === "media") {
    const type = MEDIA_TYPES.find((t) => answers.type?.includes(t));
    if (!type) return null;
    const idk = isIdk(answers.quantity);
    const range = idk ? null : countRange(answers.quantity);
    const [lo, hi] = range ?? [1, 1];
    switch (type) {
      case "شعار وهوية":
        return !idk && hi === 1 ? scaled(CATALOG.logo, 1, 1, 1) : scaled(CATALOG.identity, 1, 1, 1);
      case "تصاميم سوشال":
        if (idk || !range) return scaled(CATALOG.socialPack, 8, 8, 8);
        return hi >= 6 ? scaled(CATALOG.socialPack, lo, hi, 8) : scaled(CATALOG.socialPost, lo, hi, 1);
      case "بروفايل شركة":
        return scaled(CATALOG.profile, 1, 1, 1);
      case "فيديو قصير":
        return scaled(CATALOG.reel, lo, hi, 1);
      case "إعلان فيديو أو موشن":
        return scaled(CATALOG.videoAd, lo, hi, 1);
      case "صور منتجات":
        return idk || !range ? scaled(CATALOG.productPhotos, 5, 5, 5) : scaled(CATALOG.productPhotos, Math.max(lo, 1), Math.max(hi, 1), 5);
      case "تعليق صوتي":
        return scaled(CATALOG.voiceOver, lo, hi, 1);
    }
  }
  if (category === "code") {
    const type = CODE_TYPES.find((t) => answers.type?.includes(t));
    return type ? scaled(CATALOG[CODE_LINE[type]], 1, 1, 1) : null;
  }
  return null;
}

const ar = (n: number) => n.toLocaleString("ar-SA");
export const estimateText = (e: Estimate) => ({
  price: e.min === e.max ? `${ar(e.min)} ر.س` : `${ar(e.min)} إلى ${ar(e.max)} ر.س`,
  time: e.daysMin === e.daysMax ? `${ar(e.daysMin)} أيام` : `${ar(e.daysMin)} إلى ${ar(e.daysMax)} أيام`,
});
