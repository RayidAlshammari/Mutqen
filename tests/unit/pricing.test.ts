import { describe, expect, it } from "vitest";
import { IDK, estimateBrief } from "@/lib/pricing";

describe("brief estimate from the pricing catalog v1.0", () => {
  it("content: 12 posts by default, with design added per post", () => {
    expect(estimateBrief("content", { quantity: IDK, includes: "نص فقط" })).toMatchObject({ min: 300, max: 1200 });
    expect(estimateBrief("content", { quantity: IDK, includes: IDK })).toMatchObject({ min: 900, max: 3600 });
    expect(estimateBrief("content", { quantity: "8 منشورات", includes: "نص + تصميم" })).toMatchObject({ min: 600, max: 2400 });
  });

  it("media: the default follows the work type and matches a catalog package", () => {
    expect(estimateBrief("media", { type: "تصاميم سوشال", quantity: IDK })).toMatchObject({ min: 400, max: 1300 });
    expect(estimateBrief("media", { type: "شعار وهوية", quantity: IDK })).toMatchObject({ min: 1000, max: 3500 });
    expect(estimateBrief("media", { type: "شعار وهوية", quantity: "قطعة وحدة" })).toMatchObject({ min: 300, max: 1200 });
    expect(estimateBrief("media", { type: "فيديو قصير", quantity: "3 إلى 5" })).toMatchObject({ min: 300, max: 2500 });
    expect(estimateBrief("media", { type: "صور منتجات", quantity: IDK })).toMatchObject({ min: 200, max: 900 });
  });

  it("development: a landing page and a company website are priced apart", () => {
    expect(estimateBrief("code", { type: "صفحة هبوط" })).toMatchObject({ min: 600, max: 2500 });
    expect(estimateBrief("code", { type: "موقع تعريفي (حتى 5 صفحات)" })).toMatchObject({ min: 1500, max: 6000 });
  });

  it("returns nothing outside the catalog", () => {
    expect(estimateBrief("media", { type: "شي ثاني" })).toBeNull();
    expect(estimateBrief("code", {})).toBeNull();
  });
});
