import { HOST_ATTR } from '../constants';

/** 序列化当前页面（包含 designMode 下的手动修改），剔除悬浮球自身 */
export function serializeDocument(doc: Document = document): string {
  const root = doc.documentElement.cloneNode(true) as HTMLElement;
  for (const el of root.querySelectorAll(`[${HOST_ATTR}]`)) el.remove();

  const dt = doc.doctype;
  const doctype = dt
    ? `<!DOCTYPE ${dt.name}${dt.publicId ? ` PUBLIC "${dt.publicId}"` : ''}${
        !dt.publicId && dt.systemId ? ' SYSTEM' : ''
      }${dt.systemId ? ` "${dt.systemId}"` : ''}>\n`
    : '';
  return doctype + root.outerHTML;
}

export async function copyHtml(): Promise<void> {
  const html = serializeDocument();
  try {
    await navigator.clipboard.writeText(html);
    return;
  } catch {
    // 非安全上下文（如 http 局域网地址）下 clipboard API 不可用，退回 execCommand
  }
  const ta = document.createElement('textarea');
  ta.value = html;
  ta.setAttribute(HOST_ATTR, '');
  ta.style.cssText =
    'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  if (!ok) throw new Error('copy failed');
}

function timestamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(
    d.getMinutes(),
  )}${p(d.getSeconds())}`;
}

export function downloadHtml(): string {
  const html = serializeDocument();
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const filename = `page-${timestamp()}.html`;
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.setAttribute(HOST_ATTR, '');
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
