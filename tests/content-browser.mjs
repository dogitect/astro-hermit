import assert from 'node:assert/strict';

async function insideViewport(locator) {
  const frame = await locator.boundingBox();
  const { width, height } = locator.page().viewportSize();
  assert.ok(
    frame &&
      frame.x >= 0 &&
      frame.y >= 0 &&
      frame.x + frame.width <= width + 1 &&
      frame.y + frame.height <= height + 1,
    JSON.stringify(frame),
  );
}

function captureCopy() {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      async writeText(value) {
        window.copied = value;
      },
    },
  });
}

async function checkNotePosition(page, marker) {
  const gaps = await marker.evaluate(async (button) => {
    button.scrollIntoView({ block: 'center', behavior: 'instant' });
    const box = button.popoverTargetElement;
    const visible = [];
    function sample() {
      if (box.matches(':popover-open') && getComputedStyle(box).visibility === 'visible')
        visible.push(box.getBoundingClientRect().top - button.getBoundingClientRect().bottom);
    }
    // Include the opening task itself. Waiting for toggle would miss a centred first frame.
    button.click();
    sample();
    for (let frame = 0; frame < 3; frame++) {
      await new Promise(requestAnimationFrame);
      sample();
    }
    return visible;
  });
  assert.ok(gaps.length && gaps.every((gap) => gap >= 4 && gap <= 8), JSON.stringify(gaps));
  await marker.evaluate((button) => {
    window.scrollBy(0, button.getBoundingClientRect().bottom - innerHeight + 86);
  });
  const above = (button) => {
    const note = button.popoverTargetElement.getBoundingClientRect();
    const gap = button.getBoundingClientRect().top - note.bottom;
    return note.height > 0 && gap >= 4 && gap <= 8;
  };
  await page.waitForFunction(above, await marker.elementHandle());
  await marker.evaluate((button) => {
    for (let i = 0; i < 6; i++) button.click();
  });
  const note = page.locator('.annotation:popover-open');
  await note.waitFor();
  await insideViewport(note);
  assert.ok(await marker.evaluate(above));
  await page.keyboard.press('Escape');
  await note.waitFor({ state: 'hidden' });
}

async function checkCardLinks(page, address) {
  const cards = page.locator('.content-cards > ul > li');
  const paths = ['setup/installation/', 'setup/configuration/#themeaccent'];
  for (const [index, path] of paths.entries()) {
    const card = cards.nth(index);
    const description = await card.evaluate((el) => {
      const text = el.lastElementChild.getBoundingClientRect();
      return { x: 32, y: text.top - el.getBoundingClientRect().top + text.height / 2 };
    });
    const points = [{ x: 10, y: 10 }, description];
    for (const position of points) {
      await card.hover({ position });
      assert.ok(
        await card.evaluate((el) => {
          const link = el.querySelector('a:hover');
          return link && getComputedStyle(el).borderLeftColor === getComputedStyle(link).color;
        }),
      );
    }
    await card.click({ position: points[index] });
    await page.waitForURL(address + path);
    await page.goto(address + 'reference/grids/');
    await page.evaluate(() => document.fonts.ready);
  }
}

