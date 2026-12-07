const IDLE_TIMEOUT_MS = 3_000;

// 投票弹窗这类 frame 没有稳定的用户交互，闲置暂停会让后加载的内容永远注入不了
const suspendOnIdle = window.top === window.self;

let idle = false;
let idleTimer: number | null = null;

function resetIdleTimer(): void {
  if (idleTimer !== null) clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => {
    idle = true;
  }, IDLE_TIMEOUT_MS);
}

function markActive(): void {
  idle = false;
  resetIdleTimer();
}

// 键盘搜索 / 粘贴同样会换掉整批结果 DOM，只认指针活动会让扫描在结果更新后停摆。
for (const event of ["pointerdown", "wheel", "keydown", "input", "mouseover"] as const) {
  document.addEventListener(event, markActive, {
    capture: true,
    passive: true,
  });
}

resetIdleTimer();

export const activityMonitor = {
  isIdle: () => suspendOnIdle && idle,
  markActive,
};
