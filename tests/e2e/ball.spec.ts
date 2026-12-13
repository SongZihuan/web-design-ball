import { expect, type Page, test } from '@playwright/test';

const ball = (page: Page) => page.locator('[data-web-design-ball] >> .ball');
const item = (page: Page, id: string) =>
  page.locator(`[data-web-design-ball] >> [data-id="${id}"]`);

async function toggle(page: Page, id: string) {
  await ball(page).click();
  await item(page, id).click();
  await page.keyboard.press('Escape');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/examples/');
  await page.evaluate(() => localStorage.clear());
  await expect(ball(page)).toBeVisible();
});

test('设计模式：页面可编辑，悬浮球自身不可编辑', async ({ page }) => {
  await toggle(page, 'design-mode');
  expect(await page.evaluate(() => document.designMode)).toBe('on');
  await expect(ball(page)).toHaveClass(/editing/);

  await page.locator('#title').click();
  await page.keyboard.press('End');
  await page.keyboard.type('（已编辑）');
  await expect(page.locator('#title')).toContainText('（已编辑）');

  // 菜单在设计模式下依然可交互，且文字不会被编辑
  await ball(page).click();
  const label = item(page, 'design-mode');
  await label.click();
  expect(await page.evaluate(() => document.designMode)).toBe('off');
  await page.keyboard.type('xyz');
  await expect(label).toHaveText('设计模式');
});

test('阻止跳转：链接、SPA 链接、表单、location.href 都被拦截', async ({
  page,
}) => {
  await toggle(page, 'navigation-guard');
  await expect(ball(page)).toHaveClass(/guarded/);

  for (const sel of [
    '#link-external',
    '#link-internal',
    '#link-spa',
    '#btn-submit',
    '#btn-location',
  ]) {
    await page.locator(sel).click();
    await page.waitForTimeout(150);
    expect(new URL(page.url()).pathname, sel).toBe('/examples/');
  }
  await expect(page.locator('#route')).toHaveText('/examples/');
  await expect(page.locator('[data-web-design-ball] >> .toast')).toHaveClass(
    /show/,
  );

  // 页内锚点照常工作
  await page.locator('#link-hash').click();
  expect(page.url()).toContain('#hash-target');
});

test('阻止刷新：reload 弹出 beforeunload 确认框', async ({ page }) => {
  await toggle(page, 'navigation-guard');
  await page.locator('#title').click(); // beforeunload 需要用户激活
  let dialogType = '';
  page.once('dialog', async (d) => {
    dialogType = d.type();
    await d.dismiss();
  });
  await page.reload({ timeout: 1500 }).catch(() => {});
  expect(dialogType).toBe('beforeunload');
});

test('关闭阻止跳转后链接正常跳转', async ({ page }) => {
  await toggle(page, 'navigation-guard');
  await toggle(page, 'navigation-guard');
  await page.locator('#link-internal').click();
  await expect(page.locator('#other')).toBeVisible();
});

test('关闭悬浮球：彻底移除并清理副作用', async ({ page }) => {
  await toggle(page, 'design-mode');
  await toggle(page, 'navigation-guard');
  await ball(page).click();
  await item(page, 'destroy').click();

  await expect(page.locator('[data-web-design-ball]')).toHaveCount(0);
  expect(await page.evaluate(() => document.designMode)).toBe('off');
  expect(await page.evaluate(() => '__WEB_DESIGN_BALL__' in window)).toBe(
    false,
  );
  await page.locator('#link-internal').click();
  await expect(page.locator('#other')).toBeVisible();
});

test('拖拽悬浮球后贴边并记住位置，拖拽不会打开菜单', async ({ page }) => {
  const box = (await ball(page).boundingBox())!;
  await page.mouse.move(box.x + 22, box.y + 22);
  await page.mouse.down();
  await page.mouse.move(200, 200, { steps: 8 });
  await page.mouse.up();
  await expect(item(page, 'design-mode')).toBeHidden();
  const hostBox = () => page.locator('[data-web-design-ball]').boundingBox();
  const after = (await hostBox())!;
  expect(after.x).toBe(12); // 贴到左边
  await page.reload();
  const restored = (await hostBox())!;
  expect(restored.x).toBe(12);
  expect(Math.round(restored.y)).toBe(Math.round(after.y));
});

test('下载页面 HTML：包含修改，不含悬浮球', async ({ page }) => {
  await page.evaluate(
    () => (document.getElementById('intro')!.textContent = '改过的文字'),
  );
  await ball(page).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    item(page, 'download-html').click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^page-\d{8}-\d{6}\.html$/);
  const fs = await import('node:fs/promises');
  const html = await fs.readFile((await download.path())!, 'utf8');
  expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
  expect(html).toContain('改过的文字');
  expect(html).not.toContain('data-web-design-ball');
});

test('阻止跳转开启时，下载功能与页面下载链接仍可用', async ({ page }) => {
  await toggle(page, 'navigation-guard');
  await ball(page).click();
  const [own] = await Promise.all([
    page.waitForEvent('download'),
    item(page, 'download-html').click(),
  ]);
  expect(own.suggestedFilename()).toMatch(/\.html$/);
  const [link] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#link-download').click(),
  ]);
  expect(link.suggestedFilename()).toBe('other.html');
});

test('复制页面 HTML', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await ball(page).click();
  await item(page, 'copy-html').click();
  await expect(page.locator('[data-web-design-ball] >> .toast')).toHaveText(
    '已复制页面 HTML',
  );
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('web-deisgn-ball 示例页');
  expect(text).not.toContain('data-web-design-ball');
});

test('IIFE 构建产物可通过 <script> 直接使用', async ({ page }) => {
  await page.goto('about:blank');
  await page.setContent(
    '<!DOCTYPE html><html><body><p>plain</p></body></html>',
  );
  await page.addScriptTag({ path: 'dist/web-deisgn-ball.iife.js' });
  await expect(ball(page)).toBeVisible();
  expect(
    await page.evaluate(() => typeof (window as any).WebDesignBall.mount),
  ).toBe('function');
  await page.evaluate(() => (window as any).WebDesignBall.unmount());
  await expect(page.locator('[data-web-design-ball]')).toHaveCount(0);
});
