import type { BiliUser } from "../types";
import { SPACE_UID_REGEX } from "../dom/uid-extractor";
import { syncRenderedNodeState } from "./rendered-node";
import {
  getAllTrackedEntries,
  getElementDisplayResolver,
  getTrackedElementsForIds,
  isElementDirectText,
} from "./render-index";

// 索引可能滞后于 B 站复用/重排的节点，刷新前用当前 href 确认归属，
// 否则会把旧 uid 的备注写到已经属于别人的卡片上。
function belongsToUid(node: HTMLElement, uid: string): boolean {
  const href = node.closest("a")?.getAttribute("href") ?? "";
  const match = href.match(SPACE_UID_REGEX);
  return !match || match[1] === uid;
}

function refreshRenderedNode(
  node: HTMLElement,
  user: BiliUser | undefined,
  displayMode: number,
) {
  const originalName = node.dataset.bilimemoOriginal || "";
  syncRenderedNodeState(node, user, originalName, displayMode, {
    isEditableWrapper: node.classList.contains("editable-textarea"),
    directText: isElementDirectText(node),
    displayTextResolver: getElementDisplayResolver(node),
  });
}

export function refreshRenderedMemoNodes(
  users: readonly BiliUser[],
  displayMode: number,
  changedIds?: string[],
) {
  if (changedIds && changedIds.length > 0) {
    const changedIdSet = new Set(changedIds.filter(Boolean));
    const userMap = new Map<string, BiliUser>();
    for (const user of users) {
      if (changedIdSet.has(user.id)) {
        userMap.set(user.id, user);
      }
    }

    const uidNodeMap = getTrackedElementsForIds([...changedIdSet]);
    changedIdSet.forEach((uid) => {
      const nodes = uidNodeMap.get(uid) || [];
      const user = userMap.get(uid);
      nodes.forEach((node) => {
        if (belongsToUid(node, uid)) {
          refreshRenderedNode(node, user, displayMode);
        }
      });
    });
    return;
  }

  const userMap = new Map(users.map((u) => [u.id, u]));
  const entries = getAllTrackedEntries();
  entries.forEach(([uid, nodes]) => {
    const user = userMap.get(uid);
    nodes.forEach((node) => {
      if (belongsToUid(node, uid)) {
        refreshRenderedNode(node, user, displayMode);
      }
    });
  });
}
