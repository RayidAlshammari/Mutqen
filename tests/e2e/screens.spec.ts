import { test, expect, type Page } from "@playwright/test";

/* Screenshots of the designer's final HTML pages, for review (saved under test-results/screens). */
const DIR = "test-results/screens";
const setPrefs = (page: Page, lang: string, theme: string) =>
  page.context().addCookies([
    { name: "mq_lang", value: lang, url: "http://localhost:3100" },
    { name: "mq_theme", value: theme, url: "http://localhost:3100" },
  ]);
const ready = (page: Page) => page.waitForFunction(() => Boolean((window as unknown as { MQ?: unknown }).MQ));

for (const lang of ["ar", "en"])
  for (const theme of ["light", "dark"])
    test(`home page ${lang} ${theme}`, async ({ browser }) => {
      // Still frames (reduced motion) show every section in its final state.
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", locale: "ar-SA" });
      const page = await ctx.newPage();
      await setPrefs(page, lang, theme);
      await page.goto("/");
      await ready(page);
      await expect(page.locator("#hands")).toBeVisible();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${DIR}/home-${lang}-${theme}-full.jpg`, fullPage: true, type: "jpeg", quality: 70 });
      await ctx.close();
    });

test("home page in motion and on a phone", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "ar-SA" });
  const page = await ctx.newPage();
  await setPrefs(page, "ar", "light");
  await page.goto("/");
  await ready(page);
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${DIR}/home-ar-light-hero.jpg`, type: "jpeg", quality: 70 });
  for (const id of ["#film", ".cats", ".how", ".best", ".why", "#join"]) {
    await page.locator(id).first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `${DIR}/home-ar-light-${id.replace(/\W/g, "")}.jpg`, type: "jpeg", quality: 70 });
  }
  await ctx.close();
});

for (const theme of ["light", "dark"])
  test(`inner pages ${theme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", locale: "ar-SA" });
    const page = await ctx.newPage();
    await setPrefs(page, "ar", theme);
    for (const [name, url] of [
      ["services", "/services"],
      ["brief", "/brief"],
      ["how", "/how-it-works"],
    ]) {
      await page.goto(url);
      await ready(page);
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${DIR}/${name}-${theme}.jpg`, fullPage: true, type: "jpeg", quality: 70 });
    }
    await ctx.close();
  });

/* Phones: iPhone widths, both languages and themes, and a scrolled page under the top bar. */
for (const width of [375, 390, 430])
  for (const lang of ["ar", "en"])
    for (const theme of ["light", "dark"]) {
      if (width !== 390 && (lang !== "ar" || theme !== "light")) continue;
      test(`phone ${width} ${lang} ${theme}`, async ({ browser }) => {
        const ctx = await browser.newContext({
          viewport: { width, height: 844 },
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: true,
          reducedMotion: "reduce",
          locale: "ar-SA",
        });
        const p = await ctx.newPage();
        await setPrefs(p, lang, theme);
        await p.goto("/");
        await ready(p);
        await p.waitForTimeout(1500);
        await p.screenshot({ path: `${DIR}/phone-${width}-${lang}-${theme}-home.jpg`, fullPage: true, type: "jpeg", quality: 60 });
        await p.goto("/services");
        await ready(p);
        await p.evaluate(() => window.scrollTo(0, 640));
        await p.waitForTimeout(800);
        await p.screenshot({ path: `${DIR}/phone-${width}-${lang}-${theme}-services-scrolled.jpg`, type: "jpeg", quality: 70 });
        await ctx.close();
      });
    }

