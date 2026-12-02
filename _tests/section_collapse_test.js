// After building the site, run with playwright-cli run-code --filename _tests/section_collapse_test.js.
async page => {
  function assert(condition, message) {
    if (!condition) throw new Error(message);
  }

  const html = '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<link rel="stylesheet" href="/styles.css"></head><body>' +
    '<article class="post-content"><nav><a href="#locks">Locks</a> <a href="#hardware">Hardware</a></nav>' +
    '<div class="post-body">' +
    '<h1 id="intro">Introduction</h1><p>Ordinary content.</p>' +
    '<h1 id="hardware" class="collapsed">Hardware</h1><p id="hardware-text">Hardware notes.</p>' +
    '<h2 id="locks" class="collapsed">Locks <em>and clasps</em></h2><p id="lock-text">Lock details. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. More details for the five-line preview. </p>' +
    '<h3 id="sizes">Sizes</h3><p id="size-text">Nested unmarked content.</p>' +
    '<h2 id="feet">Feet</h2><p id="feet-text">Sibling subsection.</p>' +
    '<h1 id="assembly" class="collapsible">Assembly</h1><p id="assembly-text">Assembly notes.</p>' +
    '<pre><code>Example code</code></pre><ul><li><pre><code>List code</code></pre></li></ul>' +
    '<h1 id="finish">Finishing</h1><p id="finish-text">Outside both sections.</p>' +
    '<h2 id="last" class="collapsed">Final notes</h2><p id="last-text">End of article.</p>' +
    '</div><footer id="footer">Footer must stay visible.</footer></article>' +
    '<script src="/section-collapse.js"></script></body></html>';

  const pattern = 'http://section-folding.test/**';
  const errors = [];
  function recordError(error) { errors.push(error.message); }
  page.on('pageerror', recordError);
  await page.route(pattern, route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/styles.css') return route.fulfill({ path: '_site/assets/css/styles.css', contentType: 'text/css' });
    if (path === '/fonts/oxanium/font.ttf') return route.fulfill({ path: 'assets/fonts/oxanium/font.ttf', contentType: 'font/ttf' });
    if (path === '/section-collapse.js') return route.fulfill({ path: 'src/js/main/section-collapse.js', contentType: 'application/javascript' });
    return route.fulfill({ body: html, contentType: 'text/html' });
  });

  try {
    await page.goto('http://section-folding.test/');
    const hardware = page.locator('#hardware button');
    const locks = page.locator('#locks button');
    const assembly = page.locator('#assembly button');
    assert(await hardware.getAttribute('aria-expanded') === 'false', 'Closed default was ignored');
    assert(await page.locator('#hardware-text').evaluate(el => el.closest('.post-section-body').classList.contains('is-preview')), 'Closed section has no preview');
    assert(await assembly.getAttribute('aria-expanded') === 'true', 'Open default was ignored');
    assert(await page.locator('#assembly-text').isVisible(), 'Open section is hidden');
    assert(await page.locator('#footer').isVisible(), 'Final section swallowed the footer');
    assert(await page.locator('#intro button, #feet button, #finish button').count() === 0, 'Unmarked headings became controls');
    assert(await page.locator('#hardware').getAttribute('id') === 'hardware', 'Heading anchor changed');
    assert(await page.getByRole('heading', { name: 'Hardware', exact: true }).count() === 1,
      'Toggle lost the accessible heading name');

    assert(await page.locator('#last button').isDisabled(), 'Short section still collapses');
    const more = page.locator('#hardware + .post-section-body + .post-section-controls button');
    assert(await more.innerText() === 'Expand section', 'Missing explicit expand label');
    await more.click();
    assert(await more.innerText() === 'Collapse section', 'Expanded label did not change');
    assert(await page.locator('#hardware-text').isVisible(), 'Mouse toggle did not open section');
    assert(await page.locator('#lock-text').evaluate(el => el.closest('.post-section-body').classList.contains('is-preview')), 'Opening parent changed nested default');
    assert(await page.locator('#feet-text').isVisible(), 'Nested boundary swallowed sibling subsection');
    await locks.focus();
    await page.keyboard.press('Enter');
    assert(await page.locator('#size-text').isVisible(), 'Nested section excluded lower-level headings');
    await page.keyboard.press('Space');
    assert(await page.locator('#lock-text').evaluate(el => el.closest('.post-section-body').classList.contains('is-preview')), 'Space did not close section');
    await hardware.click();
    assert(await page.locator('#assembly-text').isVisible(), 'Parent swallowed next same-level section');

    await page.getByRole('link', { name: 'Locks', exact: true }).click();
    assert(await hardware.getAttribute('aria-expanded') === 'true', 'Anchor did not reveal parent');
    assert(await locks.getAttribute('aria-expanded') === 'true', 'Anchor did not reveal target section');
    assert(await page.locator('#lock-text').isVisible(), 'Anchor content remains hidden');
    await page.reload();
    assert(await page.locator('#lock-text').isVisible(), 'Direct fragment failed after reload');
    await page.goto('http://section-folding.test/#size-text');
    assert(await page.locator('#size-text').isVisible(), 'Deep fragment did not reveal all ancestors');
    await page.goto('http://section-folding.test/');
    await page.evaluate(() => { location.hash = '#locks'; });
    await page.waitForFunction(() => document.querySelector('#locks button').getAttribute('aria-expanded') === 'true');
    assert(await page.locator('#lock-text').isVisible(), 'Hash-change navigation failed');

    await page.goto('http://section-folding.test/');
    await page.emulateMedia({ media: 'print' });
    assert(await page.locator('#lock-text').isVisible() && await page.locator('#last-text').isVisible(),
      'Print leaves collapsed content hidden');
    await page.emulateMedia({ media: 'screen' });
    assert(await page.locator('#lock-text').evaluate(el => el.closest('.post-section-body').classList.contains('is-preview')), 'Printing changed screen state');

    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const metrics = await page.evaluate(() => {
        const heading = document.querySelector('#hardware');
        const button = heading.querySelector('button');
        const reference = document.querySelector('#intro');
        return {
          headingFont: getComputedStyle(heading).fontSize,
          buttonFont: getComputedStyle(button).fontSize,
          referenceFont: getComputedStyle(reference).fontSize,
          controlLeft: document.querySelector('#hardware + .post-section-body + .post-section-controls button').getBoundingClientRect().left,
          textLeft: button.getBoundingClientRect().left,
          headingLeft: heading.getBoundingClientRect().left,
          referenceLeft: reference.getBoundingClientRect().left,
          overflow: document.documentElement.scrollWidth > innerWidth
        };
      });
      assert(metrics.headingFont === metrics.buttonFont && metrics.buttonFont === metrics.referenceFont,
        'Toggle lost heading typography at ' + width);
      assert(Math.abs(metrics.controlLeft - metrics.textLeft) < 1, 'Expand control is outside text column at ' + width);
      assert(metrics.headingLeft === metrics.referenceLeft && !metrics.overflow,
        'Heading alignment or overflow changed at ' + width);
      for (const expanded of [true, false]) {
        const control = page.locator('#hardware + .post-section-body + .post-section-controls button');
        if (await control.getAttribute('aria-expanded') !== String(expanded)) await control.click();
        await page.evaluate(() => document.fonts.ready);
        const alignment = await control.evaluate(button => {
          const style = getComputedStyle(button);
          const box = button.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(button);
          const text = range.getBoundingClientRect();
          return {
            font: style.fontSize,
            paragraphFont: getComputedStyle(document.querySelector('#hardware-text')).fontSize,
            offset: Math.abs((text.top + text.bottom - box.top - box.bottom) / 2),
            centered: style.alignItems === 'center',
            paddingEqual: style.paddingTop === style.paddingBottom
          };
        });
        assert(alignment.font === alignment.paragraphFont,
          'Section control does not match paragraph text at ' + width);
        assert(alignment.centered && alignment.paddingEqual && alignment.offset <= 1,
          'Section control label is not vertically centered at ' + width);
      }
    }

    const noScript = await page.context().browser().newContext({ javaScriptEnabled: false });
    try {
      await noScript.route(pattern, route => {
        if (new URL(route.request().url()).pathname === '/fonts/oxanium/font.ttf') {
          return route.fulfill({ path: 'assets/fonts/oxanium/font.ttf', contentType: 'font/ttf' });
        }
        if (new URL(route.request().url()).pathname === '/styles.css') {
          return route.fulfill({ path: '_site/assets/css/styles.css', contentType: 'text/css' });
        }
        return route.fulfill({ body: html, contentType: 'text/html' });
      });
      const fallback = await noScript.newPage();
      await fallback.goto('http://section-folding.test/');
      assert(await fallback.locator('#hardware-text').isVisible() && await fallback.locator('#lock-text').isVisible(),
        'No-JavaScript fallback hides article content');
    } finally {
      await noScript.close();
    }
    assert(errors.length === 0, 'Browser errors: ' + errors.join('; '));
    return 'PASS: defaults, boundaries, nested state, accessible heading, mouse/keyboard, anchors, reload, print, mobile/desktop typography, and no-JavaScript fallback';
  } finally {
    await page.emulateMedia({ media: 'screen' });
    await page.unroute(pattern);
    page.off('pageerror', recordError);
  }
}
