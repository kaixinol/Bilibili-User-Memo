import { persistWithGmStorage } from "@/utils/gm-storage";
import { promptText, showAlert } from "./dialogs";
import {
  applyCustomFontColor,
  getResolvedCustomFontColor,
  validateMemoCss,
} from "./custom-css";
import {
  applyTheme,
  readStoredThemeMode,
  resolveThemeDark,
  THEME_MODE_KEY,
  watchBiliTheme,
  type ThemeMode,
} from "./theme-mode";
import { setCustomMemoCss } from "@/core/injection/injector";

export interface PanelPrefsStore {
  initialized: boolean;
  openText: string;
  closeText: string;
  themeMode: ThemeMode;
  customFontColor: string;
  customMemoCss: string;
  cssStatus: string;
  showAdvancedCss: boolean;
  init(): void;
  /** 左键：深/浅互切；自动模式下按当前解析结果取反 */
  toggleTheme(): void;
  /** 中键：回到自动，跟随 B 站主题 */
  resetTheme(): void;
  editToggleText(isOpen: boolean): void;
  onCustomColorInput(): void;
  clearCustomColor(): void;
  closeAdvancedCss(): void;
  applyMemoCss(): void;
  saveMemoCss(): void;
}

export function createPanelPrefsStore(): PanelPrefsStore {
  return {
    initialized: false,
    openText: persistWithGmStorage("panelPrefs:toggle.openText", "UvU"),
    closeText: persistWithGmStorage("panelPrefs:toggle.closeText", "UwU"),
    themeMode: persistWithGmStorage<ThemeMode>(
      THEME_MODE_KEY,
      readStoredThemeMode(),
    ),
    customFontColor: persistWithGmStorage("panelPrefs:style.customFontColor", ""),
    customMemoCss: persistWithGmStorage("panelPrefs:style.customMemoCss", ""),
    cssStatus: "",
    showAdvancedCss: false,

    init() {
      if (this.initialized) return;
      this.initialized = true;

      applyTheme(this.themeMode);
      watchBiliTheme(() => applyTheme(this.themeMode));
      const cssVarColor = getResolvedCustomFontColor();
      this.customFontColor = this.customFontColor || cssVarColor;
      applyCustomFontColor(this.customFontColor);
      this.applyMemoCss();
    },

    toggleTheme() {
      this.themeMode = resolveThemeDark(this.themeMode) ? "light" : "dark";
      applyTheme(this.themeMode);
    },

    resetTheme() {
      this.themeMode = "auto";
      applyTheme(this.themeMode);
    },

    editToggleText(isOpen: boolean) {
      const currentText = isOpen ? this.openText : this.closeText;
      const nextText = promptText("修改文字:", currentText);
      if (!nextText) return;
      if (isOpen) this.openText = nextText;
      else this.closeText = nextText;
    },

    onCustomColorInput() {
      applyCustomFontColor(this.customFontColor);
    },

    clearCustomColor() {
      this.customFontColor = "";
      applyCustomFontColor("");
      showAlert("已取消自定义字体颜色");
    },

    closeAdvancedCss() {
      if (this.showAdvancedCss) this.saveMemoCss();
      this.showAdvancedCss = false;
    },

    applyMemoCss() {
      const nextCss = this.customMemoCss || "";
      setCustomMemoCss(nextCss);
    },

    saveMemoCss() {
      const nextCss = this.customMemoCss || "";
      setCustomMemoCss(nextCss);
      this.cssStatus = validateMemoCss(nextCss);
    },
  };
}
