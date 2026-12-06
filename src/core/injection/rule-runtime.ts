import type {
  PageRule,
  RawConfig,
  RawRule,
} from "@/core/rules/rule-types";
import { config } from "@/core/rules/rules";
import { expandContainer } from "@/core/rules/container-selector";
import { stripBiliLocale } from "@/utils/bili-url";

export function getMatchedRuleConfigs(
  currentUrl = location.href,
): RawConfig[] {
  const strippedUrl = stripBiliLocale(currentUrl);
  const candidates =
    strippedUrl === currentUrl ? [currentUrl] : [currentUrl, strippedUrl];
  return config.filter((entry) =>
    candidates.some((url) => entry.urlPattern.test(url)),
  );
}

export function getMatchedRules(currentUrl = location.href): RawRule[] {
  return getMatchedRuleConfigs(currentUrl).map((entry) => entry.rule);
}


function buildRuleSelector(rule: PageRule): string | null {
  return rule.aSelector || rule.textSelector || null;
}

export function buildMergedSelector(rules: PageRule[]): string | null {
  const selectors = rules
    .flatMap((r) => {
      const sel = buildRuleSelector(r);
      if (!sel) return [];
      const containers = expandContainer(r.container);
      if (containers.length === 0) return [sel];
      return containers.map((c) => `${c} ${sel}`);
    });
  const unique = [...new Set(selectors)];
  return unique.length > 0 ? unique.join(", ") : null;
}

export { buildRuleSelector };
