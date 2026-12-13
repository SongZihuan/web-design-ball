import type { Disposer } from '../disposer';

export interface DesignModeController {
  readonly enabled: boolean;
  set(on: boolean): void;
}

/** 切换 document.designMode；销毁时恢复为挂载前的原始值 */
export function createDesignMode(disposer: Disposer): DesignModeController {
  const original = document.designMode;
  disposer.add(() => {
    document.designMode = original;
  });

  return {
    get enabled() {
      return document.designMode === 'on';
    },
    set(on) {
      document.designMode = on ? 'on' : 'off';
    },
  };
}
