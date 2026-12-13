import { mount } from './index';

export * from './index';

function autoMount() {
  if (document.body) mount();
  else
    document.addEventListener('DOMContentLoaded', () => mount(), {
      once: true,
    });
}

if (typeof window !== 'undefined' && typeof document !== 'undefined')
  autoMount();
