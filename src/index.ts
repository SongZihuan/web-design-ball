import { GLOBAL_KEY } from './constants';
import { Disposer } from './disposer';
import { createDesignMode } from './features/designMode';
import {
  copyHtml,
  downloadHtml,
  serializeDocument,
} from './features/exportHtml';
import {
  type BlockedReason,
  createNavigationGuard,
} from './features/navigationGuard';
import { createBall } from './ui/ball';

export { serializeDocument };

export interface MountOptions {
  /** 挂载后立即开启设计模式，默认 false */
  designMode?: boolean;
  /** 挂载后立即开启跳转拦截，默认 false */
  navigationGuard?: boolean;
}

export interface WebDesignBall {
  /** 悬浮球宿主元素 */
  readonly host: HTMLElement;
  readonly designMode: boolean;
  readonly navigationGuard: boolean;
  setDesignMode(on: boolean): void;
  setNavigationGuard(on: boolean): void;
  /** 当前页面 HTML（已剔除悬浮球） */
  getHtml(): string;
  copyHtml(): Promise<void>;
  downloadHtml(): string;
  /** 彻底移除悬浮球，并清理所有副作用 */
  destroy(): void;
}

const BLOCKED_TEXT: Record<BlockedReason, string> = {
  link: '已拦截链接跳转',
  form: '已拦截表单提交',
  reload: '已拦截刷新',
  navigation: '已拦截页面跳转',
};

type GlobalHolder = { [GLOBAL_KEY]?: WebDesignBall };

function create(options: MountOptions): WebDesignBall {
  const disposer = new Disposer();
  const designMode = createDesignMode(disposer);
  const guard = createNavigationGuard(disposer, (reason, detail) => {
    ui.toast(
      detail ? `${BLOCKED_TEXT[reason]}：${detail}` : BLOCKED_TEXT[reason],
    );
  });

  let destroyed = false;
  const instance: WebDesignBall = {
    get host() {
      return ui.host;
    },
    get designMode() {
      return designMode.enabled;
    },
    get navigationGuard() {
      return guard.enabled;
    },
    setDesignMode(on) {
      if (destroyed) return;
      designMode.set(on);
      ui.refresh();
    },
    setNavigationGuard(on) {
      if (destroyed) return;
      guard.set(on);
      ui.refresh();
    },
    getHtml: () => serializeDocument(),
    copyHtml,
    downloadHtml,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      disposer.run();
      const g = window as GlobalHolder;
      if (g[GLOBAL_KEY] === instance) delete g[GLOBAL_KEY];
    },
  };

  const ui = createBall(
    disposer,
    [
      {
        kind: 'toggle',
        id: 'design-mode',
        label: '设计模式',
        get: () => designMode.enabled,
        set: (on) => designMode.set(on),
      },
      {
        kind: 'toggle',
        id: 'navigation-guard',
        label: '阻止跳转和刷新',
        get: () => guard.enabled,
        set: (on) => guard.set(on),
      },
      { kind: 'separator' },
      {
        kind: 'action',
        id: 'copy-html',
        label: '复制页面 HTML',
        run: () => {
          ui.closeMenu();
          copyHtml().then(
            () => ui.toast('已复制页面 HTML'),
            () => ui.toast('复制失败，请改用下载'),
          );
        },
      },
      {
        kind: 'action',
        id: 'download-html',
        label: '下载页面 HTML',
        run: () => {
          ui.closeMenu();
          ui.toast(`已下载 ${downloadHtml()}`);
        },
      },
      { kind: 'separator' },
      {
        kind: 'action',
        id: 'destroy',
        label: '关闭悬浮球',
        danger: true,
        run: () => instance.destroy(),
      },
    ],
    () => ({ editing: designMode.enabled, guarded: guard.enabled }),
  );

  if (options.designMode) instance.setDesignMode(true);
  if (options.navigationGuard) instance.setNavigationGuard(true);
  return instance;
}

/** 挂载悬浮球。重复调用返回同一个实例。 */
export function mount(options: MountOptions = {}): WebDesignBall {
  const g = window as GlobalHolder;
  const existing = g[GLOBAL_KEY];
  if (existing) {
    if (existing.host.isConnected) return existing;
    // 宿主元素被页面移除（如框架重写了 body）：清理旧实例后重新挂载
    existing.destroy();
  }
  const instance = create(options);
  g[GLOBAL_KEY] = instance;
  return instance;
}

/** 卸载悬浮球（等同于菜单中的“关闭悬浮球”） */
export function unmount(): void {
  (window as GlobalHolder)[GLOBAL_KEY]?.destroy();
}

/** 获取当前已挂载的实例 */
export function getInstance(): WebDesignBall | undefined {
  return (window as GlobalHolder)[GLOBAL_KEY];
}
