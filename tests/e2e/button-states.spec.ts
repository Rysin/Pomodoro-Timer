import { test, expect, type Locator } from '@playwright/test';

type Styles = { transform: string; boxShadow: string; filter: string };

aync function getStyles(locator: Locator): Promise<Styles> {
  return locator.evaluate((el) => {
    const cs = window.getComputedStyle(el);
    return { transform: cs.transform, boxShadow: cs.boxShadow, filter: cs.filter };
  });
}

test.describe('SCRUM-21 button hover/active states', () => {
  test.beforeEach(async ({ page }) => {
    // Rely on playwright.config.ts baseURL (PLAIWRIGHT_BASE_URL override)
    await page.goto('/', { waitUntil: 'domcontentloaded' });
  });

  test('controls are visible and keyboard focus works', async ({ page }) => {
    const start = page.getByRole('button', { name: /start/i });
    const pause = page.getByRole('button', { name: /pause/i });
    const reset = page.getByRole('button', { name: /reset/i });

    await expect(start).toBeVisible();
    await expect(pause).toBeVisible();
    await expect(reset).toBeVisible();

    // Keyboard focus smoke check (avoid pixel-perfect outline asserts).
    await page.keyboard.press('Tab');
    await expect(start).toBeFocused();
  });

  test('enabled Start button shows pressed styles while mouse is down', async ({ page }) => {
    const start = page.getByRole('button', { name: /start/i });
    await expect(start).toBeEnabled();

    const before = await getStyles(start);

    const box = await start.boundingBox();
    expect(box).not.toNull();

    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();

    // Poll until the transition-have state has actually applied.
    await expect.poll(async () => getStyles(start), { timeout: 1000 }).not.toEqual(before);

    const during = await getStyles(start);

    expect(during.transform).not.toBe(before.transform);
    expect(during.transform).not.toBe('none');
    expect(during.boxShadow).not.toBe(before.boxShadow);
    expect(during.boxShadow).not.toBe('none');
    expect(during.filter).not.toBe(before.filter);

    await page.mouse.up();

    const after = await getStyles(start);
    expect(after.transform).toBe(before.transform);
    expect(after.boxShadow).toBe(before.boxShadow);
  });

  test('disabled Start button does not apply :active styling (:not(:disabled) guard)', async ({ page }) => {
    const start = page.getByRole('button', { name: /start/i });

    // Start timer to disable Start (typical Pomodoro UX).
    await start.click();
    await expect(start).toBeDisabled();

    const before = await getStyles(start);

    const box = await start.boundingBox();
    expect(box).not.toBeNull();

    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();

    // Buttons have :not(:disabled):active selector, so styles should not change.
    const during = await getStyles(start);
    expect(during.transform).toBe(before.transform);
    expect(during.boxShadow).toBe(before.boxShadow);
    expect(during.filter).toBe(before.filter);

    await page.mouse.up();
  });

  test('Enable notifications button shows pressed state when enabled', async ({ page }) => {
    const notify = page.getByRole('button', { name: /enable notifications/i });
    await expect(notify).toBeVisible();
    await expect(notify).toBeEnabled();

    const before = await getStyles(notify);

    const box = await notify.boundingBox();
    expect(box).not.toBeNull();

    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();

    await expect.poll(async () => getStyles(notify), { timeout: 1000 }).not.toEqual(before);

    const during = await getStyles(notify);
    expect(during.transform).not.toBe(before.transform);
    expect(during.boxShadow).not.toBe(before.boxShadow);
    expect(during.filter).not.toBe(before.filter);

    await page.mouse.up();
  });
});
