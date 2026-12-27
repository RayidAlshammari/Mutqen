import Link from "next/link";
import type { Category } from "@/db/schema";
import { CATEGORIES } from "@/lib/constants";
import { daysLabel, sar } from "@/lib/utils";
import { Avatar, Stars, ToolChip, VerifiedBadge } from "./ui";

export type ServiceCardProps = {
  id: string;
  title: string;
  category: Category;
  aiTools: string[];
  minPrice: number;
  minDeliveryDays: number;
  ratingAvg: number;
  ratingCount: number;
  sellerName: string;
  sellerStatus?: string;
};

/* Category photos from the designer's handover (04_Images). */
const COVER_IMAGE: Record<Category, string> = {
  content: "/brand/field-content.webp",
  media: "/brand/field-media.webp",
  code: "/brand/field-code.webp",
};

export function ServiceCover({ category, title, className = "", tag = false }: { category: Category; title: string; className?: string; tag?: boolean }) {
  return (
    <div
      className={`relative flex items-end overflow-hidden bg-night bg-cover bg-center p-4 ${className}`}
      style={{ backgroundImage: `linear-gradient(0deg, rgb(3 12 22 / 0.78), rgb(3 12 22 / 0.05) 55%), url(${COVER_IMAGE[category]})` }}
    >
      {tag ? (
        <span className="absolute right-3 top-3 rounded-full bg-white px-3 py-0.5 text-sm font-semibold text-ink">{CATEGORIES[category].label}</span>
      ) : (
        <span className="relative line-clamp-2 text-lg font-bold leading-7 text-white drop-shadow">{title}</span>
      )}
    </div>
  );
}

export function ServiceCard(s: ServiceCardProps) {
  return (
    <Link
      href={`/services/${s.id}`}
      className="lift group flex flex-col rounded-2xl bg-sand-100 p-2.5 pb-4 hover:shadow-[0_26px_50px_-30px_rgba(0,50,60,0.5)]"
    >
      <ServiceCover category={s.category} title={CATEGORIES[s.category].label} tag className="aspect-[1.62] rounded-[18px]" />
      <div className="flex flex-1 flex-col px-2.5 pt-4">
        <div className="mb-2 flex items-center gap-2">
          <Avatar name={s.sellerName} size={28} />
          <span className="truncate text-sm font-semibold text-stone-700">{s.sellerName}</span>
          {s.sellerStatus === "approved" && <VerifiedBadge small />}
        </div>
        <h3 className="line-clamp-2 text-lg font-bold leading-8 text-brand-950">{s.title}</h3>
        <div className="mt-2 flex flex-wrap gap-1">
          {s.aiTools.slice(0, 3).map((t) => (
            <ToolChip key={t} name={t} />
          ))}
        </div>
        <div className="mt-auto flex items-end justify-between border-t-[1.5px] border-sand-200 pt-3 mt-4">
          <Stars value={s.ratingAvg} count={s.ratingCount} />
          <div className="text-left">
            <p className="text-[11px] text-stone-500">يبدأ من · {daysLabel(s.minDeliveryDays)}</p>
            <p className="text-xl font-bold text-brand-950">{sar(s.minPrice)}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
