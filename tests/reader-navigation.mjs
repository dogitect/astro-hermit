import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

// A second activation can beat the queued close event. Wait for that event to run.
async function reopen(dialog, selector) {
  await dialog.evaluate(async (box, trigger) => {
    const closed = new Promise((resolve) => box.addEventListener('close', resolve, { once: true }));
    box.close();
    document.querySelector(trigger).click();
    await closed;
  }, selector);
}

export async function outlineWidths(page, address) {
  await page.goto(address + 'setup/deployment/');
  const button = page.locator('.outline-open');
  const rail = page.locator('.reader #hermit-outline');
  const sheet = page.locator('#hermit-sheet');
  const resize = (width) => page.setViewportSize({ width, height: 850 });
  for (const width of [899, 900, 940, 1024, 1199]) {
    await resize(width);
    assert.ok(await button.isVisible(), 'Missing outline button at ' + width);
    assert.ok(await rail.isHidden());
    await button.press('Enter');
    await sheet.locator('.outline-close:focus').waitFor();
    await sheet.locator('a[href="#build-the-site"]').press('Enter');
    await sheet.waitFor({ state: 'hidden' });
    assert.ok(page.url().endsWith('#build-the-site'));
    assert.equal(await page.evaluate(() => document.activeElement.id), 'build-the-site');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
  await button.click();
  await reopen(sheet, '.outline-open');
  await sheet.locator('.outline-close:focus').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.outline-open:focus').waitFor();
  await button.click();
  await resize(1200);
  await rail.waitFor();
  assert.ok(await button.isHidden());
  assert.ok(await sheet.isHidden());
  await resize(900);
  const drawer = page.locator('#hermit-drawer');
  await page.locator('.tree-toggle').click();
  await reopen(drawer, '.tree-toggle');
  await drawer.locator('#hermit-tree a[aria-current="page"]:focus').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.reader .tree-toggle:focus').waitFor();
  await button.click();
  await resize(899);
  assert.ok(await sheet.isVisible());
  await sheet.locator('.outline-close').click();
  await resize(1440);
  await rail.waitFor();
}

export async function staticNavigation(address, disableScripts) {
  const profile = await mkdtemp(join(tmpdir(), 'hermit-static-'));
  let context;
  try {
    context = await chromium.launchPersistentContext(profile, {
      channel: 'chrome',
      headless: true,
      javaScriptEnabled: !disableScripts,
    });
    const page = context.pages()[0];
    page.setDefaultTimeout(5000);
    if (!disableScripts) {
      await page.route('**/*.js', (route) => route.abort());
      await page.addInitScript((base) => {
        localStorage.setItem('hermit-tree:' + base, 'closed');
      }, new URL(address).pathname);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(address + 'setup/deployment/');
    if (!disableScripts) assert.ok(await page.locator('html[data-collapsed]').count());
    const tree = page.locator('#hermit-tree');
    const outline = page.locator('#hermit-outline');
    for (const width of [390, 1024, 1200]) {
      await page.setViewportSize({ width, height: 844 });
      assert.ok(await tree.isVisible(), 'Missing static tree at ' + width);
      assert.ok(await outline.isVisible(), 'Missing static outline at ' + width);
      assert.equal(
        await page
          .locator('.tree-toggle:visible,.outline-open:visible,.outline-close:visible')
          .count(),
        0,
      );
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.skip').press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'hermit-main');
    await outline.locator('a[href="#build-the-site"]').press('Enter');
    await page.waitForURL(address + 'setup/deployment/#build-the-site');
    await tree.getByRole('link', { name: 'Installation', exact: true }).click();
    await page.waitForURL(address + 'setup/installation/');
    assert.equal(await page.locator('h1').innerText(), 'Installation');
    await page.goto(address + 'reference/annotations/');
    await page.locator('.annotation-marker').first().click();
    await page.locator('.annotation:popover-open').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.annotation:popover-open').waitFor({ state: 'detached' });
  } finally {
    await context?.close();
    await rm(profile, { recursive: true, force: true });
  }
}
