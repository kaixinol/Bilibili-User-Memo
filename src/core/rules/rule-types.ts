export const StyleScope = { Minimal: 1, Editable: 2 } as const;
export type StyleScope = typeof StyleScope[keyof typeof StyleScope];

export const DYNAMIC_SCAN_INTERVAL_MS = 750;

type StyleScopeRule =
  | { styleScope: typeof StyleScope.Minimal; displayTextResolver?: DisplayTextResolverFn }
  | { styleScope: typeof StyleScope.Editable; displayTextResolver?: never };

export type RawRule = {
  name: string;
  container?: string | string[];
  uidResolver?: UidResolverFn;
  originalNameResolver?: OriginalNameResolverFn;
  // 只取直接子文本节点作名称，避免 textContent 吞掉同级 SVG/span 的文本
  directText?: boolean;
} & StyleScopeRule & (
  | { aSelector: string; textSelector?: string; matchByName?: false }
  | { textSelector: string; aSelector?: string; matchByName?: false }
  | { textSelector: string; aSelector?: string; matchByName: true }
);

export interface RawConfig {
  urlPattern: RegExp;
  rule: RawRule;
}

type UidResolverFn = (el: HTMLElement) => string | null | Promise<string | null>;
type OriginalNameResolverFn = (el: HTMLElement) => string | null;

export interface DisplayTextContext {
  rawText: string;
  formatted: string;
}
export type DisplayTextResolverFn = (ctx: DisplayTextContext) => string;

export type PageRule = RawRule;
