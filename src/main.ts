import Alpine from "alpinejs";
import persist from "@alpinejs/persist";
import intersect from "@alpinejs/intersect";
import { initMainPanel } from "@/features/panel/panel";
import { initPageInjection } from "@/core/injection/injector";
import { GM_registerMenuCommand } from "$";
import {
  getPanelPreloadAllCards,
  setPanelPreloadAllCards,
  getSilentAvatarUpdate,
  setSilentAvatarUpdate,
} from "@/utils/gm-storage";
import {
  disablePageScope,
  enablePageScope,
  getCurrentPageScopePattern,
  isCurrentPageDisabled,
} from "@/core/store/page-disable-storage";
import { showAlert } from "@/features/panel/dialogs";
import { VOTE_PAGE } from "@/core/rules/rules";
import { logger } from "./utils/logger";

// @noframes 已去掉，每个 bilibili frame 都会跑一份：只有投票弹窗需要（space → t.bilibili.com 跨域，
// 父页面读不到它的 DOM），而且只跑注入 —— 面板 / 菜单 / 调试器都留在宿主页面。
(async () => {
  if (window.top !== window.self) {
    if (VOTE_PAGE.test(location.href)) initPageInjection();
    return;
  }
  const isPureTag = !__VERSION__.includes('-dev.');

  if (isPureTag) {
    logger.info(`当前是正式 Tag 版本: ${__VERSION__}`);
  } else {
    const commitsAhead = __VERSION__.split('-dev.')[1];
    logger.info(`当前比上个 Tag 超前了 ${commitsAhead} 个提交 (版本: ${__VERSION__})`);
  }
  Alpine.plugin(persist);
  Alpine.plugin(intersect);

  if (__IS_DEBUG__) {
    window.$biliMemoAlpine = Alpine;
    Object.defineProperty(window, "$$biliMemo", {
      configurable: true,
      get: () => Alpine.store("userList"),
    });
  }

  const currentScopePattern = getCurrentPageScopePattern();
  const pageDisabled = isCurrentPageDisabled();

  if (pageDisabled) {
    GM_registerMenuCommand("✅在此页面启用", () => {
      enablePageScope(currentScopePattern);
      location.reload();
    });
  } else {
    GM_registerMenuCommand("❌在此页面禁用", () => {
      disablePageScope(currentScopePattern);
      location.reload();
    });
  }

  GM_registerMenuCommand("❓帮助", () => {
    window.open(
      "https://github.com/kaixinol/Bilibili-User-Memo?tab=readme-ov-file#bilibili-%E7%94%A8%E6%88%B7%E5%A4%87%E6%B3%A8-ui-%E4%BD%BF%E7%94%A8%E8%AF%B4%E6%98%8E",
    );
  });
  GM_registerMenuCommand("❤️给作者一杯咖啡☕", () => {
    window.open("https://s2.loli.net/2025/08/04/1hjKA5qwXHS8Glu.webp");
  });
  GM_registerMenuCommand("🐛反馈", () => {
    window.open("https://github.com/kaixinol/Bilibili-User-Memo/issues");
  });

  const preloadAllCards = getPanelPreloadAllCards();
  GM_registerMenuCommand(
    `${preloadAllCards ? "✅" : "⬜"}默认预注入全部卡片`,
    () => {
      const next = !getPanelPreloadAllCards();

      const userList = Alpine.store("userList") as
        | { setPreloadAllCards?: (value: boolean) => void }
        | undefined;

      if (userList?.setPreloadAllCards) {
        userList.setPreloadAllCards(next);
      } else {
        setPanelPreloadAllCards(next);
      }

      showAlert(
        next
          ? "已开启默认预注入全部卡片。当前页面会尽量立即生效。"
          : "已关闭默认预注入全部卡片。未打开面板前将延后加载列表。",
      );
    },
  );

  const silentAvatarUpdate = getSilentAvatarUpdate();
  GM_registerMenuCommand(
    `${silentAvatarUpdate ? "✅" : "⬜"}静默更新头像`,
    () => {
      const next = !getSilentAvatarUpdate();
      setSilentAvatarUpdate(next);

      const userList = Alpine.store("userList") as
        | { setSilentAvatarUpdate?: (value: boolean) => void }
        | undefined;

      userList?.setSilentAvatarUpdate?.(next);

      showAlert(
        next
          ? "已开启静默更新头像。访问空间页时将自动更新用户的头像。"
          : "已关闭静默更新头像。",
      );
    },
  );

  if (pageDisabled) {
    logger.info(`当前页面已禁用: ${currentScopePattern}`);
    return;
  }

  // 👉 先注册 debugger（关键修复点）
  if (__IS_DEBUG__) {
    logger.debug("调试模式已启用");
    const mod = await import("@/features/debugger/debugger");
    mod.initDebugger(); // 这里会 Alpine.data("monkeyApp")
  }

  // 👉 再初始化其他逻辑
  initPageInjection();
  initMainPanel();

  // 👉 最后再启动 Alpine（只调用一次）
  if (import.meta.env.DEV) {
    Alpine.start();
  }
})();
