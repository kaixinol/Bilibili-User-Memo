// Bilibili only serves these exact, case-sensitive first path segments as
// locales; anything else is a real page path (e.g. search.bilibili.com/all).
export const BILI_LOCALE_CODES = [
  "zh-Hans", "zh-Hant", "en", "ja", "th", "ar", "pt", "es",
  "id", "ms", "ru", "tr", "vi",
] as const;

export const BILI_LOCALE_SEGMENT = `(?:${BILI_LOCALE_CODES.join("|")})/`;

const LOCALE_CODES = new Set<string>(BILI_LOCALE_CODES);

export function stripBiliLocale(rawUrl: string): string {
  const url = new URL(rawUrl);
  const segments = url.pathname.split("/");
  if (!LOCALE_CODES.has(segments[1] ?? "")) return rawUrl;

  segments.splice(1, 1);
  url.pathname = segments.join("/");
  return url.href;
}
