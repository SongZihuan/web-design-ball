import { HOST_ATTR } from '../constants';
import { Disposer } from '../disposer';

export interface NavigationGuardController {
  readonly enabled: boolean;
  set(on: boolean): void;
}

export type BlockedReason = 'link' | 'form' | 'reload' | 'navigation';
export type OnBlocked = (reason: BlockedReason, detail?: string) => void;

/** 事件是否来自悬浮球自身（悬浮球内部交互不拦截） */
function fromBall(e: Event): boolean {
  return e
    .composedPath()
    .some((n) => n instanceof Element && n.hasAttribute(HOST_ATTR));
}

function isSvgAnchor(n: unknown): n is SVGAElement {
  return typeof SVGAElement !== 'undefined' && n instanceof SVGAElement;
}

function findAnchor(e: Event): HTMLAnchorElement | SVGAElement | null {
  for (const n of e.composedPath()) {
    if (n instanceof HTMLAnchorElement || isSvgAnchor(n)) return n;
  }
  return null;
}

function anchorHref(a: HTMLAnchorElement | SVGAElement): string {
  return isSvgAnchor(a) ? a.href.baseVal : a.href;
}

function anchorTarget(a: HTMLAnchorElement | SVGAElement): string {
  return isSvgAnchor(a) ? a.target.baseVal : a.target;
}

/** 链接点击是否会让当前页面离开（新标签页打开、下载、页内锚点不算） */
function navigatesAway(
  a: HTMLAnchorElement | SVGAElement,
  e: MouseEvent,
): boolean {
  const raw = a.getAttribute('href') ?? a.getAttribute('xlink:href');
  if (raw == null) return false;
  if (a.hasAttribute('download')) return false;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
    return false;
  const target = anchorTarget(a);
  if (target && target !== '_self' && target !== '_top' && target !== '_parent')
    return false;

  let url: URL;
  try {
    url = new URL(anchorHref(a), location.href);
  } catch {
    return false;
  }
  // 同页 hash 跳转不会丢失修改
  const sameDoc =
    url.origin === location.origin &&
    url.pathname === location.pathname &&
    url.search === location.search &&
    url.hash !== '';
  return !sameDoc;
}

interface NavigateEventLike extends Event {
  cancelable: boolean;
  navigationType: string;
  hashChange: boolean;
  downloadRequest: string | null;
  destination: { url: string; sameDocument: boolean };
}

/** Navigation API 的 navigate 事件是否需要拦截 */
function shouldCancelNavigate(e: NavigateEventLike): boolean {
  if (!e.cancelable || e.destination.sameDocument || e.hashChange) return false;
  if (e.downloadRequest != null) return false; // 下载不会离开页面
  return e.navigationType !== 'reload'; // reload 交给 beforeunload 弹确认
}

/**
 * 阻止页面跳转与刷新：
 * - 链接点击、表单提交：捕获阶段 preventDefault（SPA 路由的 <Link> 也会因 defaultPrevented 而放弃跳转）
 * - F5 / Cmd(Ctrl)+R：拦截快捷键
 * - Navigation API（Chromium）：静默取消跨文档跳转，如 location.href = ...
 * - 兜底 beforeunload：浏览器原生确认框（无法静默拦截）
 */
export function createNavigationGuard(
  disposer: Disposer,
  onBlocked: OnBlocked,
): NavigationGuardController {
  let active: Disposer | null = null;
  disposer.add(() => {
    active?.run();
    active = null;
  });

  function enable() {
    const d = new Disposer();
    const opts = { capture: true };

    d.listen(
      window,
      'click',
      (e) => {
        if (e.defaultPrevented || fromBall(e)) return;
        const a = findAnchor(e);
        if (a && navigatesAway(a, e)) {
          e.preventDefault();
          onBlocked('link', anchorHref(a));
        }
      },
      opts,
    );

    d.listen(
      window,
      'submit',
      (e) => {
        if (fromBall(e)) return;
        e.preventDefault();
        const form = e.target as HTMLFormElement | null;
        onBlocked('form', form?.action);
      },
      opts,
    );

    d.listen(
      window,
      'keydown',
      (e) => {
        const key = e.key.toLowerCase();
        const isReload =
          key === 'f5' || ((e.metaKey || e.ctrlKey) && key === 'r');
        if (isReload) {
          e.preventDefault();
          onBlocked('reload');
        }
      },
      opts,
    );

    d.listen(window, 'beforeunload', (e) => {
      e.preventDefault();
      // 旧版浏览器需要设置 returnValue 才会弹出确认框
      e.returnValue = '';
    });

    const nav = (window as { navigation?: EventTarget }).navigation;
    if (nav) {
      d.listen(nav, 'navigate', (event) => {
        const e = event as NavigateEventLike;
        if (!shouldCancelNavigate(e)) return;
        e.preventDefault();
        onBlocked('navigation', e.destination.url);
      });
    }

    active = d;
  }

  return {
    get enabled() {
      return active !== null;
    },
    set(on) {
      if (on && !active) {
        enable();
      } else if (!on && active) {
        active.run();
        active = null;
      }
    },
  };
}