/* iPhone with a notch: Chromium can emulate the safe area through CDP, so the top bar is checked below it. */
for (const [lang, theme] of [["ar", "light"], ["ar", "dark"], ["en", "dark"]] as const)
  test(`phone notch 390 ${lang} ${theme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
      locale: "ar-SA",
    });
    const p = await ctx.newPage();
    let notch = true;
    try {
      const cdp = await ctx.newCDPSession(p);
      await cdp.send("Emulation.setSafeAreaInsetsOverride" as never, { insets: { top: 59, bottom: 34 } } as never);
    } catch {
      notch = false;
    }
    await setPrefs(p, lang, theme);
    await p.goto("/");
    await ready(p);
    await p.waitForTimeout(1500);
    if (notch) {
      const pad = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector(".mq .top")!).paddingTop));
      expect(pad).toBeGreaterThanOrEqual(59);
    }
    await p.screenshot({ path: `${DIR}/notch-390-${lang}-${theme}-home${notch ? "" : "-nonotch"}.jpg`, type: "jpeg", quality: 70 });
    await p.goto("/services");
    await ready(p);
    await p.evaluate(() => window.scrollTo(0, 640));
    await p.waitForTimeout(800);
    await p.screenshot({ path: `${DIR}/notch-390-${lang}-${theme}-services-scrolled${notch ? "" : "-nonotch"}.jpg`, type: "jpeg", quality: 70 });
    await ctx.close();
  });

/* Arabic text uses Sakkal Kitab, English stays IBM Plex Sans. */
test("arabic font is Sakkal Kitab, english is IBM Plex Sans", async ({ page }) => {
  await setPrefs(page, "ar", "light");
  await page.goto("/");
  await ready(page);
  await page.evaluate(() => document.fonts.ready);
  const ar = await page.evaluate(() => ({
    body: getComputedStyle(document.querySelector(".mq-home, .mq main, #main .mq") ?? document.querySelector(".mq")!).fontFamily,
    loaded: [...document.fonts].some((f) => f.family.replace(/"/g, "") === "K" && f.status === "loaded"),
  }));
  expect(ar.body.startsWith("K")).toBeTruthy();
  expect(ar.loaded).toBeTruthy();
  await page.screenshot({ path: `${DIR}/font-ar-home.jpg`, type: "jpeg", quality: 75 });
  await page.goto("/services");
  await ready(page);
  await page.screenshot({ path: `${DIR}/font-ar-services.jpg`, type: "jpeg", quality: 75 });
  await setPrefs(page, "en", "light");
  await page.goto("/");
  await ready(page);
  const en = await page.evaluate(() => getComputedStyle(document.querySelector(".mq h1")!).fontFamily);
  expect(en.startsWith("P")).toBeTruthy();
});

/* Every page built from the designer's final HTML, desktop and phone. */
for (const [lang, theme, width] of [
  ["ar", "light", 1440],
  ["en", "dark", 1440],
  ["ar", "dark", 390],
  ["ar", "light", 390],
] as const)
  test(`designer pages ${lang} ${theme} ${width}`, async ({ browser }) => {
    const phone = width < 600;
    const ctx = await browser.newContext({
      viewport: { width, height: phone ? 844 : 900 },
      deviceScaleFactor: phone ? 2 : 1,
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: "reduce",
      locale: "ar-SA",
    });
    const page = await ctx.newPage();
    await setPrefs(page, lang, theme);
    await page.goto("/services?category=content");
    const svc = await page.locator('a[href^="/services/s_"]').first().getAttribute("href");
    await page.goto(svc!);
    const fl = await page.locator('a[href^="/freelancers/"]').first().getAttribute("href");
    const pages: [string, string][] = [
      ["cat-content", "/services?category=content"],
      ["cat-media", "/services?category=media"],
      ["cat-code", "/services?category=code"],
      ["service", svc!],
      ["freelancer", fl!],
      ["how2", "/how-it-works"],
      ["terms", "/terms"],
      ["privacy", "/privacy"],
      ["login", "/login"],
      ["signup", "/signup"],
      ["brief", "/brief"],
      ["404", "/no-such-page"],
    ];
    if (phone && theme === "light") pages.splice(5);
    for (const [name, url] of pages) {
      await page.goto(url);
      await ready(page);
      await expect(page.locator(".mq-page")).toBeVisible();
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${DIR}/pg-${name}-${lang}-${theme}-${width}.jpg`, fullPage: true, type: "jpeg", quality: phone ? 50 : 55 });
    }
    await ctx.close();
  });
