import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";

/** Site language and theme, chosen with the header toggles (designer's final HTML: Arabic + English, light + dark). */
export type Lang = "ar" | "en";
export type Theme = "light" | "dark";

export const LANG_COOKIE = "mq_lang";
export const THEME_COOKIE = "mq_theme";

export const getPrefs = cache(async (): Promise<{ lang: Lang; theme: Theme }> => {
  const jar = await cookies();
  return {
    lang: jar.get(LANG_COOKIE)?.value === "en" ? "en" : "ar",
    theme: jar.get(THEME_COOKIE)?.value === "dark" ? "dark" : "light",
  };
});

/** Pick the Arabic or English copy. */
export const pick = (lang: Lang) => (ar: string, en: string) => (lang === "en" ? en : ar);