export async function contentChecks(page, address, accessible) {
  // Retain the test boundary on direct links and full reloads as well as normal navigation.
  await page.addInitScript(captureCopy);
  const go = async (path) => {
    const response = await page.goto(address + 'reference/' + path);
    assert.equal(response.status(), 200);
    await page.evaluate(() => document.fonts.ready);
  };
  const key = (key) => page.keyboard.press(key);
  const content = page.locator('.prose');
  const open = page.locator('.annotation:popover-open');
  const mobile = page.viewportSize().width < 900;
  await go('admonitions/');
  const collapsed = content.locator('details.notice').first();
  const summary = collapsed.locator('summary');
  await summary.press('Enter');
  assert.ok(await collapsed.locator('p').isVisible());
  await summary.press('Space');
  assert.ok(await collapsed.locator('p').isHidden());
  assert.ok(await content.locator('.notice-example .notice-success').isVisible());
  const article = await content.boundingBox(),
    aside = await content.locator('.float-end').boundingBox();
  assert.ok(Math.abs(aside.x + aside.width - article.x - article.width) < 1);
  assert.ok(mobile ? aside.width === article.width : aside.width < article.width / 2);

  await go('annotations/');
  const firstNote = content.getByRole('button', { name: 'Show note 1', exact: true });
  await checkNotePosition(page, firstNote);
  await firstNote.press('Enter');
  await open.waitFor();
  await insideViewport(open);
  assert.match(await open.innerText(), /dist\/index\.html/);
  await key('Escape');
  await open.waitFor({ state: 'hidden' });
  const parent = content.getByRole('button', { name: 'Show note 3' });
  await parent.click();
  await open.locator('.annotation-marker').press('Space');
  await page.waitForFunction(
    () => document.querySelectorAll('.annotation:popover-open').length === 2,
  );
  await key('Escape');
  assert.equal(await open.count(), 1);
  await open.getByRole('button', { name: 'Close note' }).click();
  await open.waitFor({ state: 'hidden' });
  await content.locator('#tabs-review-published-label').click();
  await content.locator('#tabs-review-published .annotation-marker').click();
  assert.match(await open.innerText(), /complete title/);
  await key('Escape');

  await go('buttons/');
  assert.equal(
    await content.getByRole('link', { name: 'Read the installation guide' }).getAttribute('href'),
    new URL('setup/installation/', address).pathname,
  );
  const primary = content.getByRole('link', { name: 'Start a handbook' });
  await primary.hover();
  await primary.focus();
  assert.equal(
    await primary.getAttribute('href'),
    new URL('getting-started/quick-start/', address).pathname,
  );
  const disabled = content.getByRole('link', { name: 'Open the previous report' });
  assert.equal(await disabled.getAttribute('aria-disabled'), 'true');
  assert.equal(await disabled.getAttribute('href'), null);
  await primary.press('Enter');
  await page.waitForURL(address + 'getting-started/quick-start/');

  await go('code-blocks/');
  const example = content.locator('.code-block:has(pre[data-language=yaml])');
  const select = example.locator('.code-select');
  await select.press('Enter');
  const lines = example.locator('.line-number');
  await lines.nth(1).press('Enter');
  await lines.nth(2).press('Enter');
  assert.equal(await example.locator('.line[data-selected]').count(), 2);
  await example.locator('.code-copy').click();
  assert.equal(await page.evaluate(() => window.copied), 'theme:\n  accent: evergreen');
  const range = page.url();
  assert.match(range, /#code-\d+-L2-L3$/);
  await page.reload();
  await example.locator('.line[data-selected]').first().waitFor();
  assert.equal(await example.locator('.line[data-selected]').count(), 2);
  await select.press('Escape');
  assert.equal(await example.locator('.line[data-selected]').count(), 0);
  assert.equal(new URL(page.url()).hash, '');
  await page.goto(range.replace('-L3', '-L99'));
  assert.equal(await example.locator('.line[data-selected]').count(), 0);
  await page.goto(address + 'reference/code-blocks/');
  await select.press('Enter');
  await lines.nth(2).press('Enter');
  await lines.nth(1).press('Enter');
  assert.equal(page.url(), range);
  await key('Escape');
  await lines.nth(1).click();
  assert.match(page.url(), /#code-\d+-L2$/);
  const annotation = content.locator('pre .annotation-marker').first();
  await annotation.press('Enter');
  assert.match(await open.innerText(), /identifier stable/);
  await key('Escape');
  const json = content.locator('.code-block:has(pre[data-language=json])');
  await json.locator('.code-copy').click();
  assert.equal(await page.evaluate(() => window.copied), '{ "state": "ready" }');
  const uncopyable = content
    .locator('.code-block')
    .filter({ has: page.locator('.code-title', { hasText: 'Illustrative output' }) });
  assert.equal(await uncopyable.count(), 1);
  assert.equal(await uncopyable.locator('.code-copy').count(), 0);
  assert.ok(
    await content
      .locator('pre[data-language=text]')
      .last()
      .evaluate((el) => el.scrollWidth > el.clientWidth),
  );
  assert.ok((await content.locator('.line[data-highlight]').count()) === 3);
  const tokens = content.locator('pre[data-language=ts] span[style]');
  const colours = () =>
    tokens.evaluateAll((spans) => [...new Set(spans.map((s) => getComputedStyle(s).color))]);
  const light = await colours();
  assert.ok(light.length > 3);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.locator('html[data-theme=dark]').waitFor();
  const dark = await colours();
  assert.ok(dark.length > 3);
  assert.notDeepEqual(light, dark);
  await page.emulateMedia({ colorScheme: 'light' });

  await go('content-tabs/');
  const first = page.locator('#tabs-greeting');
  const chosen = first.getByRole('tab', { selected: true });
  await chosen.waitFor();
  assert.equal(await chosen.innerText(), 'JavaScript');
  await chosen.press('ArrowRight');
  assert.equal(await chosen.innerText(), 'Python');
  assert.ok(await page.locator('#tabs-call-python').isVisible());
  assert.match(page.url(), /#tabs-greeting-python$/);
  await chosen.press('Home');
  assert.equal(await chosen.innerText(), 'JavaScript');
  await chosen.press('End');
  assert.equal(await chosen.innerText(), 'Python');
  await page.locator('#tabs-review-after-sharing-label').click();
  assert.ok(await page.locator('#tabs-check').isHidden());
  await page.goto(address + 'reference/content-tabs/#tabs-check-search');
  await page.locator('#tabs-check-search .notice').waitFor();
  await page.reload();
  await page.locator('#tabs-check-search .notice').waitFor();
  assert.equal(await chosen.innerText(), 'Python');
  await page.locator('#tabs-call-javascript-label').click();
  assert.equal(await chosen.innerText(), 'JavaScript');
  await accessible(page);

  await go('data-tables/');
  const queue = content.locator('table').filter({ hasText: 'Review queue' });
  const heading = queue.getByRole('button', { name: 'Open comments' });
  const numbers = () => queue.locator('td:nth-child(2)').allInnerTexts();
  assert.deepEqual(await numbers(), ['10', '2', '4']);
  await heading.press('Enter');
  assert.deepEqual(await numbers(), ['2', '4', '10']);
  await heading.press('Space');
  assert.deepEqual(await numbers(), ['10', '4', '2']);
  await heading.click();
  assert.deepEqual(await numbers(), ['10', '2', '4']);
  const csv = content.locator('table').filter({ hasText: 'Pre-publication checks' });
  await csv.getByRole('button', { name: 'Links' }).click();
  assert.equal(
    await csv.locator('tbody tr').first().locator('td').first().innerText(),
    'Configuration',
  );

  await go('diagrams/');
  const figures = page.locator('figure.diagram');
  assert.equal(await figures.count(), 10);
  const firstImage = figures.first().locator('img:visible');
  await firstImage.evaluate((n) => n.decode());
  const lightImage = await firstImage.getAttribute('src');
  assert.ok(lightImage.startsWith('data:image/svg+xml;base64,'));
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.locator('html[data-theme=dark]').waitFor();
  assert.equal(await figures.locator('img.only-dark:visible').count(), 10);
  assert.notEqual(await firstImage.getAttribute('src'), lightImage);
  await firstImage.evaluate((n) => n.decode());
  const source = figures.first().getByText('View source', { exact: true });
  await source.press('Enter');
  await figures.first().locator('.code-copy').click();
  assert.match(await page.evaluate(() => window.copied), /^flowchart TD\n/);
  assert.equal(await page.locator('.diagram-fallback').count(), 1);
  assert.equal(await page.locator('.diagram-scroll svg').count(), 0);
  await page.emulateMedia({ colorScheme: 'light' });

  await go('footnotes/');
  const refs = content.locator('[data-footnote-ref]');
  const hint = page.locator('#hermit-tooltip');
  await refs.first().focus();
  await hint.waitFor();
  assert.match(await hint.innerText(), /domain root/);
  await key('Escape');
  await hint.waitFor({ state: 'hidden' });
  await refs.nth(2).press('Enter');
  assert.match(page.url(), /#user-content-fn-labels$/);
  await content.locator('[data-footnote-backref]').nth(2).press('Enter');
  assert.match(page.url(), /#user-content-fnref-labels-2$/);
  await go('formatting/');
  for (const selector of ['mark', 'ins', 'del', 'sub', 'sup', 'small', 'kbd']) {
    assert.ok(await content.locator(selector).first().isVisible(), selector);
  }
  await go('grids/');
  await checkCardLinks(page, address);
  const cards = content.locator('.content-card');
  assert.equal(
    (await cards.first().boundingBox()).y === (await cards.last().boundingBox()).y,
    !mobile,
  );
  await go('icons-emojis/');
  assert.equal(
    await content
      .locator('.inline-icon.pulse .icon')
      .evaluate((el) => getComputedStyle(el).animationName),
    'none',
  );
  assert.ok((await content.locator('table .inline-icon').count()) > 30);
  assert.ok((await content.innerText()).includes('👋'));
  const finder = content.getByRole('searchbox', { name: 'Find an icon or emoji' });
  await finder.fill('file code');
  await finder.press('Tab');
  await key('Enter');
  await page.waitForFunction(() => window.copied === ':icon[file-code]');
  await finder.fill(':wave:');
  await content.getByRole('button', { name: 'Copy :wave:', exact: true }).click();
  await page.waitForFunction(() => window.copied === ':wave:');
  await finder.fill('no-such-symbol');
  await content.getByText('No matching symbols').waitFor();
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }),
  );
  await finder.fill('smile');
  await content.getByRole('button', { name: 'Copy :icon[smile]', exact: true }).click();
  await content.getByText('Copy failed.', { exact: false }).waitFor();
  await accessible(page);
  await go('images/');
  const zoom = content.locator('.zoom-open');
  await zoom.press('Enter');
  const modal = page.locator('dialog.zoom-dialog');
  await modal.locator('img').evaluate((n) => n.decode());
  await insideViewport(modal);
  await key('Escape');
  await zoom.locator('img').waitFor();
  await zoom.page().locator('.zoom-open:focus').waitFor();
  assert.equal(await content.locator('.only-light img:visible').count(), 1);
  await page.emulateMedia({ colorScheme: 'dark' });
  await content.locator('.only-dark img:visible').waitFor();
  assert.equal(await content.locator('.only-light img:visible').count(), 0);
  await page.emulateMedia({ colorScheme: 'light' });
  await go('lists/');
  assert.equal(await content.locator('input[type=checkbox]:disabled').count(), 4);
  assert.equal(await content.locator('dd').count(), 3);
  await go('math/');
  assert.equal(await content.locator('math[display=block]').count(), 2);
  assert.equal(await content.locator('.content-error').count(), 1);
  await go('tooltips/');
  const term = content.locator('abbr').filter({ hasText: 'DNS' });
  await term.hover();
  await hint.waitFor();
  await insideViewport(hint);
  assert.equal(await hint.textContent(), 'Domain Name System');
  await key('Escape');
  await hint.waitFor({ state: 'hidden' });
  await term.focus();
  await hint.waitFor();
  await term.press('Tab');
  assert.ok(!(await hint.innerText()).includes('Domain Name System') || !(await hint.isVisible()));
  const link = content.getByRole('link', { name: 'Deployment', exact: true });
  await link.focus();
  assert.match(await hint.innerText(), /GitHub Pages/);
  await key('Escape');
  await page.goto(address + 'getting-started/writing-documentation/');
  assert.equal(await page.locator('h1').innerText(), 'Writing documentation');
  assert.equal(
    await page.locator('.pager [rel="prev"]').getAttribute('href'),
    new URL('getting-started/quick-start/', address).pathname,
  );
  assert.equal(
    await page.locator('.pager [rel="next"]').getAttribute('href'),
    new URL('setup/installation/', address).pathname,
  );
  await content.locator('.code-copy').nth(1).click();
  assert.match(await page.evaluate(() => window.copied), /new heading/);
  assert.deepEqual(
    await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map((r) => r.name)
        .filter((url) => /mermaid|katex|mathjax|search\.json/i.test(url)),
    ),
    [],
  );
  console.log(
    'Verified the writing guide and all 15 Reference pages at',
    page.viewportSize().width,
  );
}
