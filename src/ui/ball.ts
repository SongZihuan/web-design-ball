import { HOST_ATTR, STORAGE_KEY } from '../constants';
import type { Disposer } from '../disposer';
import { styles } from './styles';

const SIZE = 44;
const MARGIN = 12;
const DRAG_THRESHOLD = 4;

const ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;

export interface MenuToggle {
  kind: 'toggle';
  id: string;
  label: string;
  get(): boolean;
  set(on: boolean): void;
}
export interface MenuAction {
  kind: 'action';
  id: string;
  label: string;
  danger?: boolean;
  run(): void;
}
export type MenuItem = MenuToggle | MenuAction | { kind: 'separator' };

export interface BallUI {
  host: HTMLElement;
  refresh(): void;
  toast(message: string): void;
  closeMenu(): void;
}

interface Position {
  x: number;
  y: number;
}

function loadPosition(): Position | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (typeof p?.x === 'number' && typeof p?.y === 'number') return p;
  } catch {
    // localStorage 不可用（隐私模式、iframe 沙箱等）时忽略
  }
  return null;
}

function savePosition(p: Position) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

function clamp(p: Position): Position {
  const maxX = Math.max(MARGIN, window.innerWidth - SIZE - MARGIN);
  const maxY = Math.max(MARGIN, window.innerHeight - SIZE - MARGIN);
  return {
    x: Math.min(Math.max(p.x, MARGIN), maxX),
    y: Math.min(Math.max(p.y, MARGIN), maxY),
  };
}

/** 贴到最近的左右边缘 */
function snap(p: Position): Position {
  const center = p.x + SIZE / 2;
  const x =
    center < window.innerWidth / 2 ? MARGIN : window.innerWidth - SIZE - MARGIN;
  return clamp({ x, y: p.y });
}

function query<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`[web-design-ball] missing ${selector}`);
  return el;
}

function renderMenuItem(item: MenuItem, onToggle: () => void): HTMLElement {
  if (item.kind === 'separator') {
    const sep = document.createElement('div');
    sep.className = 'sep';
    sep.setAttribute('role', 'separator');
    return sep;
  }
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'item';
  btn.dataset.id = item.id;
  const label = document.createElement('span');
  label.textContent = item.label;
  btn.appendChild(label);
  if (item.kind === 'toggle') {
    btn.setAttribute('role', 'menuitemcheckbox');
    const sw = document.createElement('span');
    sw.className = 'switch';
    sw.setAttribute('aria-hidden', 'true');
    btn.appendChild(sw);
    btn.addEventListener('click', () => {
      item.set(!item.get());
      onToggle();
    });
  } else {
    btn.setAttribute('role', 'menuitem');
    if (item.danger) btn.classList.add('danger');
    btn.addEventListener('click', () => item.run());
  }
  return btn;
}

export function createBall(
  disposer: Disposer,
  items: MenuItem[],
  state: () => { editing: boolean; guarded: boolean },
): BallUI {
  const host = document.createElement('div');
  host.setAttribute(HOST_ATTR, '');
  // designMode 下让悬浮球自身不可编辑
  host.setAttribute('contenteditable', 'false');
  host.setAttribute('translate', 'no');

  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<style>${styles}</style>
<button class="ball" part="ball" type="button" aria-haspopup="menu" aria-expanded="false" title="Web Design Ball">${ICON}</button>
<div class="menu" role="menu"></div>
<div class="toast" role="status" aria-live="polite"></div>`;

  const ball = query<HTMLButtonElement>(shadow, '.ball');
  const menu = query<HTMLDivElement>(shadow, '.menu');
  const toastEl = query<HTMLDivElement>(shadow, '.toast');

  // ---------- 菜单 ----------
  const toggles: { el: HTMLButtonElement; item: MenuToggle }[] = [];
  for (const item of items) {
    const el = renderMenuItem(item, () => refresh());
    if (item.kind === 'toggle' && el instanceof HTMLButtonElement) {
      toggles.push({ el, item });
    }
    menu.appendChild(el);
  }

  function refresh() {
    for (const { el, item } of toggles) {
      el.setAttribute('aria-checked', String(item.get()));
    }
    const s = state();
    ball.classList.toggle('editing', s.editing);
    ball.classList.toggle('guarded', s.guarded);
  }

  /** 根据悬浮球在屏幕中的位置，决定菜单 / 提示向哪个方向展开 */
  function orient(el: HTMLElement) {
    const below = pos.y + SIZE / 2 < window.innerHeight / 2;
    const right = pos.x + SIZE / 2 < window.innerWidth / 2;
    el.classList.toggle('below', below);
    el.classList.toggle('above', !below);
    el.classList.toggle('right', right);
    el.classList.toggle('left', !right);
  }

  function setMenuOpen(open: boolean) {
    if (open) {
      orient(menu);
      refresh();
    }
    menu.classList.toggle('open', open);
    ball.setAttribute('aria-expanded', String(open));
  }

  // ---------- 位置与拖拽 ----------
  let pos = clamp(
    loadPosition() ?? {
      x: window.innerWidth - SIZE - MARGIN,
      y: window.innerHeight - SIZE - 96,
    },
  );
  function applyPosition() {
    host.style.left = `${pos.x}px`;
    host.style.top = `${pos.y}px`;
  }
  applyPosition();

  let drag: {
    id: number;
    startX: number;
    startY: number;
    origin: Position;
    moved: boolean;
  } | null = null;
  // 拖拽结束后浏览器仍会派发 click，用它来区分“拖动”与“点击”
  let suppressClick = false;

  ball.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    suppressClick = false;
    drag = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origin: pos,
      moved: false,
    };
    ball.setPointerCapture(e.pointerId);
  });
  ball.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
      drag.moved = true;
      setMenuOpen(false);
    }
    pos = clamp({ x: drag.origin.x + dx, y: drag.origin.y + dy });
    applyPosition();
  });
  const endDrag = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    suppressClick = drag.moved;
    drag = null;
    if (suppressClick) {
      pos = snap(pos);
      applyPosition();
      savePosition(pos);
    }
  };
  ball.addEventListener('pointerup', endDrag);
  ball.addEventListener('pointercancel', endDrag);
  ball.addEventListener('click', () => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    setMenuOpen(!menu.classList.contains('open'));
  });

  // ---------- 全局监听 ----------
  disposer.listen(window, 'resize', () => {
    pos = clamp(pos);
    applyPosition();
  });
  disposer.listen(
    window,
    'pointerdown',
    (e) => {
      if (!e.composedPath().includes(host)) setMenuOpen(false);
    },
    { capture: true },
  );
  disposer.listen(window, 'keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      setMenuOpen(false);
      ball.focus();
    }
  });

  // ---------- 提示 ----------
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  function toast(message: string) {
    orient(toastEl);
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }
  disposer.add(() => clearTimeout(toastTimer));

  (document.body ?? document.documentElement).appendChild(host);
  disposer.add(() => host.remove());
  refresh();

  return { host, refresh, toast, closeMenu: () => setMenuOpen(false) };
}
