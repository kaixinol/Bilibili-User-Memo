import { getGmValue } from "@/utils/gm-storage";

export type ThemeMode = "auto" | "dark" | "light";

export const THEME_MODE_KEY = "panelPrefs:theme.mode";

const LEGACY_IS_DARK_KEY = "panelPrefs:theme.isDark";
const THEME_CLASS = "bili-memo-dark";

/** B 站切换主题的方式是替换 head 里的主题样式表，深色主题的链接就是唯一真相 */
const BILI_DARK_SELECTOR =
  "html:has(link#__css-map__[href*='/bili-theme/dark.css'])";

/** 老版本只有 isDark 布尔值：true 曾是用户主动选的深色，false 视作未表态 */
export function readStoredThemeMode(): ThemeMode {
  const stored = getGmValue<unknown>(THEME_MODE_KEY, undefined);
  if (stored === "auto" || stored === "dark" || stored === "light") {
    return stored;
  }
  return getGmValue<boolean>(LEGACY_IS_DARK_KEY, false) ? "dark" : "auto";
}

/** 检测不到主题 CSS（普通页面、链接尚未注入）一律当作浅色 */
function isBiliDark(): boolean {
  return document.documentElement.matches(BILI_DARK_SELECTOR);
}

export function resolveThemeDark(mode: ThemeMode): boolean {
  return mode === "auto" ? isBiliDark() : mode === "dark";
}

/**
 * 只负责在 <html> 上挂/摘自有类名，暗色视觉全由 CSS 的 `html.bili-memo-dark`
 * 作用域决定。类名带前缀是为了不和 B 站自己的 `dark`（部分页面会加）互相覆盖。
 */
export function applyTheme(mode: ThemeMode): void {
  document.documentElement.classList.toggle(THEME_CLASS, resolveThemeDark(mode));
}

/** 自动模式下跟随 B 站的切换：监听 head 里主题链接的增删与 href 变化 */
export function watchBiliTheme(onChange: () => void): void {
  let lastDark = isBiliDark();
  new MutationObserver(() => {
    const dark = isBiliDark();
    if (dark === lastDark) return;
    lastDark = dark;
    onChange();
  }).observe(document.head, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["href", "media"],
  });
}
