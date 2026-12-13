export type Dispose = () => void;

/**
 * 副作用登记表：所有监听器、状态修改都在这里登记对应的清理函数，
 * 关闭悬浮球时按逆序全部执行，保证页面恢复到挂载前的状态。
 */
export class Disposer {
  private fns: Dispose[] = [];

  add(fn: Dispose): Dispose {
    this.fns.push(fn);
    return fn;
  }

  /** 添加事件监听，并自动登记移除操作 */
  listen<K extends keyof WindowEventMap>(
    target: Window,
    type: K,
    handler: (e: WindowEventMap[K]) => void,
    options?: AddEventListenerOptions | boolean,
  ): Dispose;
  listen(
    target: EventTarget,
    type: string,
    handler: (e: Event) => void,
    options?: AddEventListenerOptions | boolean,
  ): Dispose;
  listen(
    target: EventTarget,
    type: string,
    handler: (e: Event) => void,
    options?: AddEventListenerOptions | boolean,
  ): Dispose {
    target.addEventListener(type, handler, options);
    return this.add(() => target.removeEventListener(type, handler, options));
  }

  run(): void {
    for (let fn = this.fns.pop(); fn; fn = this.fns.pop()) {
      try {
        fn();
      } catch (err) {
        console.error('[web-deisgn-ball] dispose failed:', err);
      }
    }
  }
}
