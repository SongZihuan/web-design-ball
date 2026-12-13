export const styles: string = /* css */ `
:host {
  all: initial;
  position: fixed;
  z-index: 2147483647;
  width: 44px;
  height: 44px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 13px;
  line-height: 1.4;
  color: #1f2328;
  -webkit-user-modify: read-only;
  user-select: none;
}
* { box-sizing: border-box; }

.ball {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: none;
  padding: 0;
  display: grid;
  place-items: center;
  cursor: grab;
  color: #fff;
  background: #24292f;
  box-shadow: 0 4px 14px rgba(0, 0, 0, .28);
  touch-action: none;
  transition: transform .15s ease, background .15s ease;
}
.ball:hover { transform: scale(1.06); }
.ball:active { cursor: grabbing; }
.ball:focus-visible { outline: 2px solid #0969da; outline-offset: 2px; }
.ball.editing { background: #1a7f37; }
.ball.guarded::after {
  content: "";
  position: absolute;
  top: 2px;
  right: 2px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #d4a72c;
  border: 2px solid #fff;
}
.ball svg { width: 22px; height: 22px; pointer-events: none; }

.menu {
  position: absolute;
  width: 220px;
  padding: 6px;
  background: #fff;
  border: 1px solid #d0d7de;
  border-radius: 10px;
  box-shadow: 0 8px 24px rgba(140, 149, 159, .3);
  display: none;
}
.menu.open { display: block; }
.menu.below { top: 52px; }
.menu.above { bottom: 52px; }
.menu.right { left: 0; }
.menu.left  { right: 0; }

.item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.item:hover, .item:focus-visible { background: #f3f4f6; outline: none; }
.item.danger { color: #cf222e; }
.sep { height: 1px; margin: 4px 2px; background: #d8dee4; }

.switch {
  flex: none;
  position: relative;
  width: 30px;
  height: 18px;
  border-radius: 9px;
  background: #afb8c1;
  transition: background .15s ease;
}
.switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #fff;
  transition: transform .15s ease;
}
[aria-checked="true"] .switch { background: #1a7f37; }
[aria-checked="true"] .switch::after { transform: translateX(12px); }

.toast {
  position: absolute;
  max-width: 260px;
  width: max-content;
  padding: 6px 10px;
  border-radius: 6px;
  background: rgba(31, 35, 40, .92);
  color: #fff;
  font-size: 12px;
  word-break: break-all;
  pointer-events: none;
  opacity: 0;
  transition: opacity .2s ease;
}
.toast.show { opacity: 1; }
.toast.below { top: 52px; }
.toast.above { bottom: 52px; }
.toast.right { left: 0; }
.toast.left  { right: 0; }
.menu.open ~ .toast { display: none; }
`;
