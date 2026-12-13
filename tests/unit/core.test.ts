import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HOST_ATTR } from '../../src/constants';
import {
  getInstance,
  mount,
  serializeDocument,
  unmount,
} from '../../src/index';

const host = () => document.querySelector(`[${HOST_ATTR}]`);

beforeEach(() => {
  document.body.innerHTML = `<p id="p">hello</p><a id="a" href="https://example.com/x">x</a>
<a id="hash" href="#top">top</a><form id="f" action="/submit"><button id="s">go</button></form>`;
  document.designMode = 'off';
});

afterEach(() => unmount());

describe('mount / unmount', () => {
  it('挂载悬浮球并且是单例', () => {
    const a = mount();
    const b = mount();
    expect(a).toBe(b);
    expect(document.querySelectorAll(`[${HOST_ATTR}]`)).toHaveLength(1);
    expect(host()!.getAttribute('contenteditable')).toBe('false');
    expect(host()!.shadowRoot!.querySelector('.ball')).not.toBeNull();
  });

  it('销毁后移除元素、恢复 designMode、移除跳转拦截', () => {
    const ball = mount({ designMode: true, navigationGuard: true });
    expect(document.designMode).toBe('on');
    ball.destroy();
    expect(host()).toBeNull();
    expect(document.designMode).toBe('off');
    expect(getInstance()).toBeUndefined();

    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    document.getElementById('a')!.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
  });

  it('菜单开关可切换设计模式', () => {
    mount();
    const btn = host()!.shadowRoot!.querySelector<HTMLButtonElement>(
      '[data-id="design-mode"]',
    )!;
    btn.click();
    expect(document.designMode).toBe('on');
    expect(btn.getAttribute('aria-checked')).toBe('true');
    btn.click();
    expect(document.designMode).toBe('off');
  });

  it('菜单“关闭悬浮球”彻底移除', () => {
    mount();
    host()!
      .shadowRoot!.querySelector<HTMLButtonElement>('[data-id="destroy"]')!
      .click();
    expect(host()).toBeNull();
    expect(getInstance()).toBeUndefined();
  });
});

describe('navigation guard', () => {
  const click = (id: string, init: MouseEventInit = {}) => {
    const ev = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      ...init,
    });
    document.getElementById(id)!.dispatchEvent(ev);
    return ev.defaultPrevented;
  };

  it('开启后拦截跨页面链接，放行锚点与修饰键点击', () => {
    const ball = mount();
    expect(click('a')).toBe(false);
    ball.setNavigationGuard(true);
    expect(click('a')).toBe(true);
    expect(click('hash')).toBe(false);
    expect(click('a', { metaKey: true })).toBe(false);
    ball.setNavigationGuard(false);
    expect(click('a')).toBe(false);
  });

  it('拦截表单提交与刷新快捷键', () => {
    mount({ navigationGuard: true });
    const submit = new Event('submit', { bubbles: true, cancelable: true });
    document.getElementById('f')!.dispatchEvent(submit);
    expect(submit.defaultPrevented).toBe(true);

    const key = new KeyboardEvent('keydown', {
      key: 'F5',
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(key);
    expect(key.defaultPrevented).toBe(true);
  });
});

describe('serializeDocument', () => {
  it('包含页面修改但不包含悬浮球', () => {
    mount();
    document.getElementById('p')!.textContent = 'edited';
    const html = serializeDocument();
    expect(html).toContain('edited');
    expect(html).not.toContain(HOST_ATTR);
    expect(host()).not.toBeNull();
  });
});

describe('robustness', () => {
  it('宿主元素被页面移除后，再次 mount 会重新挂载', () => {
    const a = mount({ designMode: true });
    document.body.innerHTML = '';
    const b = mount();
    expect(b).not.toBe(a);
    expect(host()).not.toBeNull();
    expect(document.designMode).toBe('off');
  });
});
