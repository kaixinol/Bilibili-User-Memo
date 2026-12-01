import {
  querySelectorAllDeep as rawQuerySelectorAllDeep,
  querySelectorDeep as rawQuerySelectorDeep,
} from "query-selector-shadow-dom-modern";
import { getCaller } from "./caller";
import { recordQueryDiagnostic } from "./perf-diagnostics";
import { logger } from "./logger";
import { activityMonitor } from "./activity-monitor";

export function querySelectorDeep(selector: string, root: Document | HTMLElement | ShadowRoot): HTMLElement | null {
  if (activityMonitor.isIdle()) return null;
  const rawRoot = root as Document | HTMLElement;
  if (!__IS_DEBUG__) return rawQuerySelectorDeep(selector, rawRoot);

  const startedAt = performance.now();
  const caller = getCaller();
  try {
    const element = rawQuerySelectorDeep(selector, rawRoot);
    recordQueryDiagnostic({
      kind: "one",
      selector,
      caller,
      matchCount: element ? 1 : 0,
      durationMs: performance.now() - startedAt,
      scopeType: describeRoot(root),
    });
    return element;
  } catch (error) {
    recordQueryDiagnostic({
      kind: "one",
      selector,
      caller,
      matchCount: 0,
      durationMs: performance.now() - startedAt,
      scopeType: describeRoot(root),
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

/**
 * 同源 iframe 的内容对父页面可见，但深查询库只走 Shadow DOM。
 * 规则扫描需要覆盖投票弹窗这类同源 iframe，这里把它们的 document 一并作为查询根。
 */
function queryRoots(root: Document | HTMLElement | ShadowRoot) {
  if (!(root instanceof Document)) return [root];
  const frames = Array.from(root.querySelectorAll("iframe"))
    .map((frame) => {
      try {
        return frame.contentDocument;
      } catch {
        return null;
      }
    })
    .filter((doc): doc is Document => doc !== null && doc !== root);
  return [root, ...frames];
}

function queryAllDeep(selector: string, root: Document | HTMLElement | ShadowRoot) {
  return queryRoots(root).flatMap((scope) =>
    rawQuerySelectorAllDeep(selector, scope as Document | HTMLElement),
  );
}

export function querySelectorAllDeep(
  selector: string,
  root: Document | HTMLElement | ShadowRoot,
): HTMLElement[] {
  if (activityMonitor.isIdle()) return [];
  const rawRoot = root as Document | HTMLElement;
  if (!__IS_DEBUG__) return queryAllDeep(selector, rawRoot);

  const startedAt = performance.now();
  const caller = getCaller();
  logger.debug(`🔍 querySelectorAllDeep: selector=${selector}, root=document, caller=${caller}`,)
  try {
    const elements = queryAllDeep(selector, rawRoot);
    recordQueryDiagnostic({
      kind: "all",
      selector,
      caller,
      matchCount: elements.length,
      durationMs: performance.now() - startedAt,
      scopeType: describeRoot(root),
    });
    return elements;
  } catch (error) {
    recordQueryDiagnostic({
      kind: "all",
      selector,
      caller,
      matchCount: 0,
      durationMs: performance.now() - startedAt,
      scopeType: describeRoot(root),
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

function describeRoot(root: Document | Element | ShadowRoot | undefined) {
  if (!root) return "document";
  if (root instanceof ShadowRoot) return "shadow";
  if (root instanceof Document) return "document";
  return root.tagName.toLowerCase();
}


