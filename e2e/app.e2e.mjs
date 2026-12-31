// End-to-end checks in a real browser against the production build.
// Run with:  npm run e2e     (builds first, then runs these)
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { cardCount, dialogRect, newPage, openFirstPlate, pressButton, settle, shownCount, startApp, typeInto } from './helpers.mjs';

let app;
before(async () => { app = await startApp(); });
after(async () => { await app?.close(); });

/** Run a test body on a fresh page (own storage) and always close it. */
async function withPage(options, body) {
  const page = await newPage(app, options);
  try {
    await body(page);
    assert.deepEqual(page.problems, [], 'the browser console should stay clean');
  } finally {
    await page.closeAll();
  }
}

const cssTokens = (code) => [...code.matchAll(/--bg: (#[0-9a-f]{6});[\s\S]*?--text: (#[0-9a-f]{6});/g)].map((m) => ({ bg: m[1], text: m[2] }));

/** Record Web Animations calls so a test can inspect what actually ran, even after an animation finishes. */
async function installAnimationLog(page) {
  await page.evaluate(() => {
    window.__motionLog = [];
    const original = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      const rect = this.getBoundingClientRect();
      window.__motionLog.push({
        tag: this.tagName,
        id: this.id || '',
        comboId: this.dataset?.comboId ?? '',
        near: rect.bottom >= -80 && rect.top <= window.innerHeight + 80 && rect.right >= -80 && rect.left <= window.innerWidth + 80,
        keyframes: Array.isArray(keyframes) ? keyframes.map((frame) => ({ ...frame })) : keyframes,
        timing: typeof options === 'number' ? { duration: options } : { ...options },
      });
      return original.call(this, keyframes, options);
    };
  });
}

const motionLog = (page) => page.evaluate(() => window.__motionLog);

const readCard = (page, id) =>
  page.evaluate((id) => {
    const card = document.querySelector(`article[data-combo-id="${id}"]`);
    const cs = getComputedStyle(card);
    const m = new DOMMatrixReadOnly(cs.transform);
    return { transform: cs.transform, a: m.a, b: m.b, f: m.f, shadow: cs.boxShadow };
  }, id);

const expandWheel = async (page) => {
  await pressButton(page, 'Expand wheel');
  await settle(160);
};

const openMoreFilters = async (page) => {
  await pressButton(page, 'More filters');
  await settle(160);
};

const selectPaletteSection = (page, label) =>
  pressButton(page, label, { within: 'dialog [role="group"][aria-label="Palette sections"]' });

const openProofRoom = async (page) => {
  await page.waitForSelector('dialog[open]');
  await settle(200);
  await selectPaletteSection(page, 'Preview');
  await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
  await settle(200);
};

const selectProofScene = (page, name) =>
  pressButton(page, name, { within: 'dialog [role="group"][aria-label="Proof scene"]' });

describe('loading and safety', () => {
  it('shows all 348 plates with no console problems', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      assert.equal(await cardCount(page), 348);
      assert.equal(await shownCount(page), 348);
      assert.equal(await page.$eval('section[aria-label="Combinations"] p[aria-live="polite"]', (p) => p.textContent.trim()), 'Showing 348 of 348 palettes');
      assert.match(await page.$eval('h1', (h) => h.textContent), /wada\s*Lab/i);
    }));

  it('makes no request to any other site, and ships a Content-Security-Policy', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const own = new URL(app.url).origin;
      const foreign = page.requests.filter((url) => !url.startsWith(own) && !url.startsWith('data:') && !url.startsWith('blob:'));
      assert.deepEqual(foreign, []);
      const csp = await page.$eval('meta[http-equiv="Content-Security-Policy"]', (meta) => meta.content);
      assert.match(csp, /default-src 'none'/);
      assert.match(csp, /script-src 'self'/);
    }));
});

describe('filters and search', () => {
  it('combines filters by the rules in section 4.9', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await pressButton(page, 'Great for text', { pressed: true });
      assert.equal(await shownCount(page), 60);
      await pressButton(page, 'Good for text', { pressed: true });
      assert.equal(await shownCount(page), 135, 'AAA and AA together');
      await pressButton(page, 'Clear all');
      await pressButton(page, '2 colours', { pressed: true });
      await pressButton(page, '4 colours', { pressed: true });
      assert.equal(await shownCount(page), 228, 'two sizes together give the union');
      await pressButton(page, 'Clear all');
      await openMoreFilters(page);
      await pressButton(page, 'Reds & pinks', { pressed: true });
      await pressButton(page, 'Blues', { pressed: true });
      assert.equal(await shownCount(page), 81, 'two collections give plates containing both');
      await pressButton(page, 'Clear all');
      await openMoreFilters(page);
      await pressButton(page, 'Blues', { pressed: true });
      await pressButton(page, 'Neutrals', { pressed: true });
      assert.equal(await shownCount(page), 10);
      assert.equal(await cardCount(page), 10);
    }));

  it('keeps opposite tone tags exclusive and intersects the rest', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await openMoreFilters(page);
      await pressButton(page, 'Warm', { pressed: true });
      const warm = await shownCount(page);
      await pressButton(page, 'Cool', { pressed: true });
      const cool = await shownCount(page);
      assert.equal(warm + cool, 348, 'warm and cool split the plates with nothing missing or doubled');
      const pressedTones = await page.$$eval('button[aria-pressed="true"]', (b) => b.map((x) => x.textContent.trim()).filter((t) => ['Warm', 'Cool'].includes(t)));
      assert.deepEqual(pressedTones, ['Cool']);
      await pressButton(page, 'Light', { pressed: true });
      assert.ok((await shownCount(page)) < cool, 'cool and light is fewer than cool alone');
    }));

  it('keeps secondary filters behind More filters and shows them when needed', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const moreButton = 'aside[aria-label="Filters"] button[aria-controls="more-filters"]';
      assert.equal(await page.$eval(moreButton, (b) => b.getAttribute('aria-expanded')), 'false');
      assert.deepEqual(
        await page.$$eval('aside[aria-label="Filters"] button', (buttons) =>
          buttons.map((b) => b.textContent.trim()).filter((text) => text !== '?')),
        ['Clear all', '2 colours', '3 colours', '4 colours', 'Great for text', 'Good for text', 'Large text only', 'Not for text', 'More filters'],
        'only the primary filters show first',
      );
      assert.ok(await page.$('button[aria-label="About Best-pair contrast"]'), 'contrast thresholds live in the hint');
      await openMoreFilters(page);
      assert.equal(await page.$eval(moreButton, (b) => b.getAttribute('aria-expanded')), 'true');
      await pressButton(page, 'Warm', { pressed: true });
      assert.equal(await page.$eval(moreButton, (b) => b.getAttribute('aria-expanded')), 'true', 'an active secondary filter keeps the section open');
      const warm = await shownCount(page);
      assert.ok(warm > 0 && warm < 348, 'the secondary filter still filters the grid');
      await pressButton(page, 'Clear all');
      assert.equal(await page.$eval(moreButton, (b) => b.getAttribute('aria-expanded')), 'false', 'Clear all closes More filters again');
      assert.equal(await shownCount(page), 348);
      await openMoreFilters(page);
      await pressButton(page, 'More filters');
      assert.equal(await page.$eval(moreButton, (b) => b.getAttribute('aria-expanded')), 'false', 'More filters toggles closed');
    }));

  it('reads a search as a plate number, a hex part or a colour name', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const search = 'input[type="search"]';
      for (const query of ['14', '014', '#014']) {
        await typeInto(page, search, query);
        await settle(200);
        assert.equal(await cardCount(page), 1, `"${query}" is plate 14 only`);
        assert.match(await page.$eval('article', (a) => a.textContent), /#014/);
      }
      await typeInto(page, search, 'benzol');
      await settle(200);
      const byName = await cardCount(page);
      assert.ok(byName > 0 && byName < 348, `name search found ${byName}`);
      await typeInto(page, search, '#00978d');
      await settle(200);
      assert.equal(await cardCount(page), byName, 'Benzol Green found by name and by hex give the same plates');
      await typeInto(page, search, '978d');
      await settle(200);
      assert.equal(await cardCount(page), byName, 'part of a hex works too');
      await typeInto(page, search, 'a');
      await settle(200);
      assert.equal(await cardCount(page), 348, 'one letter is ignored');
    }));
});

describe('the plate dialog', () => {
  it('opens centred, moves, resizes, and closes the right ways', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await openFirstPlate(page);
      let rect = await dialogRect(page);
      assert.ok(Math.abs(rect.x + rect.w / 2 - 720) <= 3 && Math.abs(rect.y + rect.h / 2 - 450) <= 3, `centred, got ${JSON.stringify(rect)}`);
      // drag by the header
      await page.mouse.move(rect.x + 400, rect.y + 24);
      await page.mouse.down();
      await page.mouse.move(rect.x + 520, rect.y + 70, { steps: 6 });
      await page.mouse.up();
      const moved = await dialogRect(page);
      assert.equal(moved.x - rect.x, 120);
      assert.ok(moved.y - rect.y >= 40, 'moves down as well');
      // it cannot be dragged off screen
      await page.mouse.move(moved.x + 400, moved.y + 24);
      await page.mouse.down();
      await page.mouse.move(-500, -500, { steps: 6 });
      await page.mouse.up();
      const clamped = await dialogRect(page);
      assert.ok(clamped.x >= 0 && clamped.y >= 0);
      // resize from the corner
      await page.mouse.move(clamped.x + clamped.w - 4, clamped.y + clamped.h - 4);
      await page.mouse.down();
      await page.mouse.move(clamped.x + clamped.w - 304, clamped.y + clamped.h - 154, { steps: 8 });
      await page.mouse.up();
      await settle(150);
      const small = await dialogRect(page);
      assert.ok(small.w < clamped.w - 200 && small.h < clamped.h - 100, 'the corner resizes it');
      assert.ok(await page.$('dialog[open]'), 'still open after resizing');
      // a click on the dimmed backdrop closes it (the dialog was moved to the top-left corner)
      await page.mouse.click(1400, 860);
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 2000 });
      assert.equal(await page.$('dialog'), null, 'backdrop click closes');
      // Escape closes and focus goes back to the plate that was opened
      await openFirstPlate(page);
      await page.keyboard.press('Escape');
      await settle(360);
      assert.equal(await page.$('dialog'), null);
      assert.ok(await page.evaluate(() => document.activeElement?.closest('article') !== null), 'focus returns to the card');
    }));

  it('fits a phone screen', () =>
    withPage({ width: 390, height: 844, path: '#tab=combinations' }, async (page) => {
      await openFirstPlate(page);
      const rect = await dialogRect(page);
      assert.ok(rect.x >= 0 && rect.x + rect.w <= 390 && rect.y >= 0 && rect.y + rect.h <= 844, JSON.stringify(rect));
    }));

  it('keeps a plate opened from a lower card centred, without a mid-animation jump, and still drags and resizes', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await page.evaluate(() => document.querySelector('article[data-combo-id="39"]').scrollIntoView({ block: 'end' }));
      await settle(80);
      const lower = await page.$eval('article[data-combo-id="39"]', (card) => {
        const r = card.getBoundingClientRect();
        const button = [...card.querySelectorAll('button')].find((item) => /Open palette/.test(item.textContent));
        const b = button.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, x: b.left + b.width / 2, y: b.top + b.height / 2 };
      });
      assert.ok(lower.top > 400 && lower.bottom <= 901, `a lower card is visible near the bottom (${JSON.stringify(lower)})`);
      await page.mouse.click(lower.x, lower.y);
      await page.waitForSelector('dialog[open]');
      await settle(60);
      const mid = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        return {
          left: Number.parseFloat(dialog.style.left),
          top: Number.parseFloat(dialog.style.top),
          width: dialog.offsetWidth,
          height: dialog.offsetHeight,
          transform: getComputedStyle(dialog).transform,
          vw: window.innerWidth,
          vh: window.innerHeight,
        };
      });
      assert.ok(mid.transform !== 'none', 'the open animation is still running mid-sample');
      assert.ok(Math.abs(mid.left - (mid.vw - mid.width) / 2) <= 4, `layout left stays centred (${mid.left})`);
      assert.ok(Math.abs(mid.top - (mid.vh - mid.height) / 2) <= 4, `layout top stays centred (${mid.top})`);
      await settle(400);
      const settled = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        return {
          left: Number.parseFloat(dialog.style.left),
          top: Number.parseFloat(dialog.style.top),
          animations: dialog.getAnimations().length,
        };
      });
      assert.equal(settled.left, mid.left, 'no second positional jump after the animation');
      assert.equal(settled.top, mid.top, 'no second positional jump after the animation');
      assert.equal(settled.animations, 0);
      const rect = await dialogRect(page);
      assert.ok(Math.abs(rect.x + rect.w / 2 - 720) <= 3 && Math.abs(rect.y + rect.h / 2 - 450) <= 3, `plate ends centred (${JSON.stringify(rect)})`);
      assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= 1440 && rect.y + rect.h <= 900, 'plate stays on screen');

      // Dragging and resizing still work after opening from a lower card.
      const before = await dialogRect(page);
      await page.mouse.move(before.x + 400, before.y + 24);
      await page.mouse.down();
      await page.mouse.move(before.x + 490, before.y + 54, { steps: 5 });
      await page.mouse.up();
      const moved = await dialogRect(page);
      assert.equal(moved.x - before.x, 90, 'dragging moves the plate');
      assert.ok(moved.y - before.y >= 25, 'dragging works vertically');
      await page.mouse.move(moved.x + moved.w - 4, moved.y + moved.h - 4);
      await page.mouse.down();
      await page.mouse.move(moved.x + moved.w - 204, moved.y + moved.h - 104, { steps: 8 });
      await page.mouse.up();
      await settle(150);
      const small = await dialogRect(page);
      assert.ok(small.w < moved.w - 100 && small.h < moved.h - 50, 'resizing still works');
      await page.mouse.click(3, 3);
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });
    }));

  it('reserves the scrollbar gutter so the page does not shift when a plate opens', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const readLayout = () => page.evaluate(() => {
        const main = document.querySelector('main').getBoundingClientRect();
        return {
          gutter: getComputedStyle(document.documentElement).scrollbarGutter,
          left: main.left,
          width: main.width,
          clientWidth: document.documentElement.clientWidth,
          bodyOverflow: getComputedStyle(document.body).overflow,
        };
      });
      const before = await readLayout();
      assert.equal(before.gutter, 'stable', 'the root reserves the scrollbar gutter');
      assert.equal(before.bodyOverflow, 'visible');
      await openFirstPlate(page);
      const during = await readLayout();
      assert.equal(during.left, before.left, 'content does not move sideways when the plate opens');
      assert.equal(during.width, before.width, 'content keeps its width when the plate opens');
      assert.equal(during.clientWidth, before.clientWidth, 'the layout viewport keeps its width');
      assert.equal(during.bodyOverflow, 'hidden');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });
      const after = await readLayout();
      assert.equal(after.left, before.left);
      assert.equal(after.width, before.width);
      assert.equal(after.clientWidth, before.clientWidth);
    }));

  it('has one title, labelled properly, and no duplicate ids on the page', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await openFirstPlate(page);
      const result = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        const labelled = document.getElementById(dialog.getAttribute('aria-labelledby'));
        const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
        return { title: labelled?.textContent, duplicates: ids.filter((id, i) => ids.indexOf(id) !== i) };
      });
      assert.match(result.title, /Palette #\d{3}/);
      assert.deepEqual(result.duplicates, []);
    }));
});

describe('palette sections', () => {
  it('groups the palette window into Colours, Preview, Readability and Export', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await openFirstPlate(page);
      const group = 'dialog [role="group"][aria-label="Palette sections"]';
      assert.deepEqual(
        await page.$$eval(`${group} button`, (buttons) => buttons.map((b) => [b.textContent.trim(), b.getAttribute('aria-pressed')])),
        [['Colours', 'true'], ['Preview', 'false'], ['Readability', 'false'], ['Export', 'false']],
      );
      const shownSections = () => page.$$eval('dialog section', (sections) =>
        sections.filter((s) => !s.hidden && !s.closest('[hidden]')).map((s) => s.getAttribute('aria-label')));
      assert.deepEqual(await shownSections(), ['Swatches'], 'only Colours shows first');
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      assert.deepEqual(await shownSections(), ['Proof Room'], 'Preview holds the proof');
      await selectPaletteSection(page, 'Readability');
      assert.deepEqual(
        await shownSections(),
        ['Colour vision simulation', 'Reading test', 'Contrast matrix'],
        'Readability holds the reading test and contrast',
      );
      await selectPaletteSection(page, 'Export');
      assert.deepEqual(await shownSections(), ['Export tokens']);
      assert.ok(await page.$('dialog pre code'), 'the export code is visible');
      assert.deepEqual(
        await page.$$eval('dialog button', (buttons) =>
          buttons.filter((b) => ['Save', 'Copy share link', 'Export tokens'].includes(b.textContent.trim()) && b.getBoundingClientRect().width > 0).map((b) => b.textContent.trim())),
        ['Save', 'Copy share link', 'Export tokens'],
        'actions stay visible across sections',
      );
    }));
});

describe('exports', () => {
  it('gives light and dark different tokens in CSS, Tailwind and JSON', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await openFirstPlate(page);
      await pressButton(page, 'Export tokens', { within: 'dialog' });
      assert.equal(
        await page.$eval('dialog [role="group"][aria-label="Palette sections"] button[aria-pressed="true"]', (b) => b.textContent.trim()),
        'Export',
        'Export tokens opens the Export section',
      );
      assert.deepEqual(
        await page.$$eval('dialog button', (buttons) =>
          buttons.filter((b) => ['Save', 'Copy share link'].includes(b.textContent.trim()) && b.getBoundingClientRect().width > 0).map((b) => b.textContent.trim())),
        ['Save', 'Copy share link'],
        'Save and Share stay visible while exporting',
      );
      const read = () => page.$eval('dialog pre code', (code) => code.textContent);
      const css = cssTokens(await read());
      assert.ok(css.length >= 2, 'a light block and a dark block');
      assert.notDeepEqual(css[0], css[1], 'the dark block is not a copy of the light block');
      // the same must hold after switching the preview to Dark and back
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog details summary', { timeout: 5000 });
      await page.$eval('dialog details summary', (summary) => summary.click());
      await settle(100);
      await pressButton(page, 'Dark', { within: 'dialog' });
      await selectPaletteSection(page, 'Export');
      const afterDark = cssTokens(await read());
      assert.deepEqual(afterDark, css, 'toggling the preview must not change the exported light and dark blocks');
      for (const format of ['Tailwind v3', 'Tailwind v4', 'JSON']) {
        await pressButton(page, format, { within: 'dialog' });
        const text = await read();
        assert.ok(text.length > 80, `${format} export has content`);
        if (format === 'JSON') {
          const data = JSON.parse(text);
          assert.notDeepEqual(data.light, data.dark, 'JSON light and dark differ');
        }
      }
    }));

  it('cannot be broken out of by a hostile colour name', () =>
    withPage({ path: '#tab=custom' }, async (page) => {
      await typeInto(page, 'input[aria-label="Slot 1 name"]', '*/ body{display:none} /*');
      await pressButton(page, 'Save custom palette');
      await settle(400);
      assert.equal(await page.$eval('[role="tab"][aria-selected="true"]', (t) => t.textContent.trim()), 'Saved & Export', 'saving opens the Saved & Export desk');
      const code = await page.$eval('pre code', (c) => c.textContent);
      const comments = [...code.matchAll(/\/\*[\s\S]*?\*\//g)].map((m) => m[0]);
      const stripped = code.replace(/\/\*[\s\S]*?\*\//g, '');
      assert.ok(!stripped.includes('display:none'), 'name text stays inside the comment');
      assert.ok(comments.length >= 1);
    }));
});

describe('share links and themes', () => {
  it('opens a link that says mode=dark with the whole app dark', () =>
    withPage({ path: '#plate=14&mode=dark' }, async (page) => {
      await page.reload({ waitUntil: 'networkidle0' });
      await page.waitForSelector('dialog[open]');
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), true);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      const pressed = await page.$$eval('dialog [aria-pressed="true"]', (b) => b.map((x) => x.textContent.trim()));
      assert.ok(pressed.includes('Dark'));
      assert.match(await page.$eval('#plate-dialog-title', (h) => h.textContent), /014/);
    }));

  it('ignores a malformed or hostile link', () =>
    withPage({ path: '#plate=999&tab=zzz&theme=neon&title=<script>alert(1)</script>' }, async (page) => {
      await page.reload({ waitUntil: 'networkidle0' });
      assert.equal(await page.$('dialog[open]'), null);
      assert.equal(await cardCount(page), 348);
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), false);
    }));

  it('puts the theme in the link it shares', () =>
    withPage({ path: '#plate=14&theme=ink' }, async (page) => {
      await page.reload({ waitUntil: 'networkidle0' });
      await page.waitForSelector('dialog[open]');
      assert.match(await page.evaluate(() => window.location.hash), /theme=ink/);
    }));

  it('switches theme from the button, remembers it, and the current theme is on the button', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const label = () => page.$eval('button[aria-label*="Paper and Ink"]', (b) => b.textContent.trim());
      assert.equal(await label(), 'Paper');
      await page.click('button[aria-label*="Paper and Ink"]');
      await settle(600);
      assert.equal(await label(), 'Ink');
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), true);
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('theme-switching')), false, 'the muting class is removed afterwards');
      await page.reload({ waitUntil: 'networkidle0' });
      assert.equal(await label(), 'Ink', 'remembered after a reload');
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'ink');
    }));
});

describe('saved plates', () => {
  it('saves a plate, keeps it after a reload, and survives corrupted storage', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await openFirstPlate(page);
      await pressButton(page, 'Save', { within: 'dialog' });
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1500 });
      const stored = await page.evaluate(() => localStorage.getItem('wada-lab:v1:saved'));
      assert.match(stored, /"id":1/);
      await page.reload({ waitUntil: 'networkidle0' });
      await pressButton(page, 'Saved & Export');
      await settle(250);
      assert.match(await page.evaluate(() => document.body.innerText), /Palette #001/);
      await page.evaluate(() => localStorage.setItem('wada-lab:v1:saved', '{bad json'));
      await page.reload({ waitUntil: 'networkidle0' });
      assert.equal(await cardCount(page), 348, 'the app still loads');
    }));
});

describe('colour wheel', () => {
  it('starts collapsed with a clear way to open the finder', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const section = 'section[aria-label="Colour wheel studio"]';
      const expand = '[data-wheel-expand]';
      assert.equal(await page.$(`${section} canvas`), null, 'the wheel stays out of the way at first');
      assert.equal(await page.$eval(expand, (b) => b.getAttribute('aria-expanded')), 'false');
      assert.match(await page.$eval(section, (s) => s.textContent), /Wheel pick:/);
      await page.focus(expand);
      await page.keyboard.press('Enter');
      assert.equal(await page.$eval('[data-wheel-collapse]', (b) => b.getAttribute('aria-expanded')), 'true');
      assert.ok(await page.$(`${section} canvas`), 'opening draws the wheel');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Collapse colour wheel');
      await page.keyboard.press('Enter');
      assert.equal(await page.$eval(expand, (b) => b.getAttribute('aria-expanded')), 'false');
      assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Expand wheel');
    }));

  it('finds the closest ink, filters the grid and can be reset', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await expandWheel(page);
      const box = await page.$eval('section[aria-label="Colour wheel studio"] canvas', (c) => {
        const r = c.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      });
      const hex = () => page.$eval('input[aria-label="Enter a hex colour"]', (i) => i.value);
      const first = await hex();
      await page.mouse.click(box.x + box.w * 0.78, box.y + box.h * 0.5);
      await settle(200);
      assert.notEqual(await hex(), first, 'clicking the wheel changes the pick');
      assert.match(await page.$eval('section[aria-label="Colour wheel studio"]', (s) => s.textContent), /Nearest ink|Very close|Close match|Nothing close/);
      await pressButton(page, 'Filter palettes');
      const filtered = await shownCount(page);
      assert.ok(filtered > 0 && filtered < 348, `filters the grid (${filtered})`);
      assert.equal((await page.$$('button[aria-label^="Remove Search"]')).length, 1, 'exactly one removable pill appears');
      await pressButton(page, 'Filter palettes');
      assert.equal(await shownCount(page), 348, 'pressing the button again clears the filter');
      await pressButton(page, 'Filter palettes');
      await page.click('button[aria-label^="Remove Search"]');
      assert.equal(await shownCount(page), 348, 'removing the pill clears it too');
      const pressed = await page.$eval('section[aria-label="Colour wheel studio"]', (section) => [...section.querySelectorAll('button[aria-pressed="true"]')].map((b) => b.textContent.trim()));
      assert.ok(!pressed.includes('Filter palettes'), 'the button no longer looks pressed once the filter is gone');
    }));

  it('says nothing is close for a vivid blue or violet', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await expandWheel(page);
      await typeInto(page, 'input[aria-label="Enter a hex colour"]', '#6f42c1');
      await page.keyboard.press('Enter');
      await settle(250);
      const text = await page.$eval('section[aria-label="Colour wheel studio"]', (s) => s.textContent);
      assert.match(text, /Nearest ink|Nothing close/);
    }));

  it('keeps the wheel drawn after collapsing and expanding', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await expandWheel(page);
      const canvasSelector = 'section[aria-label="Colour wheel studio"] canvas';
      const centreAlpha = () => page.$eval(canvasSelector, (c) => c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3]);
      assert.equal(await centreAlpha(), 255, 'the wheel is painted on first render');
      await pressButton(page, 'Collapse');
      await settle(150);
      assert.equal(await page.$(canvasSelector), null, 'collapsing removes the canvas');
      await pressButton(page, 'Expand wheel');
      await settle(150);
      assert.equal(await centreAlpha(), 255, 'the remounted canvas is painted again');
    }));

  it('shows and uses a typed hex exactly, and the wheel or Tone changes it again', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await expandWheel(page);
      const hexField = 'input[aria-label="Enter a hex colour"]';
      const hexValue = () => page.$eval(hexField, (i) => i.value);
      const box = await page.$eval('section[aria-label="Colour wheel studio"] canvas', (c) => {
        const r = c.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      });
      await typeInto(page, hexField, '#123456');
      await settle(150);
      assert.equal(await hexValue(), '#123456', 'a valid typed hex is shown as typed');
      const painted = await page.evaluate(() => [...document.querySelectorAll('section[aria-label="Colour wheel studio"] [style*="background-color"]')].map((el) => getComputedStyle(el).backgroundColor));
      assert.ok(painted.includes('rgb(18, 52, 86)'), `a swatch paints #123456 exactly, got ${painted.join(', ')}`);
      await page.mouse.click(box.x + box.w * 0.75, box.y + box.h * 0.4);
      await settle(200);
      assert.notEqual(await hexValue(), '#123456', 'moving the wheel updates the hex');
      await typeInto(page, hexField, '#123456');
      await settle(150);
      assert.equal(await hexValue(), '#123456');
      await page.focus('input[aria-label="Adjust colour lightness"]');
      await page.keyboard.press('ArrowRight');
      await settle(150);
      assert.notEqual(await hexValue(), '#123456', 'moving Tone updates the hex');
      await typeInto(page, hexField, '#123456');
      await settle(150);
      await pressButton(page, 'Make custom from pick');
      await settle(250);
      assert.equal(await page.$eval('input[aria-label="Slot 1 hex"]', (i) => i.value), '#123456', 'the custom builder gets the typed hex, not an HSL rounding of it');
    }));

  it('makes both Filter palettes buttons look different on and off with aria-pressed', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await expandWheel(page);
      const look = () => page.evaluate(() => {
        const button = [...document.querySelectorAll('section[aria-label="Colour wheel studio"] button')].find((b) => b.textContent.trim() === 'Filter palettes');
        const cs = getComputedStyle(button);
        return { pressed: button.getAttribute('aria-pressed'), bg: cs.backgroundColor, border: cs.borderColor, shadow: cs.boxShadow };
      });
      const away = async () => { await page.mouse.move(2, 2); await settle(300); };
      const off = await look();
      assert.equal(off.pressed, 'false');
      await pressButton(page, 'Filter palettes');
      await away();
      const on = await look();
      assert.equal(on.pressed, 'true');
      assert.notDeepEqual(on, off, 'the expanded button looks different when the filter is on');
      await pressButton(page, 'Collapse');
      await away();
      const compactOn = await look();
      assert.equal(compactOn.pressed, 'true', 'the collapsed button reports the active filter');
      await pressButton(page, 'Filter palettes');
      await away();
      const compactOff = await look();
      assert.equal(compactOff.pressed, 'false');
      assert.notDeepEqual(compactOn, compactOff, 'the collapsed button looks different when the filter is off');
      assert.equal(await shownCount(page), 348, 'pressing the collapsed button clears the filter');
    }));
});

describe('custom builder', () => {
  it('uses no native colour pickers, edits the right slot, and picks what the wheel shows', () =>
    withPage({ path: '#tab=custom' }, async (page) => {
      assert.equal((await page.$$('input[type="color"]')).length, 0);
      const hexOf = (n) => page.$eval(`input[aria-label="Slot ${n} hex"]`, (e) => e.value);
      const slot1 = await hexOf(1);
      await typeInto(page, 'input[aria-label="Slot 2 hex"]', '#123456');
      await settle(150);
      assert.equal(await hexOf(2), '#123456');
      assert.equal(await hexOf(1), slot1, 'slot 1 is untouched');
      await page.click('input[aria-label="Slot 2 hex"]');
      await page.keyboard.type('#123');
      await page.keyboard.press('Tab');
      assert.equal(await hexOf(2), '#112233', 'three-digit shorthand expands');
      await page.click('input[aria-label="Slot 2 hex"]');
      await page.keyboard.type('#12x');
      await page.keyboard.press('Tab');
      assert.equal(await hexOf(2), '#112233', 'an invalid value is put back');
      // wheel accuracy: the colour picked equals the colour painted at that point
      const box = await page.$eval('section[aria-label="Wheel picker"] canvas', (c) => {
        const r = c.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      });
      for (const [fx, fy] of [[0.78, 0.5], [0.3, 0.3], [0.5, 0.8]]) {
        await page.mouse.click(box.x + box.w * fx, box.y + box.h * fy);
        await settle(120);
        const { painted, picked } = await page.evaluate(([fx, fy]) => {
          const canvas = document.querySelector('section[aria-label="Wheel picker"] canvas');
          const data = canvas.getContext('2d').getImageData(Math.round(canvas.width * fx), Math.round(canvas.height * fy), 1, 1).data;
          const hex = document.querySelector('input[aria-label="Slot 1 hex"]').value;
          return { painted: [data[0], data[1], data[2]], picked: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) };
        }, [fx, fy]);
        assert.ok(Math.max(...picked.map((v, i) => Math.abs(v - painted[i]))) <= 12, `wheel at (${fx}, ${fy}) picked ${picked} but painted ${painted}`);
      }
    }));

  it('locks a slot, harmonises only unlocked slots, and saves a plate that stays out of the 348 grid', () =>
    withPage({ path: '#tab=custom' }, async (page) => {
      const hexOf = (n) => page.$eval(`input[aria-label="Slot ${n} hex"]`, (e) => e.value);
      await page.click('button[aria-label="Lock slot 1"]');
      const locked = await hexOf(1);
      await pressButton(page, 'Triadic', { pressed: true });
      assert.equal(await hexOf(1), locked, 'the locked slot is untouched');
      await pressButton(page, 'Save custom palette');
      await settle(400);
      assert.equal(await page.$eval('[role="tab"][aria-selected="true"]', (t) => t.textContent.trim()), 'Saved & Export', 'saving opens the Saved & Export desk');
      assert.match(await page.evaluate(() => document.body.innerText), /My mix/);
      await pressButton(page, 'Combinations');
      await settle(200);
      assert.equal(await cardCount(page), 348, 'custom plates never join the 348 grid');
    }));

  it('shows the visible tone gradient on the builder slider in both themes', () =>
    withPage({ path: '#tab=custom' }, async (page) => {
      const trackImage = () => page.$eval('#builder-tone', (input) => getComputedStyle(input).backgroundImage);
      assert.match(await trackImage(), /linear-gradient/, 'the tone track paints a gradient in the Paper theme');
      await page.click('button[aria-label*="Paper and Ink"]');
      await page.waitForFunction(() => document.querySelector('button[aria-label*="Paper and Ink"]').textContent.trim() === 'Ink');
      await settle(200);
      assert.match(await trackImage(), /linear-gradient/, 'the tone track paints a gradient in the Ink theme');
    }));

  it('names slots automatically from the current colour and never overwrites a typed name', () =>
    withPage({ path: '#tab=custom' }, async (page) => {
      const nameOf = (n) => page.$eval(`input[aria-label="Slot ${n} name"]`, (e) => e.value);
      await pressButton(page, 'Add ink');
      assert.equal(await nameOf(3), 'Custom');
      await typeInto(page, 'input[aria-label="Slot 3 hex"]', '#0093a5');
      await settle(150);
      assert.equal(await nameOf(3), 'Cerulian Blue', 'an exact Wada ink uses its exact name');
      await typeInto(page, 'input[aria-label="Slot 3 hex"]', '#0093a6');
      await settle(150);
      assert.equal(await nameOf(3), 'Near Cerulian Blue', 'a near colour is named after the closest ink');
      await typeInto(page, 'input[aria-label="Slot 3 name"]', 'My red');
      await page.keyboard.press('Tab');
      await typeInto(page, 'input[aria-label="Slot 3 hex"]', '#d96629');
      await settle(150);
      assert.equal(await nameOf(3), 'My red', 'a typed name is never overwritten');
    }));
});

describe('keyboard and accessibility', () => {
  it('moves between tabs with the arrow keys', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await page.focus('[role="tab"][aria-selected="true"]');
      await page.keyboard.press('ArrowRight');
      await settle(200);
      assert.equal(await page.$eval('[role="tab"][aria-selected="true"]', (t) => t.textContent.trim()), 'Colours');
      await page.keyboard.press('End');
      await settle(200);
      assert.equal(await page.$eval('[role="tab"][aria-selected="true"]', (t) => t.textContent.trim()), 'Custom Builder');
    }));

  it('gives a card one "Open palette" stop and never nests a button in a button', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const nested = await page.$$eval('button button, [role="button"] button, article[role="button"]', (n) => n.length);
      assert.equal(nested, 0);
      const stops = await page.$eval('article', (a) => [...a.querySelectorAll('button')].map((b) => b.textContent.trim() || b.getAttribute('aria-label')));
      assert.equal(stops.filter((s) => /Open palette/.test(s)).length, 1);
    }));

  it('gives every button and field a name, on every tab', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      for (const tab of ['Combinations', 'Colours', 'Saved & Export', 'Custom Builder']) {
        await pressButton(page, tab);
        await settle(300);
        const unnamed = await page.evaluate(() =>
          [...document.querySelectorAll('button, input, select, textarea')]
            .filter((el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed')
            .filter((el) => {
              const label = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || el.closest('label')?.textContent || el.textContent || el.getAttribute('title');
              return !label || !label.trim();
            })
            .map((el) => el.outerHTML.slice(0, 90)),
        );
        assert.deepEqual(unnamed, [], `unnamed controls on ${tab}`);
      }
    }));
});

describe('motion', () => {
  it('handles rapid tab switching without stacking panels or stranding the tab indicator', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const readTabs = () =>
        page.evaluate(() => {
          const active = document.querySelector('[role="tab"][aria-selected="true"]');
          const panels = [...document.querySelectorAll('[role="tabpanel"]')];
          return {
            active: active.textContent.trim(),
            controls: active.getAttribute('aria-controls'),
            visible: panels.filter((panel) => !panel.hidden).map((panel) => panel.id),
            hidden: panels.filter((panel) => panel.hidden).map((panel) => panel.id),
          };
        });

      for (const label of ['Colours', 'Custom Builder', 'Saved & Export', 'Combinations', 'Colours']) {
        await page.evaluate((text) => {
          [...document.querySelectorAll('[role="tab"]')].find((tab) => tab.textContent.trim() === text).click();
        }, label);
        await settle(15);
        const state = await readTabs();
        assert.equal(state.active, label);
        assert.deepEqual(state.visible, [state.controls], `${label} is the only visible panel`);
        assert.equal(state.hidden.length, 3, 'the other panels are hidden, not stacked');
      }

      await settle(350);
      const settled = await page.evaluate(() => {
        const pill = document.querySelector('.wada-tab-pill');
        const active = document.querySelector('[role="tab"][aria-selected="true"]');
        const panel = document.getElementById(active.getAttribute('aria-controls'));
        const p = pill.getBoundingClientRect();
        const b = active.getBoundingClientRect();
        const cs = getComputedStyle(panel);
        return {
          ready: pill.dataset.ready,
          pillGap: Math.max(Math.abs(p.left - b.left), Math.abs(p.top - b.top), Math.abs(p.width - b.width), Math.abs(p.height - b.height)),
          pillAnimations: pill.getAnimations().length,
          panelOpacity: cs.opacity,
          panelTransform: cs.transform,
          panelAnimations: panel.getAnimations().length,
        };
      });
      assert.equal(settled.ready, 'true');
      assert.ok(settled.pillGap <= 1.5, `the pill rests on the active tab (gap ${settled.pillGap}px)`);
      assert.equal(settled.pillAnimations, 0);
      assert.equal(settled.panelOpacity, '1');
      assert.ok(
        settled.panelTransform === 'none' || settled.panelTransform === 'matrix(1, 0, 0, 1, 0, 0)',
        `no leftover panel transform (${settled.panelTransform})`,
      );
      assert.equal(settled.panelAnimations, 0);
    }));

  it('handles rapid plate opens and closes, including all three close paths and opening another plate mid-close', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await page.evaluate(() => document.querySelector('article[data-combo-id="2"]').scrollIntoView({ block: 'center' }));
      await settle(50);
      const card2 = await page.$eval('article[data-combo-id="2"]', (card) => {
        const r = card.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      assert.ok(card2.x > 0 && card2.x < 1440 && card2.y > 0 && card2.y < 900, 'the second plate is visible');

      await page.click('article[data-combo-id="1"] ::-p-text(Open palette)');
      await page.waitForSelector('dialog[open]');
      await settle(20);
      await page.keyboard.press('Escape');
      const escaping = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        return {
          closing: dialog?.classList.contains('wada-dialog-closing') ?? false,
          open: dialog?.open ?? false,
          animations: dialog?.getAnimations().length ?? 0,
        };
      });
      assert.equal(escaping.closing, true, 'Escape runs the closing animation');
      assert.equal(escaping.open, true, 'the dialog stays mounted while closing');
      assert.ok(escaping.animations > 0, 'closing is animated');

      await page.mouse.click(card2.x, card2.y);
      await page.waitForFunction(() => document.getElementById('plate-dialog-title')?.textContent?.includes('002'), { timeout: 1000 });
      const reopened = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        return {
          open: dialog.open,
          closing: dialog.classList.contains('wada-dialog-closing'),
          title: document.getElementById('plate-dialog-title').textContent,
        };
      });
      assert.equal(reopened.open, true, 'opening another plate mid-close keeps one dialog open');
      assert.equal(reopened.closing, false, 'the close is cancelled when the other plate opens');
      assert.match(reopened.title, /Palette #002/);

      await settle(460);
      const settled = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        const cs = getComputedStyle(dialog);
        return {
          transform: cs.transform,
          clipPath: cs.clipPath,
          styleTransform: dialog.style.transform,
          styleClipPath: dialog.style.clipPath,
          animations: dialog.getAnimations().length,
        };
      });
      assert.ok(settled.transform === 'none' || settled.transform === 'matrix(1, 0, 0, 1, 0, 0)', `no leftover transform (${settled.transform})`);
      assert.equal(settled.clipPath, 'none');
      assert.equal(settled.styleTransform, '');
      assert.equal(settled.styleClipPath, '');
      assert.equal(settled.animations, 0);

      const before = await dialogRect(page);
      await page.mouse.move(before.x + 400, before.y + 24);
      await page.mouse.down();
      await page.mouse.move(before.x + 500, before.y + 24, { steps: 5 });
      await page.mouse.up();
      const after = await dialogRect(page);
      assert.equal(after.x - before.x, 100, 'dragging still moves the plate exactly after the motion settles');

      await page.evaluate(() => document.querySelector('button[aria-label="Close palette"]').click());
      const buttonClosing = await page.evaluate(() => document.querySelector('dialog')?.classList.contains('wada-dialog-closing') ?? false);
      assert.equal(buttonClosing, true, 'the close button uses the same closing animation');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });

      await openFirstPlate(page);
      await page.mouse.click(3, 3);
      await page.waitForFunction(() => document.querySelector('dialog')?.classList.contains('wada-dialog-closing') === true, { timeout: 500 });
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });
    }));

  it('settles only cards near the viewport after a filter change, and never while typing a search', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await installAnimationLog(page);
      const articleAnimations = async () => (await motionLog(page)).filter((entry) => entry.tag === 'ARTICLE');

      await typeInto(page, 'input[type="search"]', 'a');
      await settle(220);
      assert.equal((await articleAnimations()).length, 0, 'typing a search does not animate the cards');

      await pressButton(page, 'Great for text', { pressed: true });
      const entries = await articleAnimations();
      assert.ok(entries.length > 0, 'filtering settles the cards');
      assert.ok(entries.length < 348, `only cards near the viewport settle (${entries.length} of 348)`);
      for (const entry of entries) {
        assert.ok(entry.near, `card ${entry.comboId} was near the viewport`);
        assert.equal(entry.timing.duration, 220);
        assert.ok(entry.timing.delay >= 0 && entry.timing.delay <= 125, `stagger capped at 125ms (got ${entry.timing.delay})`);
        assert.match(String(entry.timing.easing), /\.23\b/);
        assert.ok(entry.keyframes.every((frame) => typeof frame.opacity === 'number'), 'each keyframe has opacity');
        assert.ok(entry.keyframes.some((frame) => typeof frame.transform === 'string' && frame.transform.includes('6px')), 'cards rise 6px');
      }
      assert.ok(entries.some((entry) => entry.timing.delay > 0), 'cards stagger rather than moving in lockstep');
    }));

  it('fades the plate and backdrop in step without colour bands', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await installAnimationLog(page);
      await page.click('article ::-p-text(Open palette)');
      await page.waitForSelector('dialog[open]');
      const running = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        return {
          backdropAnimations: document.getAnimations().filter((animation) => animation.effect?.pseudoElement === '::backdrop').length,
        };
      });
      assert.ok(running.backdropAnimations > 0, 'the backdrop is fading with the plate');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });

      const log = await motionLog(page);
      const dialogs = log.filter((entry) => entry.tag === 'DIALOG');
      const openPlate = dialogs.find((entry) => !entry.timing.pseudoElement);
      const openBackdrop = dialogs.find((entry) => entry.timing.pseudoElement === '::backdrop');
      assert.ok(openPlate && openBackdrop, 'the plate and backdrop both animate on open');
      assert.equal(openPlate.timing.duration, 420);
      assert.equal(openBackdrop.timing.duration, 420, 'the backdrop shares the plate open duration');
      assert.match(String(openPlate.timing.easing), /\.32\b.*\.72\b/, 'the open uses the gentle drawer curve');
      assert.equal(openBackdrop.timing.easing, openPlate.timing.easing, 'the backdrop shares the plate open curve');
      assert.deepEqual(openBackdrop.keyframes, [{ opacity: 0 }, { opacity: 1 }], 'the backdrop fades in from transparent');

      const closePlate = dialogs.find((entry) => !entry.timing.pseudoElement && entry !== openPlate);
      const closeBackdrop = dialogs.find((entry) => entry.timing.pseudoElement === '::backdrop' && entry !== openBackdrop);
      assert.ok(closePlate && closeBackdrop, 'the plate and backdrop both animate on close');
      assert.equal(closePlate.timing.duration, 300);
      assert.equal(closeBackdrop.timing.duration, 300, 'the backdrop shares the plate close duration');
      assert.match(String(closePlate.timing.easing), /\.32\b.*\.72\b/, 'the close uses the gentle drawer curve');
      assert.equal(closeBackdrop.timing.easing, closePlate.timing.easing, 'the backdrop shares the plate close curve');
      assert.equal(closeBackdrop.keyframes.length, 2);
      assert.equal(closeBackdrop.keyframes.at(-1).opacity, 0, 'the backdrop fades out');
      assert.ok(
        closeBackdrop.keyframes.every((frame) => !('transform' in frame) && !('clipPath' in frame)),
        'the backdrop only fades',
      );
    }));

  it('scales buttons to 0.98 on press and stamps the bookmark only when saving', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await installAnimationLog(page);
      const themeSelector = 'button[aria-label="Switch between Paper and Ink theme"]';
      const center = await page.$eval(themeSelector, (button) => {
        const r = button.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.mouse.move(center.x, center.y);
      await page.mouse.down();
      await settle(170);
      const pressedScale = await page.$eval(themeSelector, (button) => getComputedStyle(button).scale);
      assert.equal(pressedScale, '0.98', 'buttons scale to 0.98 while pressed');
      await page.mouse.move(5, 5);
      await page.mouse.up();
      await settle(250);
      const releasedScale = await page.$eval(themeSelector, (button) => getComputedStyle(button).scale);
      assert.ok(releasedScale === 'none' || releasedScale === '1', `the press scale releases (${releasedScale})`);
      assert.equal(
        await page.$eval(themeSelector, (button) => button.textContent.trim()),
        'Paper',
        'moving off before release does not click the button',
      );

      await openFirstPlate(page);
      await pressButton(page, 'Save', { within: 'dialog' });
      assert.equal(await page.$eval('dialog [data-bookmark-icon]', (icon) => icon.closest('button').textContent.trim()), 'Saved');
      const stampsAfterSave = (await motionLog(page)).filter((entry) => entry.tag === 'SPAN');
      assert.equal(stampsAfterSave.length, 1, 'saving plays one bookmark stamp');
      const stamp = stampsAfterSave[0];
      assert.equal(stamp.timing.duration, 240);
      assert.match(String(stamp.timing.easing), /\.23\b/);
      assert.ok(
        stamp.keyframes.some((frame) => typeof frame.transform === 'string' && frame.transform.includes('scale(')),
        'the icon scales like a stamp',
      );
      assert.ok(
        stamp.keyframes.some((frame) => typeof frame.transform === 'string' && frame.transform.includes('rotate(')),
        'the icon tilts slightly',
      );
      assert.ok(stamp.keyframes.some((frame) => typeof frame.opacity === 'number'), 'the stamp also settles opacity');

      await pressButton(page, 'Saved', { within: 'dialog' });
      assert.equal(await page.$eval('dialog [data-bookmark-icon]', (icon) => icon.closest('button').textContent.trim()), 'Save');
      assert.equal((await motionLog(page)).filter((entry) => entry.tag === 'SPAN').length, 1, 'unsaving does not stamp again');
    }));

  it('honours prefers-reduced-motion with opacity-only fades and no travel', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await page.reload({ waitUntil: 'networkidle0' });
      assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
      await installAnimationLog(page);

      await pressButton(page, 'Colours');
      assert.equal(await page.$eval('[role="tab"][aria-selected="true"]', (tab) => tab.textContent.trim()), 'Colours');
      assert.equal((await motionLog(page)).length, 0, 'tabs and panels switch without WAAPI movement');

      await pressButton(page, 'Combinations');
      const readWheel = () =>
        page.evaluate(() => {
          const section = document.querySelector('section[aria-label="Colour wheel studio"]');
          return {
            hasCanvas: Boolean(section.querySelector('canvas')),
            labels: [...section.querySelectorAll('button')].map((button) => button.textContent.trim()),
            animations: section.getAnimations().length,
            overflow: section.style.overflow,
            height: section.style.height,
          };
        });
      const collapsed = await readWheel();
      assert.equal(collapsed.hasCanvas, false, 'the wheel starts collapsed');
      assert.equal(collapsed.labels.filter((label) => label === 'Filter palettes').length, 1, 'one Filter palettes button');
      assert.equal(collapsed.labels.filter((label) => label === 'Expand wheel').length, 1, 'one Expand wheel button');
      assert.equal(collapsed.labels.includes('Collapse'), false, 'the hidden state leaves no duplicate controls');
      assert.equal(collapsed.animations, 0);
      assert.equal(collapsed.overflow, '');
      assert.equal(collapsed.height, '');
      await pressButton(page, 'Expand wheel');
      const expanded = await readWheel();
      assert.equal(expanded.hasCanvas, true, 'expanding repaints the canvas');
      assert.equal(expanded.labels.filter((label) => label === 'Filter palettes').length, 1);
      assert.equal(expanded.labels.filter((label) => label === 'Collapse').length, 1);
      assert.equal(expanded.labels.includes('Expand wheel'), false);
      assert.equal(expanded.animations, 0);
      assert.equal(expanded.overflow, '');
      assert.equal(expanded.height, '');
      assert.equal((await motionLog(page)).filter((entry) => entry.tag === 'SECTION').length, 0, 'the wheel accordion snaps instantly');
      await pressButton(page, 'Collapse');
      const recollapsed = await readWheel();
      assert.equal(recollapsed.hasCanvas, false, 'collapsing snaps shut without motion');
      assert.equal(recollapsed.animations, 0);
      assert.equal((await motionLog(page)).filter((entry) => entry.tag === 'SECTION').length, 0, 'both directions snap instantly');

      await page.click('button[aria-label*="Paper and Ink"]');
      await page.waitForFunction(() => document.querySelector('button[aria-label*="Paper and Ink"]').textContent.trim() === 'Ink');
      await settle(100);
      const theme = await page.evaluate(() => {
        const html = document.documentElement;
        return {
          dark: html.classList.contains('dark'),
          switching: html.classList.contains('theme-switching'),
          washX: html.style.getPropertyValue('--wada-wash-x'),
          washY: html.style.getPropertyValue('--wada-wash-y'),
          washRadius: html.style.getPropertyValue('--wada-wash-radius'),
        };
      });
      assert.equal(theme.dark, true);
      assert.equal(theme.switching, false, 'the muting class is cleaned up');
      assert.equal(theme.washX, '');
      assert.equal(theme.washY, '');
      assert.equal(theme.washRadius, '');
      assert.equal((await motionLog(page)).length, 0, 'the theme switches without the ink wash');

      await pressButton(page, 'Great for text', { pressed: true });
      const settledCards = (await motionLog(page)).filter((entry) => entry.tag === 'ARTICLE');
      assert.ok(settledCards.length > 0 && settledCards.length < 348, 'only cards near the viewport fade');
      for (const entry of settledCards) {
        assert.ok(entry.near);
        assert.equal(entry.timing.duration, 180);
        assert.equal(entry.timing.delay, 0);
        assert.ok(entry.keyframes.every((frame) => !('transform' in frame) && !('clipPath' in frame)), 'cards only fade');
        assert.ok(entry.keyframes.some((frame) => 'opacity' in frame));
      }

      await page.click('article ::-p-text(Open palette)');
      await page.waitForSelector('dialog[open]');
      await settle(230);
      const cleanOpen = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        const cs = getComputedStyle(dialog);
        return {
          transform: cs.transform,
          clipPath: cs.clipPath,
          styleTransform: dialog.style.transform,
          styleClipPath: dialog.style.clipPath,
          animations: dialog.getAnimations().length,
        };
      });
      assert.ok(cleanOpen.transform === 'none' || cleanOpen.transform === 'matrix(1, 0, 0, 1, 0, 0)', `the dialog does not travel (${cleanOpen.transform})`);
      assert.equal(cleanOpen.clipPath, 'none');
      assert.equal(cleanOpen.styleTransform, '');
      assert.equal(cleanOpen.styleClipPath, '');
      assert.equal(cleanOpen.animations, 0);

      const saveCenter = await page.evaluate(() => {
        const button = [...document.querySelectorAll('dialog button')].find((item) => item.textContent.trim() === 'Save');
        const r = button.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.mouse.move(saveCenter.x, saveCenter.y);
      await page.mouse.down();
      await settle(180);
      const pressedScale = await page.$eval('dialog [data-bookmark-icon]', (icon) => getComputedStyle(icon.closest('button')).scale);
      assert.ok(pressedScale === 'none' || pressedScale === '1', `reduced motion removes the press scale (${pressedScale})`);
      await page.mouse.up();
      await settle(120);
      assert.equal(await page.$eval('dialog [data-bookmark-icon]', (icon) => icon.closest('button').textContent.trim()), 'Saved');
      assert.equal(
        (await motionLog(page)).filter((entry) => entry.tag === 'SPAN').length,
        0,
        'reduced motion swaps the bookmark without a stamp',
      );

      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });

      const reducedLog = await motionLog(page);
      const dialogAnimations = reducedLog.filter((entry) => entry.tag === 'DIALOG');
      assert.equal(dialogAnimations.length, 4, 'the plate and backdrop each use a plain fade open and closed');
      assert.equal(
        dialogAnimations.filter((entry) => entry.timing.pseudoElement === '::backdrop').length,
        2,
        'the backdrop fades open and closed with the plate',
      );
      for (const entry of dialogAnimations) {
        assert.equal(entry.timing.duration, 180);
        assert.ok(entry.keyframes.every((frame) => !('transform' in frame) && !('clipPath' in frame)), 'dialog keyframes are opacity only');
        assert.ok(entry.keyframes.some((frame) => 'opacity' in frame));
      }
    }));

  it('uses only opacity and transform on touch and small screens, and skips the View Transition', () =>
    withPage({ width: 390, height: 844, path: '#tab=combinations' }, async (page) => {
      assert.equal(await page.evaluate(() => matchMedia('(max-width: 767px)').matches), true);
      await installAnimationLog(page);
      await page.evaluate(() => {
        window.__createImageDataCalls = 0;
        const original = CanvasRenderingContext2D.prototype.createImageData;
        CanvasRenderingContext2D.prototype.createImageData = function (...args) {
          window.__createImageDataCalls += 1;
          return original.apply(this, args);
        };
      });
      const sectionState = () =>
        page.$eval('section[aria-label="Colour wheel studio"]', (section) => ({
          height: section.style.height,
          overflow: section.style.overflow,
        }));

      await pressButton(page, 'Expand wheel');
      let log = await motionLog(page);
      assert.equal(log.filter((entry) => entry.tag === 'SECTION').length, 0, 'no height animation on the wheel section');
      let content = log.filter((entry) => entry.tag === 'DIV' && Array.isArray(entry.keyframes));
      assert.ok(content.length >= 1, 'the wheel content still animates');
      for (const entry of content) {
        assert.equal(entry.timing.duration, 200);
        assert.ok(entry.keyframes.every((frame) => !('height' in frame)), 'no height keyframes');
        assert.ok(entry.keyframes.every((frame) => Object.keys(frame).every((key) => key === 'opacity' || key === 'transform')));
        assert.ok(entry.keyframes.some((frame) => 'opacity' in frame));
        assert.ok(entry.keyframes.some((frame) => 'transform' in frame));
      }
      assert.deepEqual(await sectionState(), { height: '', overflow: '' });
      assert.equal(await page.evaluate(() => window.__createImageDataCalls), 1, 'the first expand paints the wheel once');
      await settle(220);
      assert.equal(
        await page.$eval('section[aria-label="Colour wheel studio"] canvas', (canvas) => canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3]),
        255,
      );

      await pressButton(page, 'Collapse');
      log = await motionLog(page);
      assert.equal(log.filter((entry) => entry.tag === 'SECTION').length, 0, 'no height animation on collapse');
      await settle(220);
      assert.deepEqual(await sectionState(), { height: '', overflow: '' });
      assert.equal(await page.$('section[aria-label="Colour wheel studio"] canvas'), null);
      await pressButton(page, 'Expand wheel');
      await settle(220);
      assert.equal(await page.evaluate(() => window.__createImageDataCalls), 1, 'reopening reuses the cached wheel pixels');
      assert.equal(
        await page.$eval('section[aria-label="Colour wheel studio"] canvas', (canvas) => canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3]),
        255,
        'the remounted canvas is painted from the cache',
      );

      await page.evaluate(() => { window.__motionLog = []; });
      await pressButton(page, 'More filters');
      log = await motionLog(page);
      assert.equal(log.filter((entry) => Array.isArray(entry.keyframes) && entry.keyframes.some((frame) => 'height' in frame)).length, 0, 'More filters never animates height');
      const moreExpand = log.find((entry) => entry.id === 'more-filters');
      assert.ok(moreExpand, 'More filters content fades and rises');
      assert.equal(moreExpand.timing.duration, 260);
      assert.ok(moreExpand.keyframes.every((frame) => !('height' in frame)));
      assert.ok(moreExpand.keyframes.every((frame) => Object.keys(frame).every((key) => key === 'opacity' || key === 'transform')));
      assert.deepEqual(
        await page.$eval('#more-filters', (node) => ({ height: node.style.height, overflow: node.style.overflow })),
        { height: '', overflow: '' },
      );
      await settle(220);
      await page.evaluate(() => { window.__motionLog = []; });
      await pressButton(page, 'More filters');
      log = await motionLog(page);
      assert.equal(log.filter((entry) => Array.isArray(entry.keyframes) && entry.keyframes.some((frame) => 'height' in frame)).length, 0, 'closing More filters never animates height');
      assert.deepEqual(
        await page.$eval('#more-filters', (node) => ({ height: node.style.height, overflow: node.style.overflow })),
        { height: '', overflow: '' },
      );

      await page.evaluate(() => { window.__motionLog = []; window.scrollTo(0, 0); });
      const themeSel = 'button[aria-label="Switch between Paper and Ink theme"]';
      await page.click(themeSel);
      await page.waitForFunction((sel) => document.querySelector(sel).textContent.trim() === 'Ink', {}, themeSel);
      await settle(260);
      log = await motionLog(page);
      assert.equal(log.filter((entry) => entry.timing?.pseudoElement === '::view-transition-new(root)').length, 0, 'no View Transition on small screens');
      const fades = log.filter((entry) => entry.tag === 'HTML');
      assert.equal(fades.length, 1, 'the theme switch uses one lightweight fade');
      assert.equal(fades[0].timing.duration, 180);
      assert.equal(fades[0].timing.pseudoElement, undefined);
      assert.ok(fades[0].keyframes.every((frame) => Object.keys(frame).every((key) => key === 'opacity')), 'the fade only animates opacity');
      assert.ok(fades[0].keyframes[0].opacity < fades[0].keyframes[1].opacity);
      const theme = await page.evaluate(() => ({
        dark: document.documentElement.classList.contains('dark'),
        switching: document.documentElement.classList.contains('theme-switching'),
        styleAttr: document.documentElement.getAttribute('style'),
        animations: document.getAnimations().length,
      }));
      assert.deepEqual(theme, { dark: true, switching: false, styleAttr: null, animations: 0 });
    }));

  it('keeps desktop height animations on the wheel and More filters', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      assert.equal(await page.evaluate(() => matchMedia('(max-width: 767px), (hover: none), (pointer: coarse)').matches), false);
      await installAnimationLog(page);
      const clearLog = () => page.evaluate(() => { window.__motionLog = []; });
      const heightEntries = async () =>
        (await motionLog(page)).filter((entry) => Array.isArray(entry.keyframes) && entry.keyframes.some((frame) => 'height' in frame));

      await pressButton(page, 'Expand wheel');
      let heights = await heightEntries();
      let section = heights.find((entry) => entry.tag === 'SECTION');
      assert.ok(section, 'the wheel still grows by height on desktop');
      assert.equal(section.timing.duration, 300);
      assert.ok(section.keyframes.every((frame) => 'height' in frame));
      const content = (await motionLog(page)).find((entry) => entry.tag === 'DIV' && Array.isArray(entry.keyframes));
      assert.ok(content);
      assert.equal(content.timing.duration, 200);
      assert.ok(content.keyframes.every((frame) => Object.keys(frame).every((key) => key === 'opacity')));
      await settle(350);

      await clearLog();
      await pressButton(page, 'Collapse');
      heights = await heightEntries();
      section = heights.find((entry) => entry.tag === 'SECTION');
      assert.ok(section, 'the wheel still shrinks by height on desktop');
      assert.equal(section.timing.duration, 300);
      await settle(350);

      await clearLog();
      await pressButton(page, 'More filters');
      heights = await heightEntries();
      let panel = heights.find((entry) => entry.id === 'more-filters');
      assert.ok(panel, 'More filters still grows by height on desktop');
      assert.equal(panel.timing.duration, 260);
      assert.ok(panel.keyframes.every((frame) => 'height' in frame && 'opacity' in frame));
      await settle(300);

      await clearLog();
      await pressButton(page, 'More filters');
      heights = await heightEntries();
      panel = heights.find((entry) => entry.id === 'more-filters');
      assert.ok(panel, 'More filters still shrinks by height on desktop');
      assert.equal(panel.timing.duration, 260);
      await settle(300);
    }));

  it('skips off-screen palette cards without clipping hover effects or shifting scroll', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const styles = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('article[data-combo-id]')];
        return {
          count: cards.length,
          visibility: getComputedStyle(cards[0]).contentVisibility,
          intrinsicSize: getComputedStyle(cards[0]).containIntrinsicSize,
        };
      });
      assert.equal(styles.count, 348);
      assert.equal(styles.visibility, 'auto');
      assert.equal(styles.intrinsicSize, 'auto 185px');

      const stable = await page.evaluate(async () => {
        window.scrollTo(0, 5000);
        await new Promise((resolve) => setTimeout(resolve, 250));
        const first = window.scrollY;
        await new Promise((resolve) => setTimeout(resolve, 350));
        return { first, second: window.scrollY };
      });
      assert.equal(stable.first, 5000, 'the target scroll position is reached');
      assert.equal(stable.second, stable.first, 'rendering cards while scrolling does not move the page');
      await page.evaluate(() => window.scrollTo(0, 0));
      await settle(250);

      const hover = await page.evaluate(() => {
        const card = document.querySelector('article[data-combo-id]:nth-child(2)');
        const rect = card.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      });
      await page.mouse.move(hover.x, hover.y);
      await settle(400);
      const hovered = await page.$eval('article[data-combo-id]:nth-child(2)', (card) => {
        const cs = getComputedStyle(card);
        const matrix = new DOMMatrixReadOnly(cs.transform);
        return {
          contentVisibility: cs.contentVisibility,
          lifted: matrix.f < -3,
          rotated: Math.abs(matrix.b) > 0.01,
          shadow: cs.boxShadow,
        };
      });
      assert.equal(hovered.contentVisibility, 'auto');
      assert.equal(hovered.lifted, true, 'the hover lift still applies');
      assert.equal(hovered.rotated, true, 'the hover tilt still applies');
      assert.notEqual(hovered.shadow, 'none', 'the hover shadow still applies');
      assert.match(hovered.shadow, /4px 4px 0px 0px/);
    }));

  it('switches tabs instantly from the keyboard and moves focus with the wheel toggle', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const readTab = () =>
        page.evaluate(() => {
          const active = document.querySelector('[role="tab"][aria-selected="true"]');
          const panels = [...document.querySelectorAll('[role="tabpanel"]')];
          const visible = panels.filter((panel) => !panel.hidden);
          const panel = document.getElementById(active.getAttribute('aria-controls'));
          const cs = getComputedStyle(panel);
          const pill = document.querySelector('.wada-tab-pill');
          const p = pill.getBoundingClientRect();
          const b = active.getBoundingClientRect();
          return {
            active: active.id,
            focused: document.activeElement?.id,
            visible: visible.map((item) => item.id),
            opacity: cs.opacity,
            transform: cs.transform,
            panelAnimations: panel.getAnimations().length,
            pillAnimations: pill.getAnimations().length,
            pillGap: Math.max(Math.abs(p.left - b.left), Math.abs(p.top - b.top), Math.abs(p.width - b.width), Math.abs(p.height - b.height)),
          };
        });

      await page.focus('#tab-combinations');
      for (const expected of ['tab-colours', 'tab-saved', 'tab-custom', 'tab-combinations']) {
        await page.keyboard.press('ArrowRight');
        const state = await readTab();
        assert.equal(state.active, expected);
        assert.equal(state.focused, expected, 'focus follows the arrow keys');
        assert.deepEqual(state.visible, [`panel-${expected.replace('tab-', '')}`]);
        assert.equal(state.opacity, '1', 'keyboard switching does not fade in the panel');
        assert.ok(state.transform === 'none' || state.transform === 'matrix(1, 0, 0, 1, 0, 0)');
        assert.equal(state.panelAnimations, 0, 'no panel animation is started by the arrow keys');
        assert.equal(state.pillAnimations, 0, 'the pill snaps with the keyboard');
      }
      await page.keyboard.press('End');
      let end = await readTab();
      assert.equal(end.active, 'tab-custom');
      await page.keyboard.press('Home');
      end = await readTab();
      assert.equal(end.active, 'tab-combinations');

      // A real mouse click still gets the calm glide and incoming-panel entrance.
      await page.click('#tab-colours');
      const clicked = await page.evaluate(() => {
        const active = document.querySelector('[role="tab"][aria-selected="true"]');
        const panel = document.getElementById(active.getAttribute('aria-controls'));
        return {
          visible: [...document.querySelectorAll('[role="tabpanel"]')].filter((item) => !item.hidden).map((item) => item.id),
          panelAnimations: panel.getAnimations().length,
        };
      });
      assert.deepEqual(clicked.visible, ['panel-colours']);
      assert.ok(clicked.panelAnimations > 0, 'mouse tab changes still animate the incoming panel');
      await settle(350);
      const settled = await readTab();
      assert.equal(settled.panelAnimations, 0);
      assert.ok(settled.pillGap <= 1.5);

      // Wheel collapse/expand keeps focus on the replacement control, even when toggled rapidly.
      await pressButton(page, 'Combinations');
      await expandWheel(page);
      await pressButton(page, 'Collapse');
      let focus = await page.evaluate(() => ({
        label: document.activeElement?.textContent?.trim(),
        canvas: Boolean(document.querySelector('section[aria-label="Colour wheel studio"] canvas')),
        labels: [...document.querySelectorAll('section[aria-label="Colour wheel studio"] button')].map((button) => button.textContent.trim()),
      }));
      assert.equal(focus.label, 'Expand wheel', 'collapse moves focus to Expand wheel');
      assert.equal(focus.canvas, false);
      assert.deepEqual(focus.labels, ['Filter palettes', 'Expand wheel']);

      await page.keyboard.press('Enter');
      focus = await page.evaluate(() => ({
        label: document.activeElement?.getAttribute('aria-label'),
        canvas: Boolean(document.querySelector('section[aria-label="Colour wheel studio"] canvas')),
      }));
      assert.equal(focus.label, 'Collapse colour wheel', 'expand moves focus to Collapse');
      assert.equal(focus.canvas, true);

      await page.keyboard.press('Enter');
      await settle(360);
      const wheel = await page.evaluate(() => {
        const section = document.querySelector('section[aria-label="Colour wheel studio"]');
        return {
          active: document.activeElement?.textContent?.trim(),
          canvas: Boolean(section.querySelector('canvas')),
          labels: [...section.querySelectorAll('button')].map((button) => button.textContent.trim()),
          animations: section.getAnimations().length,
          height: section.style.height,
          overflow: section.style.overflow,
        };
      });
      assert.equal(wheel.active, 'Expand wheel');
      assert.equal(wheel.canvas, false);
      assert.deepEqual(wheel.labels, ['Filter palettes', 'Expand wheel']);
      assert.equal(wheel.animations, 0);
      assert.equal(wheel.height, '');
      assert.equal(wheel.overflow, '');
    }));

  it('reveals the new theme with a circular View Transition, cleans up, and accepts clicks right after', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const themeSel = 'button[aria-label="Switch between Paper and Ink theme"]';
      const origin = await page.$eval(themeSel, (button) => {
        const r = button.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await installAnimationLog(page);
      await page.click(themeSel);
      await page.waitForFunction(
        () => window.__motionLog.some((entry) => entry.timing?.pseudoElement === '::view-transition-new(root)'),
        { timeout: 1000 },
      );
      const reveals = (await motionLog(page)).filter((entry) => entry.timing?.pseudoElement === '::view-transition-new(root)');
      const reveal = reveals.at(-1);
      assert.equal(reveal.timing.duration, 480, 'the reveal lasts 480ms');
      assert.match(String(reveal.timing.easing), /\.23\b/, 'the reveal uses the strong ease-out curve');
      assert.equal(reveal.keyframes.length, 2);
      assert.match(String(reveal.keyframes[0].clipPath), /^circle\(0px at [\d.]+px [\d.]+px\)$/);
      assert.match(String(reveal.keyframes[1].clipPath), /^circle\([\d.]+px at [\d.]+px [\d.]+px\)$/);
      const at = /at ([\d.]+)px ([\d.]+)px/.exec(String(reveal.keyframes[0].clipPath));
      assert.ok(at, 'the circle starts at a point');
      assert.ok(Math.abs(Number(at[1]) - origin.x) <= 1 && Math.abs(Number(at[2]) - origin.y) <= 1, 'the circle grows from the theme button');
      assert.equal(await page.$eval(themeSel, (button) => button.textContent.trim()), 'Ink');
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), true);
      assert.equal(await page.$('.wada-theme-wash'), null, 'the old overlay layer is gone');

      await page.waitForFunction(
        () => document.getAnimations().length === 0 && !document.documentElement.classList.contains('theme-switching'),
        { timeout: 2500 },
      );
      const clean = await page.evaluate(() => {
        const root = document.documentElement;
        return {
          overlays: document.querySelectorAll('.wada-theme-wash').length,
          switching: root.classList.contains('theme-switching'),
          styleAttr: root.getAttribute('style'),
          animations: document.getAnimations().length,
        };
      });
      assert.equal(clean.overlays, 0, 'the reveal layer is gone after it finishes');
      assert.equal(clean.switching, false);
      assert.equal(clean.styleAttr, null);
      assert.equal(clean.animations, 0);
      await openMoreFilters(page);

      // A brief click block during the transition is fine; clicks must work again right after it.
      const chip = await page.evaluate(() => {
        const button = [...document.querySelectorAll('aside[aria-label="Filters"] button')].find((item) => item.textContent.trim() === 'Warm');
        const r = button.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      const before = await shownCount(page);
      await page.mouse.click(chip.x, chip.y);
      await settle(60);
      const filtered = await page.evaluate(() => ({
        warm: [...document.querySelectorAll('aside[aria-label="Filters"] button')].find((button) => button.textContent.trim() === 'Warm')?.getAttribute('aria-pressed'),
        active: document.activeElement?.textContent?.trim(),
      }));
      assert.equal(filtered.warm, 'true', 'a filter click right after the transition works');
      assert.equal(filtered.active, 'Warm');
      assert.ok((await shownCount(page)) < before, 'the filter results changed');

      const tab = await page.$eval('#tab-colours', (button) => {
        const r = button.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.mouse.click(tab.x, tab.y);
      await settle(320);
      const tabbed = await page.evaluate(() => ({
        active: document.querySelector('[role="tab"][aria-selected="true"]')?.id,
        focused: document.activeElement?.id,
        visible: [...document.querySelectorAll('[role="tabpanel"]')].filter((panel) => !panel.hidden).map((panel) => panel.id),
      }));
      assert.equal(tabbed.active, 'tab-colours', 'a tab click right after the transition works');
      assert.equal(tabbed.focused, 'tab-colours');
      assert.deepEqual(tabbed.visible, ['panel-colours']);

      // Two same-task toggles must land where they started, with the first transition skipped and only the newest reveal run.
      const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
      assert.equal(dark, true);
      await page.evaluate((selector) => {
        window.__motionLog = [];
        const button = document.querySelector(selector);
        button.click();
        button.click();
      }, themeSel);
      await page.waitForFunction(
        () => window.__motionLog.some((entry) => entry.timing?.pseudoElement === '::view-transition-new(root)'),
        { timeout: 1000 },
      );
      const paired = await page.evaluate((selector) => ({
        dark: document.documentElement.classList.contains('dark'),
        label: document.querySelector(selector).textContent.trim(),
        reveals: window.__motionLog.filter((entry) => entry.timing?.pseudoElement === '::view-transition-new(root)').length,
      }), themeSel);
      assert.equal(paired.dark, true, 'two fast toggles cancel out');
      assert.equal(paired.label, 'Ink');
      assert.equal(paired.reveals, 1, 'only the newest transition reveals');
      await page.waitForFunction(
        () => document.getAnimations().length === 0 && !document.documentElement.classList.contains('theme-switching'),
        { timeout: 2500 },
      );
      const afterPair = await page.evaluate(() => ({
        overlays: document.querySelectorAll('.wada-theme-wash').length,
        switching: document.documentElement.classList.contains('theme-switching'),
        animations: document.getAnimations().length,
      }));
      assert.equal(afterPair.overlays, 0);
      assert.equal(afterPair.switching, false);
      assert.equal(afterPair.animations, 0);

      // Without View Transitions the theme still switches at once and cleans up.
      await page.evaluate(() => {
        Object.defineProperty(document, 'startViewTransition', { value: undefined, configurable: true });
        window.__motionLog = [];
      });
      await page.click(themeSel);
      await settle(100);
      const fallback = await page.evaluate((selector) => ({
        dark: document.documentElement.classList.contains('dark'),
        label: document.querySelector(selector).textContent.trim(),
        switching: document.documentElement.classList.contains('theme-switching'),
        animations: document.getAnimations().length,
        themeAnimations: window.__motionLog.filter((entry) => entry.tag === 'HTML').length,
      }), themeSel);
      assert.equal(fallback.dark, false, 'the fallback still applies the theme');
      assert.equal(fallback.label, 'Paper');
      assert.equal(fallback.switching, false);
      assert.equal(fallback.animations, 0);
      assert.equal(fallback.themeAnimations, 0, 'the fallback does not animate');
    }));

  it('moves focus with a plate opened mid-close and closes deep links from the centre', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await page.evaluate(() => document.querySelector('article[data-combo-id="2"]').scrollIntoView({ block: 'center' }));
      await settle(50);
      const card2 = await page.$eval('article[data-combo-id="2"]', (card) => {
        const r = card.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      assert.ok(card2.x > 0 && card2.x < 1440 && card2.y > 0 && card2.y < 900);
      await page.click('article[data-combo-id="1"] ::-p-text(Open palette)');
      await page.waitForSelector('dialog[open]');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close palette');
      await page.click('dialog button[aria-label="Close palette"]');
      await settle(40);
      await page.mouse.click(card2.x, card2.y);
      await page.waitForFunction(() => document.getElementById('plate-dialog-title')?.textContent?.includes('002'), { timeout: 1000 });
      const focusIn = await page.evaluate(() => ({
        label: document.activeElement?.getAttribute('aria-label'),
        inside: Boolean(document.activeElement?.closest?.('dialog')),
      }));
      assert.equal(focusIn.label, 'Close palette', 'the new plate receives focus mid-close');
      assert.equal(focusIn.inside, true);
      await settle(460);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });
      const focusOut = await page.evaluate(() => ({
        article: document.activeElement?.closest?.('article')?.dataset?.comboId ?? null,
        label: document.activeElement?.textContent?.trim(),
      }));
      assert.equal(focusOut.article, '2', 'focus returns to the plate that actually just closed');
      assert.match(focusOut.label, /Open palette/);
      assert.deepEqual(page.problems, []);

      const deep = await newPage(app, { path: '#plate=14&mode=dark' });
      try {
        await deep.waitForSelector('dialog[open]');
        await settle(460);
        await deep.click('dialog button[aria-label="Close palette"]');
        await settle(30);
        const closing = await deep.evaluate(() => {
          const dialog = document.querySelector('dialog');
          const animation = dialog
            ?.getAnimations()
            .find((item) => item.effect?.getKeyframes().some((frame) => typeof frame.transform === 'string' && frame.transform !== 'none'));
          return animation ? animation.effect.getKeyframes().map((frame) => ({ transform: frame.transform, opacity: frame.opacity })) : null;
        });
        assert.ok(closing && closing.length >= 2, 'a deep link uses the closing animation');
        assert.match(String(closing.at(-1).transform), /scale\(0\.96\)/, 'deep links close from the centre without flying to a card');
        assert.match(String(closing.at(-1).transform), /translate\(0px, 0px\)/);
        await deep.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });
        assert.deepEqual(deep.problems, []);
      } finally {
        await deep.closeAll();
      }
    }));

  it('keeps brief drags and resizes continuous without snapping or closing the plate', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const pauseOpen = () => page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        for (const animation of dialog.getAnimations()) {
          animation.pause();
          animation.currentTime = 100;
        }
        return {
          transform: getComputedStyle(dialog).transform,
          left: Number.parseFloat(dialog.style.left),
          top: Number.parseFloat(dialog.style.top),
        };
      });
      const dialogState = () => page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        return {
          open: Boolean(dialog?.open),
          left: dialog ? Number.parseFloat(dialog.style.left) : null,
          top: dialog ? Number.parseFloat(dialog.style.top) : null,
          width: dialog?.offsetWidth ?? 0,
          height: dialog?.offsetHeight ?? 0,
          transform: dialog ? getComputedStyle(dialog).transform : null,
        };
      });

      await page.click('article ::-p-text(Open palette)');
      await page.waitForSelector('dialog[open]');
      await settle(90);
      const paused = await pauseOpen();
      const header = await page.evaluate(() => {
        const handle = document.querySelector('[data-plate-handle]');
        const r = handle.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        return { x, y, inHandle: Boolean(document.elementFromPoint(x, y)?.closest?.('[data-plate-handle]')) };
      });
      assert.equal(header.inHandle, true);
      await page.mouse.move(header.x, header.y);
      await page.mouse.down();
      const down = await dialogState();
      assert.equal(down.left, paused.left);
      assert.equal(down.top, paused.top);
      assert.equal(down.transform, paused.transform, 'pressing the header does not snap the opening animation');
      await page.mouse.move(header.x - 100, header.y + 40, { steps: 5 });
      await page.mouse.up();
      const dragged = await dialogState();
      assert.equal(dragged.left, paused.left - 100, 'a drag during the opening still moves exactly');
      assert.equal(dragged.top, paused.top + 40);
      assert.equal(dragged.transform, paused.transform, 'the open animation keeps its position while dragging');
      await page.evaluate(() => document.querySelector('dialog').getAnimations().forEach((animation) => animation.finish()));
      await settle(30);
      const draggedEnd = await dialogState();
      assert.equal(draggedEnd.transform, 'none');
      assert.equal(draggedEnd.left, paused.left - 100);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });

      await page.click('article ::-p-text(Open palette)');
      await page.waitForSelector('dialog[open]');
      await settle(90);
      const pausedResize = await pauseOpen();
      const corner = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        const r = dialog.getBoundingClientRect();
        const x = r.right - 4;
        const y = r.bottom - 4;
        return { x, y, isDialog: document.elementFromPoint(x, y) === dialog };
      });
      assert.equal(corner.isDialog, true, 'the visible corner is grabbable during the open animation');
      await page.mouse.move(corner.x, corner.y);
      await page.mouse.down();
      await page.mouse.move(corner.x - 120, corner.y - 90, { steps: 6 });
      await page.mouse.up();
      await settle(60);
      const resized = await dialogState();
      assert.equal(resized.open, true, 'releasing a resize during the opening does not close the plate');
      assert.ok(resized.width < 1100 && resized.height < 774, `the corner resized the dialog (${resized.width}x${resized.height})`);
      assert.equal(resized.left, pausedResize.left);
      assert.equal(resized.top, pausedResize.top);
      assert.equal(resized.transform, pausedResize.transform, 'resizing during the opening does not snap the transform');
      await page.evaluate(() => document.querySelector('dialog').getAnimations().forEach((animation) => animation.finish()));
      await settle(40);
      const clean = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        const cs = getComputedStyle(dialog);
        return { open: Boolean(dialog?.open), transform: cs.transform, clipPath: cs.clipPath, styleTransform: dialog?.style.transform ?? '' };
      });
      assert.equal(clean.open, true);
      assert.equal(clean.transform, 'none');
      assert.equal(clean.clipPath, 'none');
      assert.equal(clean.styleTransform, '');
      await page.mouse.click(3, 3);
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });
    }));

  it('lifts and tilts cards on fine pointers with a soft spring and stretches hovered bands', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const readStyles = () =>
        page.evaluate(() => {
          const card = document.querySelector('article[data-combo-id="1"]');
          const tile = card.querySelector('.wada-swatch-tile');
          const cardCs = getComputedStyle(card);
          const tileCs = getComputedStyle(tile);
          const header = card.querySelector('header').getBoundingClientRect();
          const swatch = tile.getBoundingClientRect();
          return {
            fine: matchMedia('(hover: hover) and (pointer: fine)').matches,
            cardDuration: cardCs.transitionDuration,
            cardEasing: cardCs.transitionTimingFunction,
            tileDuration: tileCs.transitionDuration,
            tileEasing: tileCs.transitionTimingFunction,
            header: { x: header.left + header.width / 2, y: header.top + header.height / 2 },
            swatch: { x: swatch.left + swatch.width / 2, y: swatch.top + swatch.height / 2 },
          };
        });
      const styles = await readStyles();
      assert.equal(styles.fine, true, 'the test browser has a fine pointer');
      assert.ok(styles.cardDuration.includes('0.28s'), `the card transition lasts 280ms (${styles.cardDuration})`);
      assert.ok(styles.cardEasing.includes('cubic-bezier(0.34, 1.4, 0.64, 1)'), `the card uses the soft spring (${styles.cardEasing})`);
      assert.equal(styles.tileDuration, '0.32s', 'the bands transition lasts 320ms');
      assert.ok(styles.tileEasing.includes('cubic-bezier(0.34, 1.4, 0.64, 1)'), 'the bands use the soft spring');

      await page.mouse.move(styles.header.x, styles.header.y);
      await settle(360);
      const odd = await readCard(page, 1);
      assert.ok(odd.f >= -4.5 && odd.f <= -3.5, `the card lifts 4px (${odd.f})`);
      assert.ok(odd.b <= -0.015, `an odd card tilts -1deg (${odd.b})`);
      assert.ok(odd.shadow.includes('4px 4px'), `the card keeps its hard 4px shadow (${odd.shadow})`);

      await page.mouse.move(styles.swatch.x, styles.swatch.y);
      await settle(400);
      const grow = await page.evaluate(() => getComputedStyle(document.querySelector('article[data-combo-id="1"] .wada-swatch-tile')).flexGrow);
      assert.equal(grow, '1.45', 'the hovered band stretches');
      await page.mouse.move(2, 2);
      await settle(360);
      const evenHeader = await page.$eval('article[data-combo-id="2"] header', (header) => {
        const r = header.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.mouse.move(evenHeader.x, evenHeader.y);
      await settle(360);
      const even = await readCard(page, 2);
      assert.ok(even.f >= -4.5 && even.f <= -3.5, `an even card lifts 4px (${even.f})`);
      assert.ok(even.b >= 0.015, `an even card tilts +1deg (${even.b})`);
    }));

  it('switches off the card hover lift and band stretch for reduced motion', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await page.reload({ waitUntil: 'networkidle0' });
      const points = await page.evaluate(() => {
        const card = document.querySelector('article[data-combo-id="1"]');
        const header = card.querySelector('header').getBoundingClientRect();
        const swatch = card.querySelector('.wada-swatch-tile').getBoundingClientRect();
        return {
          header: { x: header.left + header.width / 2, y: header.top + header.height / 2 },
          swatch: { x: swatch.left + swatch.width / 2, y: swatch.top + swatch.height / 2 },
        };
      });
      await page.mouse.move(points.header.x, points.header.y);
      await settle(60);
      const card = await readCard(page, 1);
      assert.equal(card.transform, 'none', 'reduced motion removes the card lift and tilt');
      assert.equal(card.shadow, 'none', 'reduced motion removes the hover shadow');
      await page.mouse.move(points.swatch.x, points.swatch.y);
      await settle(60);
      const grow = await page.evaluate(() => getComputedStyle(document.querySelector('article[data-combo-id="1"] .wada-swatch-tile')).flexGrow);
      assert.equal(grow, '1', 'reduced motion removes the band stretch');
    }));
});

describe('layout and type', () => {
  it('has no sideways scrolling on a phone, on any tab', () =>
    withPage({ width: 390, height: 844, path: '#tab=combinations' }, async (page) => {
      for (const tab of ['Combinations', 'Colours', 'Saved & Export', 'Custom Builder']) {
        await pressButton(page, tab);
        await settle(300);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 1, `${tab} overflows by ${overflow}px`);
      }
    }));

  it('keeps only a single-row tab bar sticky on small screens, with the three actions on one row', () =>
    withPage({ width: 390, height: 844, path: '#tab=combinations' }, async (page) => {
      const readHeader = () => page.evaluate(() => {
        const box = (el) => {
          const r = el.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
        };
        const tabs = [...document.querySelectorAll('[role="tab"]')];
        const tablist = document.querySelector('[role="tablist"]');
        const search = document.querySelector('input[type="search"]').closest('form');
        const theme = document.querySelector('button[aria-label="Switch between Paper and Ink theme"]');
        const actions = [
          [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Create palette'),
          [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Surprise me'),
          theme,
        ];
        const header = document.querySelector('header');
        return {
          header: { position: getComputedStyle(header).position, display: getComputedStyle(header).display },
          logo: box(document.querySelector('h1')),
          search: box(search),
          tablist: {
            ...box(tablist),
            position: getComputedStyle(tablist).position,
            overflowX: getComputedStyle(tablist).overflowX,
            flexWrap: getComputedStyle(tablist).flexWrap,
          },
          tabs: tabs.map((tab) => ({ ...box(tab), whiteSpace: getComputedStyle(tab).whiteSpace })),
          actions: actions.map(box),
          pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
        };
      });

      const mobile = await readHeader();
      assert.equal(mobile.header.display, 'contents', 'the header wrapper lets only the tab bar stick on mobile');
      assert.equal(mobile.tablist.position, 'sticky');
      assert.equal(mobile.tablist.flexWrap, 'nowrap');
      assert.equal(mobile.tablist.overflowX, 'auto');
      assert.equal(mobile.tabs.length, 4);
      const tabTops = mobile.tabs.map((tab) => tab.top);
      assert.ok(Math.max(...tabTops) - Math.min(...tabTops) <= 1, `all four tabs are on one row (${tabTops.join(', ')})`);
      assert.ok(mobile.tabs.every((tab) => tab.height <= 36 && tab.whiteSpace === 'nowrap'), 'each tab is one line tall');
      const actionTops = mobile.actions.map((action) => action.top);
      assert.ok(Math.max(...actionTops) - Math.min(...actionTops) <= 1, `the three action buttons share one row (${actionTops.join(', ')})`);
      assert.ok(mobile.actions.every((action) => action.right <= 390), 'all three action buttons stay on screen');
      assert.ok(mobile.pageOverflow <= 1, `no sideways scroll (${mobile.pageOverflow}px)`);

      await page.evaluate(() => window.scrollTo(0, 700));
      await settle(80);
      const scrolled = await readHeader();
      assert.ok(Math.abs(scrolled.tablist.top) <= 1, `the tab bar sticks to the top (${scrolled.tablist.top})`);
      assert.ok(scrolled.logo.bottom <= 0, 'the logo scrolls away');
      assert.ok(scrolled.search.bottom <= 0, 'search scrolls away');
      assert.ok(scrolled.actions.every((action) => action.bottom <= 0), 'the action buttons scroll away');

      await page.setViewport({ width: 320, height: 844 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await settle(120);
      const narrow = await readHeader();
      const narrowTabTops = narrow.tabs.map((tab) => tab.top);
      assert.ok(Math.max(...narrowTabTops) - Math.min(...narrowTabTops) <= 1, 'tabs stay on one row at 320px');
      const narrowActionTops = narrow.actions.map((action) => action.top);
      assert.ok(Math.max(...narrowActionTops) - Math.min(...narrowActionTops) <= 1, 'the three action buttons still share one row at 320px');
      assert.ok(narrow.actions.every((action) => action.right <= 320), 'all three action buttons fit at 320px');
      assert.ok(narrow.pageOverflow <= 1, `no sideways scroll at 320px (${narrow.pageOverflow}px)`);
    }));

  it('has no sideways scrolling at 320px with a 32px root font size, including the header badges', () =>
    withPage({ width: 320, height: 844, path: '#tab=combinations' }, async (page) => {
      await page.evaluate(() => { document.documentElement.style.fontSize = '32px'; });
      await settle(120);
      for (const tab of ['Combinations', 'Colours', 'Saved & Export', 'Custom Builder']) {
        await pressButton(page, tab);
        await settle(200);
        const state = await page.evaluate(() => {
          const badges = [...document.querySelectorAll('header span, header a')]
            .filter((el) => /^(1933 · 348 palettes|by mdcue)$/.test(el.textContent.trim()))
            .map((el) => el.getBoundingClientRect());
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            rootFont: getComputedStyle(document.documentElement).fontSize,
            badges: badges.map((r) => ({ left: r.left, right: r.right, top: r.top })),
          };
        });
        assert.equal(state.rootFont, '32px', 'the large root font size is applied');
        assert.ok(state.overflow <= 1, `${tab} overflows by ${state.overflow}px with a 32px root font size`);
        assert.equal(state.badges.length, 2, 'both header badges are present');
        assert.ok(state.badges.every((r) => r.left >= 0 && r.right <= 320), `the header badges stay on screen on ${tab}`);
        assert.ok(Math.abs(state.badges[0].top - state.badges[1].top) <= 1, `the header badges stay on one row on ${tab}`);
      }
    }));

  it('keeps the full header sticky on desktop', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const readHeader = () => page.evaluate(() => {
        const box = (el) => {
          const r = el.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom };
        };
        const header = document.querySelector('header');
        const tablist = document.querySelector('[role="tablist"]');
        const search = document.querySelector('input[type="search"]').closest('form');
        return {
          headerPosition: getComputedStyle(header).position,
          headerDisplay: getComputedStyle(header).display,
          tabPosition: getComputedStyle(tablist).position,
          tabDisplay: getComputedStyle(tablist).display,
          header: box(header),
          logo: box(document.querySelector('h1')),
          search: box(search),
        };
      });
      const top = await readHeader();
      assert.equal(top.headerPosition, 'sticky');
      assert.equal(top.headerDisplay, 'block');
      assert.equal(top.tabPosition, 'relative');
      assert.ok(top.tabDisplay === 'inline-flex' || top.tabDisplay === 'flex', 'tabs flow inline in the desktop header');
      await page.evaluate(() => window.scrollTo(0, 700));
      await settle(80);
      const scrolled = await readHeader();
      assert.ok(Math.abs(scrolled.header.top) <= 1, `the desktop header sticks to the top (${scrolled.header.top})`);
      assert.ok(scrolled.logo.bottom > scrolled.header.top, 'the logo stays visible in the sticky header');
      assert.ok(scrolled.search.bottom > scrolled.header.top, 'search stays visible in the sticky header');
    }));

  it('gives every element the type size its own class asks for (no stylesheet overriding the scale)', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await openFirstPlate(page);
      const wrong = await page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        const scale = ['label-sm', 'label-lg', 'body-sm', 'body-md', 'mono-sm', 'mono-md', 'title-md', 'title-lg', 'headline-md'];
        const bad = new Set();
        for (const el of document.querySelectorAll('body *')) {
          if (!(el.offsetParent || getComputedStyle(el).position === 'fixed')) continue;
          for (const token of scale) {
            if (!el.classList.contains(`text-${token}`)) continue;
            const want = root.getPropertyValue(`--text-${token}`).trim();
            const got = getComputedStyle(el).fontSize;
            if (want && got !== want) bad.add(`${el.tagName.toLowerCase()}.text-${token} wants ${want} but renders ${got} ("${el.textContent.trim().slice(0, 20)}")`);
          }
        }
        return [...bad].slice(0, 6);
      });
      assert.deepEqual(wrong, []);
    }));

  it('uses only the four design fonts and nothing smaller than 12px', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const check = async (where) => {
        const offenders = await page.evaluate(() => {
          const allowed = ['Spline Sans', 'Syne', 'Space Mono', 'Edu VIC WA NT Hand'];
          const bad = new Set();
          for (const el of document.querySelectorAll('body *')) {
            const text = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).length;
            if (!text || !(el.offsetParent || getComputedStyle(el).position === 'fixed')) continue;
            const cs = getComputedStyle(el);
            const family = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
            const size = parseFloat(cs.fontSize);
            if (!allowed.includes(family) || size < 12) bad.add(`${el.tagName.toLowerCase()} ${family} ${size}px "${el.textContent.trim().slice(0, 24)}"`);
          }
          return [...bad].slice(0, 8);
        });
        assert.deepEqual(offenders, [], `${where} keeps allowed fonts at 12px or larger`);
      };
      await openFirstPlate(page);
      await check('the palette dialog');
      await openProofRoom(page);
      await selectProofScene(page, 'Website');
      await settle(150);
      await check('the Proof Room website scene');
      await selectProofScene(page, 'Poster');
      await settle(150);
      await check('the Proof Room poster scene');
    }));

  it('shows a quiet by mdcue credit beside the 1933 badge, including on phones', () =>
    withPage({ width: 390, height: 844, path: '#tab=combinations' }, async (page) => {
      const readCredit = () =>
        page.evaluate(() => {
          const link = [...document.querySelectorAll('a')].find((a) => a.textContent.trim() === 'by mdcue');
          const badge = [...document.querySelectorAll('span')].find((s) => s.textContent.trim() === '1933 · 348 palettes');
          if (!link || !badge) return null;
          const r = link.getBoundingClientRect();
          const b = badge.getBoundingClientRect();
          const cs = getComputedStyle(link);
          const bs = getComputedStyle(badge);
          return {
            href: link.getAttribute('href'),
            target: link.getAttribute('target'),
            rel: link.getAttribute('rel'),
            display: cs.display,
            fontFamily: cs.fontFamily,
            fontSize: parseFloat(cs.fontSize),
            sameParent: link.parentElement === badge.parentElement,
            followsBadge: link.compareDocumentPosition(badge) === Node.DOCUMENT_POSITION_PRECEDING,
            visible: r.width > 0 && r.height > 0,
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            level: bs.transform === 'none' || bs.transform === 'matrix(1, 0, 0, 1, 0, 0)',
            sameRow: Math.abs(r.top - b.top) <= 1 && Math.abs(r.bottom - b.bottom) <= 1,
            sameHeight: Math.abs(r.height - b.height) <= 0.5,
            sameStyle:
              cs.fontFamily === bs.fontFamily &&
              cs.fontSize === bs.fontSize &&
              cs.backgroundColor === bs.backgroundColor &&
              cs.borderColor === bs.borderColor &&
              cs.borderRadius === bs.borderRadius &&
              cs.padding === bs.padding,
          };
        });
      const credit = await readCredit();
      assert.ok(credit, 'the badge and by mdcue credit are present');
      assert.equal(credit.href, 'https://github.com/mdcue');
      assert.equal(credit.target, '_blank');
      assert.equal(credit.rel, 'noopener noreferrer');
      assert.equal(credit.visible, true, 'the credit is visible on a phone');
      assert.equal(credit.sameParent, true, 'the credit sits beside the badge');
      assert.equal(credit.followsBadge, true, 'the credit follows the badge');
      assert.notEqual(credit.display, 'none', 'the credit is not hidden');
      assert.equal(credit.level, true, 'the 1933 badge is level');
      assert.equal(credit.sameRow, true, 'the two bubbles stay together on one row');
      assert.equal(credit.sameHeight, true, 'the credit bubble matches the badge height');
      assert.equal(credit.sameStyle, true, 'the credit bubble matches the badge style');
      assert.ok(credit.fontSize <= 13, `the credit uses the small label size (${credit.fontSize}px)`);
      assert.ok(credit.overflow <= 1, `no sideways scroll on a phone (${credit.overflow}px)`);

      await page.setViewport({ width: 320, height: 844 });
      await settle(80);
      const narrow = await readCredit();
      assert.equal(narrow.visible, true, 'the credit stays visible at 320px');
      assert.equal(narrow.sameRow, true, 'the two bubbles stay together at 320px');
      assert.equal(narrow.sameHeight, true, 'the bubbles still match in height at 320px');
      assert.ok(narrow.overflow <= 1, `no sideways scroll at 320px (${narrow.overflow}px)`);
    }));
});

describe('live specimen', () => {
  it('keeps the Primary action label readable for every 2, 3 and 4 colour palette in Light and Dark', () =>
    withPage({ path: '#plate=1&mode=light' }, async (page) => {
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await selectPaletteSection(page, 'Readability');
      const failures = await page.evaluate(async () => {
        const rgb = (value) => value.match(/[\d.]+/g).slice(0, 3).map(Number);
        const luminance = (value) => {
          const [r, g, b] = rgb(value).map((v) => {
            const c = v / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const contrast = (a, b) => {
          const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
          return (hi + 0.05) / (lo + 0.05);
        };
        const bad = [];
        for (let id = 1; id <= 348; id++) {
          for (const mode of ['light', 'dark']) {
            window.location.hash = `#plate=${id}&mode=${mode}`;
            await new Promise((resolve) => setTimeout(resolve, 16));
            const title = document.getElementById('plate-dialog-title')?.textContent ?? '';
            const button = document.querySelector('dialog [data-specimen-action]');
            if (!button || !title.includes(`#${String(id).padStart(3, '0')}`)) {
              bad.push({ id, mode, reason: 'specimen action missing' });
              continue;
            }
            if (button.matches('button, a[href], input, select, textarea, [tabindex]') && button.tabIndex >= 0) {
              bad.push({ id, mode, reason: 'specimen action is focusable' });
              continue;
            }
            // Wait for the committed inline style to reach the computed style (reduced motion makes it instant).
            for (let frame = 0; frame < 20; frame++) {
              const cs = getComputedStyle(button);
              if (cs.backgroundColor === button.style.backgroundColor && cs.color === button.style.color) break;
              await new Promise((resolve) => requestAnimationFrame(resolve));
            }
            const cs = getComputedStyle(button);
            const ratio = contrast(cs.color, cs.backgroundColor);
            if (ratio < 4.5 || button.getBoundingClientRect().width < 20) {
              bad.push({ id, mode, fg: cs.color, bg: cs.backgroundColor, ratio: Number(ratio.toFixed(2)) });
            }
          }
        }
        return bad;
      });
      assert.deepEqual(failures.slice(0, 6), [], `unreadable specimen buttons (${failures.length} of 696)`);
    }));
});
 

describe('copy feedback', () => {
  const message = "Couldn't copy. Select the value and copy it manually.";
  const failClipboard = (page) =>
    page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('clipboard blocked')) },
      });
    });
  const expectFailure = async (page) => {
    await settle(150);
    const states = await page.evaluate((expected) => {
      return [...document.querySelectorAll('[role="status"][aria-live="polite"]')]
        .filter((el) => el.textContent.trim() === expected)
        .map((el) => {
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return {
            visible: rect.width > 1 && rect.height > 1 && style.display !== 'none' && style.visibility !== 'hidden',
          };
        });
    }, message);
    assert.ok(states.length > 0, 'the copy failure is announced in a polite status region');
    assert.ok(states.some((state) => state.visible), 'the copy failure is shown visibly');
  };

  it('shows and announces the exact message when a landing swatch cannot be copied', () =>
    withPage({ path: '' }, async (page) => {
      await failClipboard(page);
      const swatch = await page.$('article[aria-label^="Featured palette"] button[title^="Copy "]');
      assert.ok(swatch, 'the featured palette has a copy swatch');
      await swatch.click();
      await expectFailure(page);
    }));

  it('shows and announces the exact message when a grid swatch cannot be copied', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await failClipboard(page);
      await page.click('article[data-combo-id] button[title^="Copy "]');
      await expectFailure(page);
    }));

  it('shows and announces the exact message when a studio swatch cannot be copied', () =>
    withPage({ path: '#plate=139&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(440);
      await failClipboard(page);
      await page.click('dialog button[aria-label^="Copy "]');
      await expectFailure(page);
    }));

  it('shows and announces the exact message when exported code cannot be copied', () =>
    withPage({ path: '#plate=139&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(440);
      await failClipboard(page);
      await selectPaletteSection(page, 'Export');
      await pressButton(page, 'Copy code', { within: 'dialog' });
      await expectFailure(page);
    }));

  it('shows and announces the exact message when the share link cannot be copied', () =>
    withPage({ path: '#plate=139&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(440);
      await failClipboard(page);
      await pressButton(page, 'Copy share link', { within: 'dialog' });
      await expectFailure(page);
    }));
});

describe('proof room', () => {
  it('only loads the Proof Room chunk when Preview opens', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await openFirstPlate(page);
      const before = page.requests.filter((url) => url.includes('ProofRoom'));
      assert.deepEqual(before, [], 'no Proof Room chunk before Preview opens');
      await selectPaletteSection(page, 'Preview');
      await settle(600);
      const after = page.requests.filter((url) => url.includes('ProofRoom'));
      assert.ok(after.length > 0, 'the Proof Room chunk loads after Preview opens');
      const origin = new URL(page.url()).origin;
      const foreign = page.requests.filter((url) => !url.startsWith(origin) && !url.startsWith('data:'));
      assert.deepEqual(foreign, [], 'no foreign requests');
    }));

  it('#139 shows the proof slip with every text area passing', () =>
    withPage({ path: '#plate=139&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(200);
      const slip = await page.$eval('dialog section[aria-label="Proof Room"]', (root) => {
        const inks = [...root.querySelectorAll('p')].find((p) => p.textContent.startsWith('Inks:'))?.textContent ?? '';
        return { inks, result: root.querySelector('[role="status"]')?.textContent ?? '' };
      });
      assert.equal(slip.inks, 'Inks: Wada colours only');
      assert.match(slip.result, /Readable\. All 4 text areas pass AA\. Lowest contrast 9\.8:1\./);
    }));

  it('#241 rescues the website button once and names the studio ink', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(200);
      const root = await page.$eval('dialog section[aria-label="Proof Room"]', (root) => root.textContent);
      assert.match(root, /Inks: Wada colours plus studio black #000000 for text \(not a Wada colour\)/);
      assert.match(root, /Readable\. 1 of 4 text areas uses studio black \(not Wada colours\) because the palette's own colours only reach 2\.2:1\. Lowest contrast 4\.6:1\./);
    }));

  it('#131 rescues all four text areas with studio black', () =>
    withPage({ path: '#plate=131&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(200);
      const root = await page.$eval('dialog section[aria-label="Proof Room"]', (root) => root.textContent);
      assert.match(root, /Inks: Wada colours plus studio black #000000 for text \(not a Wada colour\)/);
      assert.match(root, /Readable\. All 4 text areas use studio black \(not Wada colours\) because the palette's own colours only reach 1\.0:1\. Lowest contrast 5\.5:1\./);
    }));

  it('shows the whole proof, its ink line and its result together at 1440x900', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(200);
      const layout = await page.$eval('dialog', (dialog) => {
        const root = dialog.querySelector('section[aria-label="Proof Room"]');
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        };
        const input = root.querySelector('input');
        const helperId = input.getAttribute('aria-describedby').split(' ')[0];
        return {
          scrollTop: dialog.scrollTop,
          dialog: rect(dialog),
          sheet: rect(root.querySelector('[data-proof]')),
          status: rect(root.querySelector('[role="status"]')),
          inks: rect([...root.querySelectorAll('p')].find((p) => p.textContent.startsWith('Inks:'))),
          label: rect(root.querySelector('label[for]')),
          input: rect(input),
          helper: { ...rect(root.querySelector(`[id="${CSS.escape(helperId)}"]`)), fontSize: getComputedStyle(root.querySelector(`[id="${CSS.escape(helperId)}"]`)).fontSize },
        };
      });
      assert.equal(layout.scrollTop, 0, 'opening Preview does not scroll the dialog');
      assert.ok(layout.sheet.top >= layout.dialog.top && layout.sheet.bottom <= layout.dialog.bottom, `the whole proof is in view (${JSON.stringify(layout)})`);
      assert.ok(layout.status.top >= layout.sheet.bottom && layout.status.bottom <= layout.dialog.bottom, 'the result is directly below the proof and in view');
      assert.ok(layout.inks.top >= layout.sheet.bottom && layout.inks.bottom <= layout.dialog.bottom, 'the ink line is directly below the proof and in view');
      assert.ok(layout.label.top >= layout.input.top && layout.label.top - layout.input.top < 12, 'headline label and input share one compact row');
      assert.ok(layout.helper.top >= layout.input.bottom, 'the helper sits beneath the headline row');
      assert.ok(parseFloat(layout.helper.fontSize) <= 13, `the helper uses small text (${layout.helper.fontSize})`);
    }));

  it('keeps the primary button outlined and readable when its fill matches the background', () =>
    withPage({ path: '#plate=1&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(200);
      await pressButton(page, 'Shuffle colours', { within: 'dialog' });
      await settle(100);
      const button = await page.$eval('[data-primary-action]', (el) => {
        const cs = getComputedStyle(el);
        return {
          bg: cs.backgroundColor,
          color: cs.color,
          borderColor: cs.borderTopColor,
          borderWidth: cs.borderTopWidth,
          borderStyle: cs.borderTopStyle,
          sheetBg: getComputedStyle(el.closest('[data-proof]')).backgroundColor,
          text: el.textContent.trim(),
        };
      });
      const lum = (value) => {
        const [r, g, b] = value.match(/\d+/g).slice(0, 3).map((v) => {
          const c = Number(v) / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (a, b) => {
        const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
      };
      assert.equal(button.text, 'Book a press run');
      assert.equal(button.bg, button.sheetBg, 'the shuffled button fill matches the sheet background');
      assert.equal(button.borderStyle, 'solid');
      assert.equal(button.borderWidth, '2px');
      assert.notEqual(button.borderColor, button.bg, 'the solid outline uses a different colour');
      assert.ok(ratio(button.color, button.bg) >= 4.5, `the label stays readable (${ratio(button.color, button.bg)})`);
    }));

  it('outlines the primary button when its fill is below 3:1 against the background, and not at 3:1 or above', async () => {
    const cases = [
      { plate: 241, outlined: true },
      { plate: 3, outlined: false },
      { plate: 139, outlined: false },
    ];
    for (const { plate, outlined } of cases) {
      await withPage({ path: `#plate=${plate}&mode=light` }, async (page) => {
        await page.waitForSelector('dialog[open]');
        await settle(200);
        await selectPaletteSection(page, 'Preview');
        await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
        await settle(200);
        const button = await page.$eval('[data-primary-action]', (el) => {
          const cs = getComputedStyle(el);
          return {
            bg: cs.backgroundColor,
            color: cs.color,
            borderColor: cs.borderTopColor,
            borderWidth: cs.borderTopWidth,
            borderStyle: cs.borderTopStyle,
            sheetBg: getComputedStyle(el.closest('[data-proof]')).backgroundColor,
          };
        });
        const lum = (value) => {
          const [r, g, b] = value.match(/\d+/g).slice(0, 3).map((v) => {
            const c = Number(v) / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const ratio = (a, b) => {
          const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
          return (hi + 0.05) / (lo + 0.05);
        };
        const fillRatio = ratio(button.bg, button.sheetBg);
        if (outlined) {
          assert.ok(fillRatio < 3, `#${plate} button fill is below 3:1 (${fillRatio})`);
          assert.equal(button.borderStyle, 'solid', `#${plate} button has a solid outline`);
          assert.equal(button.borderWidth, '2px', `#${plate} button outline is 2px`);
          assert.notEqual(button.borderColor, button.bg, `#${plate} button outline differs from its fill`);
          assert.equal(button.borderColor, button.color, `#${plate} button outline matches its label`);
        } else {
          assert.ok(fillRatio >= 3, `#${plate} button fill is at least 3:1 (${fillRatio})`);
          assert.equal(button.borderColor, 'rgba(0, 0, 0, 0)', `#${plate} button outline stays transparent`);
        }
      });
    }
  });

  it('keeps overlapping artwork shapes distinct with palette-only outlines when accent and ink match', async () => {
    const cases = [
      { plate: 1, surface: 'rgb(217, 102, 41)', surfaceHex: '#d96629' },
      { plate: 3, surface: 'rgb(255, 239, 174)', surfaceHex: '#ffefae' },
      { plate: 131, surface: 'rgb(0, 147, 155)', surfaceHex: '#00939b' },
    ];
    for (const { plate, surface, surfaceHex } of cases) {
      await withPage({ path: `#plate=${plate}&mode=light` }, async (page) => {
        await page.waitForSelector('dialog[open]');
        await settle(200);
        await selectPaletteSection(page, 'Preview');
        await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
        await settle(200);
        const art = await page.$eval('dialog section[aria-label="Proof Room"]', (root) => {
          const group = root.querySelector('[data-art-shapes]');
          const shapes = [...group.children].map((el) => ({
            tag: el.tagName.toLowerCase(),
            fill: el.getAttribute('fill'),
            stroke: el.getAttribute('stroke'),
            strokeWidth: el.getAttribute('stroke-width'),
          }));
          return {
            outlined: group.hasAttribute('data-art-outlined'),
            panelFill: root.querySelector('[data-art-panel]').style.backgroundColor.toLowerCase(),
            shapes,
          };
        });
        assert.equal(art.outlined, true, `#${plate} marks shared-colour artwork as outlined`);
        assert.equal(art.panelFill, surface, `#${plate} outlines use the palette surface colour`);
        for (const [index, shape] of art.shapes.entries()) {
          if (index < 4) {
            assert.equal(shape.stroke?.toLowerCase(), surfaceHex, `#${plate} shape ${index} has a palette outline`);
            assert.equal(shape.strokeWidth, '5', `#${plate} shape ${index} outline is visible`);
            assert.ok(shape.fill && shape.fill.toLowerCase() !== surfaceHex, `#${plate} shape ${index} keeps its palette fill`);
          } else if (shape.tag === 'circle') {
            assert.equal(shape.stroke?.toLowerCase(), surfaceHex, `#${plate} ring switches to the palette outline colour`);
          }
        }
      });
    }
  });

  it('leaves four-colour artwork with distinct accent and ink unchanged', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(200);
      const art = await page.$eval('dialog section[aria-label="Proof Room"]', (root) => {
        const group = root.querySelector('[data-art-shapes]');
        return {
          outlined: group.hasAttribute('data-art-outlined'),
          shapes: [...group.children].map((el) => ({
            tag: el.tagName.toLowerCase(),
            fill: el.getAttribute('fill'),
            stroke: el.getAttribute('stroke'),
          })),
        };
      });
      assert.equal(art.outlined, false, '#241 keeps its current artwork treatment');
      assert.deepEqual(
        art.shapes.slice(0, 4).map(({ fill, stroke }) => ({ fill: fill?.toLowerCase(), stroke })),
        [
          { fill: '#c5a56e', stroke: null },
          { fill: '#ffefae', stroke: null },
          { fill: '#c5a56e', stroke: null },
          { fill: '#ffefae', stroke: null },
        ],
      );
      assert.equal(art.shapes[4].stroke?.toLowerCase(), '#ffefae');
    }));

  it('uses a compact two-by-two action grid and hides the proof subline below 640px only', async () => {
    for (const width of [390, 1440]) {
      await withPage({ width, height: 900, path: '#plate=1&mode=light' }, async (page) => {
        await page.setViewport({ width, height: 900, hasTouch: width < 640, isMobile: width < 640 });
        await page.waitForSelector('dialog[open]');
        await settle(200);
        await selectPaletteSection(page, 'Preview');
        await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
        await settle(200);
        const layout = await page.$eval('dialog', (dialog) => {
          const labels = ['Save', 'Copy share link', 'Export tokens', 'Lock & tweak in Builder'];
          const buttons = labels.map((label) =>
            [...dialog.querySelectorAll('button')].find((button) => button.textContent.trim() === label),
          );
          const wrapper = buttons[0].parentElement;
          const subline = [...dialog.querySelectorAll('section[aria-label="Proof Room"] p')].find((p) =>
            p.textContent.startsWith('See this palette'),
          );
          return {
            display: getComputedStyle(wrapper).display,
            gridColumns: getComputedStyle(wrapper).gridTemplateColumns.split(' ').filter(Boolean).length,
            gap: parseFloat(getComputedStyle(wrapper).rowGap),
            rects: buttons.map((button) => {
              const r = button.getBoundingClientRect();
              return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
            }),
            sublineDisplay: subline ? getComputedStyle(subline).display : null,
            overflow: document.documentElement.scrollWidth - window.innerWidth,
          };
        });
        assert.ok(layout.overflow <= 1, `no sideways overflow at ${width}px`);
        if (width < 640) {
          assert.equal(layout.display, 'grid', 'the action wrapper is a grid below 640px');
          assert.equal(layout.gridColumns, 2, 'the action grid has two columns');
          assert.ok(layout.gap <= 4, `the action grid is compact (${layout.gap}px gap)`);
          const [first, second, third, fourth] = layout.rects;
          assert.ok(Math.abs(first.top - second.top) <= 1, 'the first two actions share the top row');
          assert.ok(Math.abs(third.top - fourth.top) <= 1, 'the last two actions share the second row');
          assert.ok(third.top >= first.bottom, 'the second row sits below the first');
          assert.ok(Math.abs(first.left - third.left) <= 1, 'the first column aligns');
          assert.ok(Math.abs(second.left - fourth.left) <= 1, 'the second column aligns');
          assert.ok(second.left >= first.right, 'the two columns sit side by side');
          assert.equal(layout.sublineDisplay, 'none', 'the Proof Room subline is hidden below 640px');
        } else {
          assert.equal(layout.display, 'contents', 'the action wrapper leaves the desktop flex row unchanged');
          assert.notEqual(layout.sublineDisplay, 'none', 'the Proof Room subline shows on desktop');
        }
      });
    }
  });

  it('frames the art panel when surface equals background and adds press-proof ink details', () =>
    withPage({ path: '#plate=3&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(200);
      const proof = await page.$eval('dialog section[aria-label="Proof Room"]', (root) => {
        const panel = root.querySelector('[data-art-panel]');
        const ps = getComputedStyle(panel);
        const heading = panel.closest('[data-proof]').querySelector('h4');
        const art = panel.getBoundingClientRect();
        const text = heading.getBoundingClientRect();
        return {
          borderStyle: ps.borderTopStyle,
          borderWidth: parseFloat(ps.borderTopWidth),
          border: ps.borderTopColor,
          fill: ps.backgroundColor,
          marks: root.querySelectorAll('[data-proof] [data-registration-mark]').length,
          shapes: root.querySelectorAll('[data-art-shapes] > *').length,
          overlap: !(art.right <= text.left || art.left >= text.right || art.bottom <= text.top || art.top >= text.bottom),
        };
      });
      assert.equal(proof.borderStyle, 'solid');
      assert.ok(proof.borderWidth >= 2, 'the art panel has a solid frame');
      assert.notEqual(proof.border, proof.fill, 'the frame differs from the panel fill');
      assert.ok(proof.marks >= 2, 'registration marks are drawn');
      assert.ok(proof.shapes >= 4, 'the artwork is overlapping ink shapes');
      assert.equal(proof.overlap, false, 'artwork stays clear of the headline');
    }));

  it('lists every palette ink with its name and hex on the sheet edge across 2, 3 and 4 colours', async () => {
    const cases = [
      [1, [['English Red', '#d96629'], ['Cerulian Blue', '#0093a5']]],
      [3, [['Raw Sienna', '#bb7125'], ['Pale Lemon Yellow', '#ffefae']]],
      [131, [['Raw Sienna', '#bb7125'], ['English Red', '#d96629'], ['Peacock Blue', '#00939b']]],
      [241, [['Red Orange', '#dd4027'], ['Pale Lemon Yellow', '#ffefae'], ['Isabella Color', '#c5a56e'], ['Dark Medici Blue', '#547076']]],
    ];
    for (const [plate, colors] of cases) {
      await withPage({ path: `#plate=${plate}&mode=light` }, async (page) => {
        await page.waitForSelector('dialog[open]');
        await settle(200);
        await selectPaletteSection(page, 'Preview');
        await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
        await settle(200);
        const strip = await page.$eval('[data-ink-strip]', (el) => ({
          text: el.textContent,
          count: el.querySelectorAll('li').length,
        }));
        assert.equal(strip.count, colors.length, `#${plate} shows one strip entry per palette ink`);
        for (const [name, hex] of colors) {
          assert.ok(strip.text.includes(name) && strip.text.includes(hex), `#${plate} strip names ${name} ${hex}`);
        }
      });
    }
  });

  it('edits the headline, shows the count, and keeps the draft across sections', () =>
    withPage({ path: '#plate=139&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(200);
      const text = () => page.$eval('dialog section[aria-label="Proof Room"]', (root) => root.textContent);
      assert.match(await text(), /Print worth keeping\./);
      await typeInto(page, 'dialog input[aria-describedby]', 'Autumn press fair');
      await settle(100);
      assert.match(await text(), /Autumn press fair/);
      assert.match(await text(), /17\/40/);
      await selectPaletteSection(page, 'Readability');
      await selectPaletteSection(page, 'Preview');
      assert.match(await text(), /Autumn press fair/);
    }));

  it('switches text colour between Readable and Palette only', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(200);
      assert.ok(await page.$('dialog [role="group"][aria-label="Text colour"]'), 'the text colour choice is shown when the palette fails');
      await pressButton(page, 'Palette only', { within: 'dialog' });
      await settle(100);
      assert.match(await page.$eval('dialog section[aria-label="Proof Room"] [role="status"]', (el) => el.textContent), /Hard to read\./);
      await pressButton(page, 'Readable', { within: 'dialog' });
      await settle(100);
      assert.match(await page.$eval('dialog section[aria-label="Proof Room"] [role="status"]', (el) => el.textContent), /Readable\./);
    }));

  it('applies Shuffle and Reset colours to the export for the active mode only', () =>
    withPage({ path: '#plate=139&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(200);
      await pressButton(page, 'Export tokens', { within: 'dialog' });
      const before = await page.$eval('dialog pre code', (code) => code.textContent);
      await selectPaletteSection(page, 'Preview');
      await pressButton(page, 'Shuffle colours', { within: 'dialog' });
      await selectPaletteSection(page, 'Export');
      const after = await page.$eval('dialog pre code', (code) => code.textContent);
      assert.notDeepEqual(after, before, 'shuffling roles changes the exported light tokens');
      await selectPaletteSection(page, 'Preview');
      await pressButton(page, 'Reset colours', { within: 'dialog' });
      await selectPaletteSection(page, 'Export');
      const restored = await page.$eval('dialog pre code', (code) => code.textContent);
      assert.deepEqual(restored, before, 'resetting roles restores the exported light tokens');
    }));

  it('stays on one column with no sideways scroll at 320px', () =>
    withPage({ width: 320, height: 844, path: '#plate=139&mode=light' }, async (page) => {
      await page.setViewport({ width: 320, height: 844, hasTouch: true, isMobile: true });
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(200);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth <= 1), 'no page overflow at 320px');
      const dialog = await page.$eval('dialog', (d) => ({ sw: d.scrollWidth, cw: d.clientWidth }));
      assert.ok(dialog.sw <= dialog.cw + 1, 'no dialog sideways overflow');
      const detailsOpen = await page.evaluate(() => document.querySelector('dialog details')?.open === true);
      assert.equal(detailsOpen, false, 'Adjust colours is collapsed');
    }));

  it('has no sideways scroll and keeps artwork off text at 320px across 2, 3 and 4 colours in both themes', async () => {
    for (const plate of [1, 3, 131, 241]) {
      for (const mode of ['light', 'dark']) {
        await withPage({ width: 320, height: 844, path: `#plate=${plate}&mode=${mode}` }, async (page) => {
          await page.setViewport({ width: 320, height: 844, hasTouch: true, isMobile: true });
          await page.waitForSelector('dialog[open]');
          await settle(150);
          await selectPaletteSection(page, 'Preview');
          await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
          await settle(150);
          const layout = await page.evaluate(() => {
            const dialog = document.querySelector('dialog');
            const room = dialog.querySelector('section[aria-label="Proof Room"]');
            const proof = room.querySelector('[data-proof]');
            const art = room.querySelector('[data-art-panel]').getBoundingClientRect();
            const texts = [...proof.querySelectorAll('header, footer, h4, p, [data-primary-action]')].map((el) => el.getBoundingClientRect());
            const overlap = texts.some((r) => !(art.right <= r.left || art.left >= r.right || art.bottom <= r.top || art.top >= r.bottom));
            return {
              doc: document.documentElement.scrollWidth - window.innerWidth,
              dialog: dialog.scrollWidth - dialog.clientWidth,
              detailsOpen: room.querySelector('details')?.open === true,
              overlap,
              stripItems: room.querySelectorAll('[data-ink-strip] li').length,
              marks: room.querySelectorAll('[data-registration-mark]').length,
            };
          });
          assert.ok(layout.doc <= 1, `no page overflow for #${plate} ${mode}`);
          assert.ok(layout.dialog <= 1, `no dialog overflow for #${plate} ${mode}`);
          assert.equal(layout.detailsOpen, false, `Adjust colours stays collapsed for #${plate} ${mode}`);
          assert.equal(layout.overlap, false, `art stays clear of text for #${plate} ${mode}`);
          assert.ok(layout.stripItems > 0 && layout.marks >= 2, `strip and marks survive at 320px for #${plate} ${mode}`);
        });
      }
    }
  });

  it('switches between website and poster with one scene group and a draft kept for each scene', () =>
    withPage({ path: '#plate=139&mode=light' }, async (page) => {
      await openProofRoom(page);
      const room = 'dialog section[aria-label="Proof Room"]';
      const sceneButtons = await page.$$eval('dialog [role="group"][aria-label="Proof scene"] button', (buttons) =>
        buttons.map((button) => ({
          text: button.textContent.trim(),
          type: button.getAttribute('type'),
          pressed: button.getAttribute('aria-pressed'),
        })),
      );
      assert.deepEqual(sceneButtons, [
        { text: 'Website', type: 'button', pressed: 'true' },
        { text: 'Poster', type: 'button', pressed: 'false' },
      ]);

      const state = () =>
        page.$eval(room, (root) => {
          const input = root.querySelector('input[aria-describedby]');
          return {
            proof: root.querySelector('[data-proof]')?.getAttribute('data-proof'),
            input: input.value,
            placeholder: input.placeholder,
            count: [...root.querySelectorAll('span')].find((span) => /^\d+\/40$/.test(span.textContent))?.textContent,
            heading: root.querySelector('[data-proof] h4')?.textContent,
            status: root.querySelector('[role="status"]')?.textContent,
            pressed: [...root.querySelectorAll('[role="group"][aria-label="Proof scene"] button')].map(
              (button) => `${button.textContent.trim()}:${button.getAttribute('aria-pressed')}`,
            ),
          };
        });

      assert.deepEqual(await state(), {
        proof: 'website',
        input: '',
        placeholder: 'Print worth keeping.',
        count: '0/40',
        heading: 'Print worth keeping.',
        status: 'Website scene. Readable. All 4 text areas pass AA. Lowest contrast 9.8:1.',
        pressed: ['Website:true', 'Poster:false'],
      });

      await typeInto(page, 'dialog input[aria-describedby]', 'Autumn press fair');
      await settle(100);
      assert.equal((await state()).heading, 'Autumn press fair');
      assert.equal((await state()).count, '17/40');
      assert.equal(
        (await state()).status,
        'Website scene. Readable. All 4 text areas pass AA. Lowest contrast 9.8:1.',
        'typing a headline does not announce a new proof result',
      );

      await selectProofScene(page, 'Poster');
      assert.deepEqual(await state(), {
        proof: 'poster',
        input: '',
        placeholder: 'The Paper Fair',
        count: '0/40',
        heading: 'The Paper Fair',
        status: 'Poster scene. Readable. All 4 text areas pass AA. Lowest contrast 7.9:1.',
        pressed: ['Website:false', 'Poster:true'],
      });

      await typeInto(page, 'dialog input[aria-describedby]', '   ');
      await settle(100);
      assert.equal((await state()).heading, 'The Paper Fair', 'a whitespace draft shows the poster sample');
      assert.equal((await state()).count, '3/40');

      await typeInto(page, 'dialog input[aria-describedby]', 'Winter zine swap');
      await settle(100);
      assert.equal((await state()).heading, 'Winter zine swap');

      await selectPaletteSection(page, 'Readability');
      await selectPaletteSection(page, 'Preview');
      assert.equal((await state()).proof, 'poster', 'the active scene survives a section change');
      assert.equal((await state()).input, 'Winter zine swap');

      await pressButton(page, 'Shuffle colours', { within: 'dialog' });
      assert.equal((await state()).input, 'Winter zine swap', 'the draft survives a role change');

      await selectProofScene(page, 'Website');
      assert.equal((await state()).input, 'Autumn press fair');
      assert.equal((await state()).heading, 'Autumn press fair');
      await selectProofScene(page, 'Poster');
      assert.equal((await state()).input, 'Winter zine swap');
      assert.equal((await state()).heading, 'Winter zine swap');

      await page.click('dialog button[aria-label="Close palette"]');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });
      await page.click('article[data-combo-id="139"] ::-p-text(Open palette)');
      await openProofRoom(page);
      assert.deepEqual(
        await state(),
        {
          proof: 'website',
          input: '',
          placeholder: 'Print worth keeping.',
          count: '0/40',
          heading: 'Print worth keeping.',
          status: 'Website scene. Readable. All 4 text areas pass AA. Lowest contrast 9.8:1.',
          pressed: ['Website:true', 'Poster:false'],
        },
        'closing the palette discards both drafts and resets the scene',
      );
    }));

  it('counts whole emoji sequences in the headline and never splits them', () =>
    withPage({ path: '#plate=139&mode=light' }, async (page) => {
      await openProofRoom(page);
      await selectProofScene(page, 'Poster');
      const family = '👨‍👩‍👧‍👦';
      const setHeadline = (value) =>
        page.$eval(
          'dialog input[aria-describedby]',
          (input, next) => {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
            setter.call(input, next);
            input.dispatchEvent(new Event('input', { bubbles: true }));
          },
          value,
        );
      const state = () =>
        page.evaluate(() => {
          const room = document.querySelector('dialog section[aria-label="Proof Room"]');
          const input = room.querySelector('input[aria-describedby]');
          return {
            value: input.value,
            maxLength: input.getAttribute('maxlength'),
            count: [...room.querySelectorAll('span')].find((span) => /^\d+\/40$/.test(span.textContent))?.textContent,
            heading: room.querySelector('[data-proof] h4')?.textContent,
          };
        });
      const fits = `${'A'.repeat(39)}${family}`;
      await setHeadline(fits + 'tail');
      await settle(100);
      assert.deepEqual(await state(), {
        value: fits,
        maxLength: null,
        count: '40/40',
        heading: fits,
      });
      const emoji = family.repeat(40);
      await setHeadline(emoji + '🇬🇧');
      await settle(100);
      assert.deepEqual(await state(), {
        value: emoji,
        maxLength: null,
        count: '40/40',
        heading: emoji,
      });
    }));

  it('rescues 1 website text area for #241 but 2 on its poster, and Reset turns Readable back on', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await openProofRoom(page);
      const room = 'dialog section[aria-label="Proof Room"]';
      const status = () => page.$eval(`${room} [role="status"]`, (el) => el.textContent);
      const zone = (id) =>
        page.$eval(`${room} [data-zone="${id}"]`, (el) => {
          const style = getComputedStyle(el);
          return { background: style.backgroundColor, color: style.color };
        });

      assert.equal(
        await status(),
        'Website scene. Readable. 1 of 4 text areas uses studio black (not Wada colours) because the palette\'s own colours only reach 2.2:1. Lowest contrast 4.6:1.',
      );
      assert.deepEqual(
        await page.$eval(`${room} [data-primary-action]`, (el) => {
          const style = getComputedStyle(el);
          return { background: style.backgroundColor, color: style.color };
        }),
        { background: 'rgb(197, 165, 110)', color: 'rgb(0, 0, 0)' },
      );

      await selectProofScene(page, 'Poster');
      assert.equal(
        await status(),
        'Poster scene. Readable. 2 of 4 text areas use studio black (not Wada colours) because the palette\'s own colours only reach 1.2:1. Lowest contrast 4.6:1.',
      );
      assert.deepEqual(await zone('dates'), { background: 'rgb(255, 239, 174)', color: 'rgb(84, 112, 118)' });
      assert.deepEqual(await zone('headline'), { background: 'rgb(255, 239, 174)', color: 'rgb(84, 112, 118)' });
      assert.deepEqual(await zone('info'), { background: 'rgb(221, 64, 39)', color: 'rgb(0, 0, 0)' });
      assert.deepEqual(await zone('stamp'), { background: 'rgb(197, 165, 110)', color: 'rgb(0, 0, 0)' });

      await pressButton(page, 'Palette only', { within: 'dialog' });
      assert.equal(
        await status(),
        'Poster scene. Hard to read. 2 of 4 text areas are too faint for AA. Lowest contrast 1.2:1. Choose Readable to add studio black or white where needed.',
      );
      assert.deepEqual(await zone('info'), { background: 'rgb(221, 64, 39)', color: 'rgb(84, 112, 118)' });
      assert.deepEqual(await zone('stamp'), { background: 'rgb(197, 165, 110)', color: 'rgb(84, 112, 118)' });
      assert.equal(
        await page.$eval(`${room} p.font-mono`, (el) => el.textContent.trim()),
        'Inks: Wada colours only',
      );

      await pressButton(page, 'Shuffle colours', { within: 'dialog' });
      await pressButton(page, 'Reset colours', { within: 'dialog' });
      await settle(150);
      assert.equal(
        await status(),
        'Poster scene. Readable. 2 of 4 text areas use studio black (not Wada colours) because the palette\'s own colours only reach 1.2:1. Lowest contrast 4.6:1.',
        'Reset clears the overrides and turns Readable back on without leaving the poster',
      );
      assert.deepEqual(await zone('info'), { background: 'rgb(221, 64, 39)', color: 'rgb(0, 0, 0)' });
      assert.equal(
        await page.$eval(`${room} [aria-label="Proof scene"] button[aria-pressed="true"]`, (el) => el.textContent.trim()),
        'Poster',
      );
    }));

  it('gives the poster its own portrait composition with distinct artwork for 2, 3 and 4 colour palettes', async () => {
    const cases = [
      { plate: 1, colours: 2, variant: 'two' },
      { plate: 139, colours: 3, variant: 'three' },
      { plate: 241, colours: 4, variant: 'four' },
    ];
    const signatures = [];
    for (const { plate, colours, variant } of cases) {
      await withPage({ path: `#plate=${plate}&mode=light` }, async (page) => {
        await openProofRoom(page);
        await selectProofScene(page, 'Poster');
        const poster = await page.evaluate(() => {
          const room = document.querySelector('dialog section[aria-label="Proof Room"]');
          const proof = room.querySelector('[data-proof="poster"]');
          const rect = (el) => {
            const r = el.getBoundingClientRect();
            return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
          };
          const art = proof.querySelector('[data-poster-art]');
          const svg = art.querySelector('svg');
          const desk = proof.parentElement.parentElement;
          const wrapper = proof.parentElement;
          const headlineEl = proof.querySelector('[data-zone="headline"]');
          const stampEl = proof.querySelector('[data-zone="stamp"]');
          const styleOf = (el) => {
            const s = getComputedStyle(el);
            return { background: s.backgroundColor, color: s.color };
          };
          return {
            width: rect(proof).width,
            height: rect(proof).height,
            centered: Math.abs(rect(proof).left - rect(desk).left - (rect(desk).right - rect(proof).right)),
            deskInside: rect(proof).left >= rect(desk).left && rect(proof).right <= rect(desk).right,
            variant: art.getAttribute('data-art-variant'),
            shapes: [...art.querySelectorAll('[data-art-shapes] > *')].map((shape) => shape.outerHTML),
            marks: proof.querySelectorAll('[data-registration-mark]').length,
            cropMarks: [...wrapper.querySelectorAll(':scope > span[aria-hidden="true"]')].map((mark) => rect(mark))
              .filter((mark) => mark.width > 0 && mark.height > 0).length,
            frame: { border: getComputedStyle(proof).borderTopWidth, shadow: getComputedStyle(proof).boxShadow },
            headlineLines: headlineEl.innerText.split('\n').map((line) => line.trim()).filter(Boolean),
            stampWords: [...stampEl.children].map((word) => word.textContent),
            stampGap: parseFloat(getComputedStyle(stampEl).columnGap),
            zones: {
              dates: { text: proof.querySelector('[data-zone="dates"]').textContent, ...styleOf(proof.querySelector('[data-zone="dates"]')) },
              headline: { text: headlineEl.textContent, ...styleOf(headlineEl) },
              info: { text: proof.querySelector('[data-zone="info"]').textContent, ...styleOf(proof.querySelector('[data-zone="info"]')) },
              stamp: { text: stampEl.textContent, ...styleOf(stampEl) },
            },
            rects: {
              dates: rect(proof.querySelector('[data-zone="dates"]')),
              artwork: rect(svg),
              headline: rect(proof.querySelector('[data-zone="headline"]')),
              info: rect(proof.querySelector('[data-zone="info"]')),
              strip: rect(proof.querySelector('[data-ink-strip]')),
            },
            strip: [...proof.querySelectorAll('[data-ink-strip] li')].map((item) => item.textContent.trim()),
            copy: proof.textContent,
          };
        });

        assert.ok(poster.height > poster.width, `#${plate} poster is a portrait sheet`);
        assert.ok(poster.width >= 370 && poster.width <= 388, `#${plate} poster is larger at 1440 (got ${poster.width})`);
        assert.ok(Math.abs(poster.centered) <= 2, `#${plate} poster is centred in its proofing table`);
        assert.equal(poster.deskInside, true);
        assert.equal(poster.variant, variant, `#${plate} uses the ${variant}-colour artwork`);
        assert.equal(poster.shapes.length >= 4, true);
        assert.equal(poster.marks >= 2, true, `#${plate} poster has registration marks`);
        assert.equal(poster.cropMarks, 4, '#${plate} proofing table keeps the four crop marks');
        assert.equal(poster.frame.border, '2px');
        assert.notEqual(poster.frame.shadow, 'none');

        for (const key of ['dates', 'headline', 'info', 'stamp']) {
          assert.ok(poster.zones[key].background !== 'rgba(0, 0, 0, 0)', `${key} sits on a solid fill for #${plate}`);
          assert.ok(poster.zones[key].text.trim().length > 0);
        }
        assert.match(poster.zones.dates.text, /14 to 16 Nov 2026/);
        assert.match(poster.zones.dates.text, /Old Market Hall, 20 River Street/);
        assert.match(poster.zones.headline.text, /^The Paper Fair$/);
        assert.deepEqual(poster.headlineLines, ['The', 'Paper Fair'], 'the default headline is balanced across two lines');
        assert.match(poster.zones.info.text, /Three days of presses, paper and type\./);
        assert.match(poster.zones.info.text, /Talks, demonstrations and a Saturday print swap\./);
        assert.equal(poster.zones.stamp.text, 'Free entry');
        assert.deepEqual(poster.stampWords, ['Free', 'entry'], 'the stamp splits Free and entry into separate words');
        assert.ok(poster.stampGap >= 4, `the stamp keeps a visible gap between its words (got ${poster.stampGap}px)`);

        const r = poster.rects;
        assert.ok(r.dates.bottom <= r.artwork.top + 1, 'dates sit above the arch');
        assert.ok(r.artwork.bottom <= r.headline.top + 1, 'artwork sits above the headline');
        assert.ok(r.headline.bottom <= r.info.top + 1, 'headline sits above the info panel');
        assert.ok(r.info.bottom <= r.strip.top + 1, 'ink strip follows the info panel');
        assert.ok(
          r.artwork.right <= r.dates.left || r.artwork.left >= r.dates.right ||
            r.artwork.bottom <= r.dates.top || r.artwork.top >= r.dates.bottom,
        );
        for (const id of ['headline', 'info']) {
          const zone = r[id];
          assert.ok(
            r.artwork.right <= zone.left || r.artwork.left >= zone.right ||
              r.artwork.bottom <= zone.top || r.artwork.top >= zone.bottom,
            `artwork stays clear of the ${id} text for #${plate}`,
          );
        }

        assert.equal(poster.strip.length, colours, `#${plate} ink strip lists every palette colour`);
        for (const item of poster.strip) assert.match(item, /#[0-9a-f]{6}/i);
        signatures.push(JSON.stringify(poster.shapes));
      });
    }
    assert.equal(new Set(signatures).size, 3, 'the 2, 3 and 4 colour palettes each get different artwork');
  });

  it('shows the whole poster, its controls and result side by side at 1440x900', async () => {
    for (const plate of [1, 139, 241]) {
      for (const mode of ['light', 'dark']) {
        await withPage({ width: 1440, height: 900, path: `#plate=${plate}&mode=${mode}` }, async (page) => {
          await openProofRoom(page);
          await selectProofScene(page, 'Poster');
          const layout = await page.evaluate(() => {
            const dialog = document.querySelector('dialog');
            const room = dialog.querySelector('section[aria-label="Proof Room"]');
            const rect = (el) => {
              const r = el.getBoundingClientRect();
              return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
            };
            const input = room.querySelector('input[aria-describedby]');
            const helperId = input.getAttribute('aria-describedby').split(' ')[0];
            const helper = room.querySelector(`[id="${CSS.escape(helperId)}"]`);
            const slipHeading = [...room.querySelectorAll('h4')].find((heading) => heading.textContent.trim() === 'Proof slip');
            const slip = slipHeading.parentElement.parentElement.parentElement;
            return {
              scrollTop: dialog.scrollTop,
              overflowX: dialog.scrollWidth - dialog.clientWidth,
              overflowY: dialog.scrollHeight - dialog.clientHeight,
              pageOverflowX: document.documentElement.scrollWidth - window.innerWidth,
              dialog: rect(dialog),
              input: rect(input),
              helper: { ...rect(helper), position: getComputedStyle(helper).position },
              scene: rect(room.querySelector('[role="group"][aria-label="Proof scene"]')),
              sheet: rect(room.querySelector('[data-proof="poster"]')),
              slip: rect(slip),
              status: rect(room.querySelector('[role="status"]')),
              toggle: [...room.querySelectorAll('[role="group"][aria-label="Text colour"] button')].map(rect),
            };
          });
          assert.equal(layout.scrollTop, 0, `no scrolling needed to see the poster for #${plate} ${mode}`);
          assert.ok(layout.overflowX <= 1 && layout.pageOverflowX <= 1);
          assert.ok(layout.overflowY <= 1, `the poster room fits without scrolling for #${plate} ${mode} (overflow ${layout.overflowY})`);
          assert.ok(layout.helper.width > 50 && layout.helper.position !== 'absolute', 'the full headline helper shows from 640px up');
          assert.ok(layout.sheet.left >= layout.dialog.left && layout.sheet.right <= layout.dialog.right);
          assert.ok(
            layout.sheet.top >= layout.dialog.top && layout.sheet.bottom <= layout.dialog.bottom,
            `whole portrait sheet visible for #${plate} ${mode}`,
          );
          assert.ok(layout.sheet.height > layout.sheet.width && layout.sheet.width >= 360, `poster is larger at 1440 for #${plate} ${mode}`);
          for (const [name, panel] of [['headline', layout.input], ['scene switch', layout.scene], ['proof slip', layout.slip]]) {
            assert.ok(panel.left >= layout.sheet.right + 8, `${name} sits beside the poster on its right for #${plate} ${mode}`);
            assert.ok(
              panel.left >= layout.dialog.left && panel.right <= layout.dialog.right &&
                panel.top >= layout.dialog.top && panel.bottom <= layout.dialog.bottom,
              `${name} is fully visible beside the poster for #${plate} ${mode}`,
            );
          }
          assert.ok(layout.scene.bottom <= layout.slip.top + 1, 'the proof slip sits below the scene switch');
          assert.ok(
            layout.status.left >= layout.slip.left && layout.status.right <= layout.slip.right + 1 &&
              layout.status.top >= layout.slip.top && layout.status.bottom <= layout.slip.bottom + 1,
            'the result sits inside the proof slip beside the poster',
          );
          if (plate === 241) {
            assert.equal(layout.toggle.length, 2);
            for (const button of layout.toggle) {
              assert.ok(
                button.left >= layout.dialog.left && button.right <= layout.dialog.right &&
                  button.top >= layout.dialog.top && button.bottom <= layout.dialog.bottom,
                'Readable and Palette only stay visible above the fold',
              );
            }
          }
        });
      }
    }
  });

  it('keeps the larger poster beside its controls from 1024px wide', () =>
    withPage({ width: 1024, height: 900, path: '#plate=139&mode=light' }, async (page) => {
      await openProofRoom(page);
      await selectProofScene(page, 'Poster');
      const layout = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        const room = dialog.querySelector('section[aria-label="Proof Room"]');
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
        };
        const input = room.querySelector('input[aria-describedby]');
        const helperId = input.getAttribute('aria-describedby').split(' ')[0];
        const slipHeading = [...room.querySelectorAll('h4')].find((heading) => heading.textContent.trim() === 'Proof slip');
        return {
          overflowX: dialog.scrollWidth - dialog.clientWidth,
          pageOverflowX: document.documentElement.scrollWidth - window.innerWidth,
          dialog: rect(dialog),
          input: rect(input),
          helper: rect(room.querySelector(`[id="${CSS.escape(helperId)}"]`)),
          scene: rect(room.querySelector('[role="group"][aria-label="Proof scene"]')),
          sheet: rect(room.querySelector('[data-proof="poster"]')),
          slip: rect(slipHeading.parentElement.parentElement.parentElement),
        };
      });
      assert.ok(layout.overflowX <= 1 && layout.pageOverflowX <= 1);
      assert.ok(layout.sheet.width >= 360 && layout.sheet.height > layout.sheet.width);
      assert.ok(layout.sheet.left >= layout.dialog.left && layout.sheet.right <= layout.dialog.right);
      for (const [name, panel] of [['headline', layout.input], ['scene switch', layout.scene], ['proof slip', layout.slip]]) {
        assert.ok(panel.left >= layout.sheet.right + 8, `${name} sits to the right of the poster at 1024px`);
        assert.ok(panel.right <= layout.dialog.right, `${name} stays inside the dialog at 1024px`);
      }
      assert.ok(layout.helper.width > 50, 'the headline helper is still visible at 1024px');
    }));

  it('wraps a long unbroken headline safely on the poster at 1440 and 320', async () => {
    const long = 'W'.repeat(40);
    for (const viewport of [{ width: 1440, height: 900 }, { width: 320, height: 844 }]) {
      await withPage({ width: viewport.width, height: viewport.height, path: '#plate=139&mode=light' }, async (page) => {
        if (viewport.width === 320) await page.setViewport({ width: 320, height: 844, hasTouch: true, isMobile: true });
        await openProofRoom(page);
        await selectProofScene(page, 'Poster');
        await typeInto(page, 'dialog input[aria-describedby]', long);
        await settle(150);
        const layout = await page.evaluate(() => {
          const dialog = document.querySelector('dialog');
          const room = dialog.querySelector('section[aria-label="Proof Room"]');
          const rect = (el) => {
            const r = el.getBoundingClientRect();
            return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
          };
          const proof = room.querySelector('[data-proof="poster"]');
          const heading = proof.querySelector('[data-zone="headline"]');
          const input = room.querySelector('input[aria-describedby]');
          return {
            value: input.value,
            count: [...room.querySelectorAll('span')].find((span) => /^\d+\/40$/.test(span.textContent))?.textContent,
            headingText: heading.textContent,
            headingLines: rect(heading).height / parseFloat(getComputedStyle(heading).lineHeight),
            headingOverflowX: heading.scrollWidth - heading.clientWidth,
            dialog: rect(dialog),
            input: rect(input),
            sheet: rect(proof),
            heading: rect(heading),
            info: rect(proof.querySelector('[data-zone="info"]')),
            dialogOverflowX: dialog.scrollWidth - dialog.clientWidth,
            pageOverflowX: document.documentElement.scrollWidth - window.innerWidth,
          };
        });
        assert.equal(layout.value, long);
        assert.equal(layout.count, '40/40');
        assert.equal(layout.headingText, long);
        assert.ok(layout.headingLines >= 2, `the long headline wraps onto several lines at ${viewport.width}px`);
        assert.ok(layout.headingOverflowX <= 1, `the long headline wraps instead of clipping at ${viewport.width}px`);
        assert.ok(layout.heading.left >= layout.sheet.left - 1 && layout.heading.right <= layout.sheet.right + 1);
        assert.ok(layout.heading.bottom <= layout.info.top + 1, 'the info panel follows the wrapped headline');
        assert.ok(layout.info.bottom <= layout.sheet.bottom + 1, 'the poster grows to keep the wrapped headline and info');
        assert.ok(layout.sheet.left >= layout.dialog.left && layout.sheet.right <= layout.dialog.right);
        assert.ok(layout.dialogOverflowX <= 1 && layout.pageOverflowX <= 1);
        if (viewport.width === 1440) {
          assert.ok(layout.input.left >= layout.sheet.right + 8, 'the headline card stays beside the taller poster');
        }
      });
    }
  });

  it('keeps the portrait poster readable with no sideways scroll at 320px in both themes', async () => {
    for (const plate of [1, 139, 241]) {
      for (const mode of ['light', 'dark']) {
        await withPage({ width: 320, height: 844, path: `#plate=${plate}&mode=${mode}` }, async (page) => {
          await page.setViewport({ width: 320, height: 844, hasTouch: true, isMobile: true });
          await openProofRoom(page);
          await selectProofScene(page, 'Poster');
          const layout = await page.evaluate(() => {
            const dialog = document.querySelector('dialog');
            const room = dialog.querySelector('section[aria-label="Proof Room"]');
            const rect = (el) => {
              const r = el.getBoundingClientRect();
              return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
            };
            const proof = room.querySelector('[data-proof="poster"]');
            const art = rect(proof.querySelector('[data-poster-art] svg'));
            const overlaps = (a, b) =>
              !(a.right <= b.left + 0.5 || a.left >= b.right - 0.5 || a.bottom <= b.top + 0.5 || a.top >= b.bottom - 0.5);
            const luminance = (rgb) => {
              const channels = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((value) => {
                const v = value / 255;
                return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
            };
            const zoneIds = ['dates', 'headline', 'info', 'stamp'];
            const zones = zoneIds.map((id) => {
              const el = proof.querySelector(`[data-zone="${id}"]`);
              const style = getComputedStyle(el);
              return {
                id,
                text: el.textContent.trim(),
                rect: rect(el),
                background: style.backgroundColor,
                contrast: (() => {
                  const a = luminance(style.backgroundColor);
                  const b = luminance(style.color);
                  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
                })(),
              };
            });
            const cleanZones = zones.filter((zone) => zone.id !== 'stamp');
            const input = room.querySelector('input[aria-describedby]');
            const helperId = input.getAttribute('aria-describedby').split(' ')[0];
            const helperEl = room.querySelector(`[id="${CSS.escape(helperId)}"]`);
            const helperStyle = getComputedStyle(helperEl);
            const sceneGroup = room.querySelector('[role="group"][aria-label="Proof scene"]');
            const sceneCard = sceneGroup.parentElement;
            const sceneLabel = sceneGroup.previousElementSibling;
            const sceneButtons = [...sceneGroup.querySelectorAll('button')].map(rect);
            const stampEl = proof.querySelector('[data-zone="stamp"]');
            const headlineEl = proof.querySelector('h4');
            return {
              docOverflowX: document.documentElement.scrollWidth - window.innerWidth,
              dialogOverflowX: dialog.scrollWidth - dialog.clientWidth,
              dialog: rect(dialog),
              detailsOpen: room.querySelector('details')?.open === true,
              sheet: rect(proof),
              heading: rect(headlineEl),
              headlineLines: headlineEl.innerText.split('\n').map((line) => line.trim()).filter(Boolean),
              zones,
              clearText: cleanZones.every((zone) => !overlaps(art, zone.rect)),
              zonesInside: cleanZones.every((zone) => zone.rect.left >= rect(proof).left - 1 && zone.rect.right <= rect(proof).right + 1),
              insideSheet: cleanZones.every((zone) => zone.rect.bottom <= rect(proof).bottom + 1),
              stripItems: proof.querySelectorAll('[data-ink-strip] li').length,
              marks: proof.querySelectorAll('[data-registration-mark]').length,
              sceneButtons,
              scene: rect(sceneGroup),
              sceneGroup: rect(sceneGroup),
              sceneCard: rect(sceneCard),
              sceneLabel: rect(sceneLabel),
              describedBy: input.getAttribute('aria-describedby'),
              helper: {
                id: helperId,
                text: helperEl.textContent.trim(),
                rect: rect(helperEl),
                position: helperStyle.position,
                overflow: helperStyle.overflow,
              },
              stampText: stampEl.textContent,
              stampWords: [...stampEl.children].map((word) => word.textContent),
              stampGap: parseFloat(getComputedStyle(stampEl).columnGap),
            };
          });
          assert.ok(layout.docOverflowX <= 1, `no page overflow for poster #${plate} ${mode}`);
          assert.ok(layout.dialogOverflowX <= 1, `no dialog overflow for poster #${plate} ${mode}`);
          assert.equal(layout.detailsOpen, false, `Adjust colours stays collapsed for poster #${plate} ${mode}`);
          assert.ok(layout.sheet.height > layout.sheet.width, 'poster stays portrait on a phone');
          assert.ok(layout.sheet.left >= layout.dialog.left && layout.sheet.right <= layout.dialog.right);
          assert.equal(layout.clearText, true, `artwork stays clear of dates, headline and info for #${plate} ${mode}`);
          assert.equal(layout.zonesInside, true, `text stays inside the poster for #${plate} ${mode}`);
          assert.equal(layout.insideSheet, true);
          for (const zone of layout.zones) {
            assert.ok(zone.contrast >= 4.5, `${zone.id} passes AA on #{plate} ${mode} (got ${zone.contrast.toFixed(2)}:1)`);
            assert.ok(zone.background !== 'rgba(0, 0, 0, 0)', `${zone.id} has a solid fill on #${plate} ${mode}`);
            assert.ok(zone.text.length > 0);
          }
          assert.ok(layout.stripItems > 0 && layout.marks >= 2);
          assert.deepEqual(layout.headlineLines, ['The', 'Paper Fair'], `default poster headline is balanced for #${plate} ${mode}`);
          assert.equal(layout.stampText, 'Free entry');
          assert.deepEqual(layout.stampWords, ['Free', 'entry']);
          assert.ok(layout.stampGap >= 4, `the stamp keeps a visible gap between its words at 320px (got ${layout.stampGap}px)`);
          assert.equal(layout.sceneButtons.length, 2);
          assert.ok(layout.scene.bottom <= layout.sheet.top + 1, 'scene switch sits above the poster on a phone');
          assert.ok(layout.sceneCard.bottom <= layout.sheet.top + 1);
          assert.ok(layout.sceneCard.height <= 52, `scene switch fits one compact row at 320px (got ${layout.sceneCard.height})`);
          const labelCenter = (layout.sceneLabel.top + layout.sceneLabel.bottom) / 2;
          const groupCenter = (layout.sceneGroup.top + layout.sceneGroup.bottom) / 2;
          assert.ok(Math.abs(labelCenter - groupCenter) <= 2, 'scene label and buttons share one row');
          assert.ok(layout.sceneLabel.right <= layout.sceneGroup.left + 1, 'scene label sits before the buttons on the same row');
          assert.ok(layout.sceneGroup.right <= layout.sceneCard.right && layout.sceneGroup.left >= layout.sceneCard.left);
          assert.ok(Math.abs(layout.sceneButtons[0].top - layout.sceneButtons[1].top) <= 1, 'Website and Poster buttons share one row');
          assert.ok(layout.sceneButtons[1].left >= layout.sceneButtons[0].right, 'Website and Poster buttons sit side by side');
          assert.ok(layout.describedBy.split(' ').includes(layout.helper.id), 'the hidden helper stays referenced by the headline input');
          assert.match(layout.helper.text, /^Up to 40 characters/);
          assert.equal(layout.helper.position, 'absolute', 'the headline helper is visually hidden below 640px');
          assert.ok(layout.helper.rect.width <= 1 && layout.helper.rect.height <= 1, 'the hidden helper takes no visual space at 320px');
          assert.equal(layout.helper.overflow, 'hidden');
          for (const button of layout.sceneButtons) {
            assert.ok(button.width > 20 && button.height > 20, 'scene buttons stay tappable at 320px');
            assert.ok(
              button.left >= layout.dialog.left && button.right <= layout.dialog.right &&
                button.top >= layout.dialog.top && button.bottom <= layout.dialog.bottom,
              'scene buttons stay inside the dialog at 320px',
            );
          }
          assert.ok(layout.heading.width > 0 && layout.heading.height > 0);
        });
      }
    }
  });

  it('opens the enlarged website proof in a centred native modal with focus on Close', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await openProofRoom(page);
      await pressButton(page, 'Enlarge', { within: 'dialog' });
      await page.waitForSelector('dialog[data-proof-dialog][open]');
      await settle(260);
      const view = await page.evaluate(() => {
        const outer = document.querySelector('dialog');
        const inner = outer.querySelector('dialog[data-proof-dialog]');
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
        };
        const scene = inner.querySelector('[data-proof="website"]');
        const sceneBox = scene.parentElement;
        const buttons = [...inner.querySelectorAll('button')].map((button) => button.textContent.trim());
        const outerStatus = outer.querySelector('section[aria-label="Proof Room"] [role="status"]');
        const resultParagraph = [...inner.querySelectorAll('p')].find((p) => /^(Website|Poster) scene\./.test(p.textContent));
        return {
          outerOpen: outer.open,
          innerOpen: inner.open,
          modal: inner.matches(':modal'),
          rect: rect(inner),
          innerWidth: document.body.clientWidth,
          innerHeight: window.innerHeight,
          title: inner.querySelector('h2').textContent.trim(),
          activeInInner: inner.contains(document.activeElement),
          activeText: document.activeElement?.textContent?.trim() ?? '',
          sceneExists: Boolean(scene),
          sceneWidth: rect(scene).width,
          innerClientWidth: inner.clientWidth,
          sceneMaxHeight: parseFloat(getComputedStyle(sceneBox).maxHeight),
          sceneOverflowY: getComputedStyle(sceneBox).overflowY,
          hasInput: Boolean(inner.querySelector('input, textarea, select')),
          hasSceneSwitch: Boolean(inner.querySelector('[role="group"][aria-label="Proof scene"]')),
          hasTextChoice: Boolean(inner.querySelector('[role="group"][aria-label="Text colour"]')),
          buttons,
          inks: [...inner.querySelectorAll('p')].find((p) => p.textContent.startsWith('Inks:'))?.textContent ?? '',
          outerInks: [...outer.querySelectorAll('p')].find((p) => p.textContent.startsWith('Inks:'))?.textContent ?? '',
          result: resultParagraph?.textContent ?? '',
          outerResult: outerStatus?.textContent ?? '',
        };
      });
      assert.equal(view.outerOpen, true);
      assert.equal(view.innerOpen, true);
      assert.equal(view.modal, true, 'the enlarged view is a native modal in the top layer');
      assert.equal(view.title, 'Website hero');
      assert.equal(view.activeInInner, true, 'focus moves into the enlarged view');
      assert.equal(view.activeText, 'Close', 'focus lands on Close');
      assert.ok(
        Math.abs((view.rect.left + view.rect.right) / 2 - view.innerWidth / 2) <= 1 &&
          Math.abs((view.rect.top + view.rect.bottom) / 2 - view.innerHeight / 2) <= 1,
        `the enlarged view is centred (${JSON.stringify(view.rect)})`,
      );
      assert.equal(view.sceneExists, true);
      assert.ok(view.sceneWidth >= view.innerClientWidth - 4, 'the website scene fills the modal width');
      assert.ok(view.sceneMaxHeight <= view.innerHeight * 0.78 + 1, 'the scene is capped at 78dvh');
      assert.equal(view.sceneOverflowY, 'auto', 'the scene scrolls inside its own area');
      assert.equal(view.hasInput, false, 'the enlarged view has no editing controls');
      assert.equal(view.hasSceneSwitch, false);
      assert.equal(view.hasTextChoice, false, 'the text-colour toggle is left out of the enlarged view');
      for (const label of ['Shuffle colours', 'Reset colours', 'Readable', 'Palette only', 'Website', 'Poster']) {
        assert.ok(!view.buttons.includes(label), `no ${label} button inside the enlarged view`);
      }
      assert.ok(view.buttons.includes('Close'));
      assert.equal(view.inks, view.outerInks, 'the proof slip ink line matches');
      assert.equal(view.result, view.outerResult, 'the proof result matches the palette view');
      assert.match(view.result, /Readable\. 1 of 4 text areas uses studio black/);
    }));

  it('enlarges the poster under its own title with the poster result and no text toggle', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await openProofRoom(page);
      await selectProofScene(page, 'Poster');
      await pressButton(page, 'Enlarge', { within: 'dialog' });
      await page.waitForSelector('dialog[data-proof-dialog][open]');
      await settle(260);
      const view = await page.evaluate(() => {
        const outer = document.querySelector('dialog');
        const inner = outer.querySelector('dialog[data-proof-dialog]');
        const sheet = inner.querySelector('[data-proof="poster"]');
        const r = sheet.getBoundingClientRect();
        const outerStatus = outer.querySelector('section[aria-label="Proof Room"] [role="status"]');
        const resultParagraph = [...inner.querySelectorAll('p')].find((p) => /^Poster scene\./.test(p.textContent));
        return {
          title: inner.querySelector('h2').textContent.trim(),
          hasPoster: Boolean(sheet),
          hasWebsite: Boolean(inner.querySelector('[data-proof="website"]')),
          width: r.width,
          height: r.height,
          result: resultParagraph?.textContent ?? '',
          outerResult: outerStatus?.textContent ?? '',
          hasTextChoice: Boolean(inner.querySelector('[role="group"][aria-label="Text colour"]')),
          activeText: document.activeElement?.textContent?.trim() ?? '',
        };
      });
      assert.equal(view.title, 'Editorial poster');
      assert.equal(view.hasPoster, true);
      assert.equal(view.hasWebsite, false);
      assert.ok(view.height > view.width, 'the poster stays portrait when enlarged');
      assert.equal(view.hasTextChoice, false);
      assert.equal(view.activeText, 'Close');
      assert.equal(view.result, view.outerResult);
      assert.match(view.result, /Readable\. 2 of 4 text areas use studio black/);
    }));

  it('closes the enlarged view only by Close or Escape and returns focus to Enlarge', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await openProofRoom(page);
      await pressButton(page, 'Enlarge', { within: 'dialog' });
      await page.waitForSelector('dialog[data-proof-dialog][open]');
      await settle(100);
      await page.mouse.click(10, 10);
      await settle(100);
      assert.ok(await page.$('dialog[data-proof-dialog][open]'), 'a backdrop click does not close the enlarged view');
      assert.ok(await page.$('dialog[open]'), 'the palette dialog stays open');

      await pressButton(page, 'Close', { within: 'dialog[data-proof-dialog]' });
      await page.waitForFunction(() => !document.querySelector('dialog[data-proof-dialog]'), { timeout: 1000 });
      const afterClose = await page.evaluate(() => ({
        outerOpen: document.querySelector('dialog')?.open ?? false,
        activeText: document.activeElement?.textContent?.trim() ?? '',
        activeInRoom: Boolean(document.activeElement?.closest('section[aria-label="Proof Room"]')),
      }));
      assert.equal(afterClose.outerOpen, true, 'Close leaves the palette dialog open');
      assert.equal(afterClose.activeText, 'Enlarge', 'focus returns to Enlarge');
      assert.equal(afterClose.activeInRoom, true);
    }));

  it('keeps Tab inside the enlarged view, and Escape closes it before the palette dialog', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await openFirstPlate(page);
      await openProofRoom(page);
      await pressButton(page, 'Enlarge', { within: 'dialog' });
      await page.waitForSelector('dialog[data-proof-dialog][open]');
      await settle(100);
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press('Tab');
        await settle(30);
        const inside = await page.evaluate(() => Boolean(document.activeElement?.closest('dialog[data-proof-dialog]')));
        assert.equal(inside, true, `Tab ${i + 1} stays inside the enlarged view`);
      }
      await page.keyboard.down('Shift');
      await page.keyboard.press('Tab');
      await page.keyboard.up('Shift');
      await settle(30);
      assert.equal(
        await page.evaluate(() => Boolean(document.activeElement?.closest('dialog[data-proof-dialog]'))),
        true,
        'Shift+Tab stays inside the enlarged view',
      );
      // The focused Hint shows its tooltip, which takes the first Escape; go back to Close.
      await page.keyboard.press('Tab');
      assert.equal(
        await page.evaluate(() => document.activeElement?.textContent?.trim()),
        'Close',
        'Tab cycles back to Close inside the enlarged view',
      );

      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog[data-proof-dialog]'), { timeout: 1000 });
      await settle(60);
      const firstEscape = await page.evaluate(() => ({
        outerOpen: document.querySelector('dialog')?.open ?? false,
        closing: document.querySelector('dialog')?.classList.contains('wada-dialog-closing') ?? false,
        activeText: document.activeElement?.textContent?.trim() ?? '',
        activeInRoom: Boolean(document.activeElement?.closest('section[aria-label="Proof Room"]')),
      }));
      assert.equal(firstEscape.outerOpen, true, 'the first Escape only closes the enlarged view');
      assert.equal(firstEscape.closing, false, 'the palette dialog does not start closing');
      assert.equal(firstEscape.activeText, 'Enlarge', 'focus returns to Enlarge after Escape');
      assert.equal(firstEscape.activeInRoom, true);

      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1500 });
      assert.equal(await page.$('dialog'), null, 'the second Escape closes the palette dialog');
      assert.ok(await page.evaluate(() => document.activeElement?.closest('article') !== null), 'focus returns to the plate');
    }));

  it('keeps both enlarged scenes inside a 320px screen with no sideways scroll', async () => {
    for (const scene of ['Website', 'Poster']) {
      for (const plate of [1, 139, 241]) {
        await withPage({ width: 320, height: 844, path: `#plate=${plate}&mode=light` }, async (page) => {
          await page.setViewport({ width: 320, height: 844, hasTouch: true, isMobile: true });
          await openProofRoom(page);
          if (scene === 'Poster') await selectProofScene(page, 'Poster');
          await pressButton(page, 'Enlarge', { within: 'dialog' });
          await page.waitForSelector('dialog[data-proof-dialog][open]');
          await settle(260);
          const layout = await page.evaluate(() => {
            const outer = document.querySelector('dialog');
            const inner = outer.querySelector('dialog[data-proof-dialog]');
            const rect = (el) => {
              const r = el.getBoundingClientRect();
              return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
            };
            const header = inner.querySelector('h2').parentElement;
            const sheet = inner.querySelector('[data-proof]');
            const sceneBox = sheet.parentElement;
            const status = [...inner.querySelectorAll('p')].find((p) => p.textContent.includes('Lowest contrast'));
            const close = [...inner.querySelectorAll('button')].find((button) => button.textContent.trim() === 'Close');
            const slipHeading = [...inner.querySelectorAll('h4')].find((heading) => heading.textContent.trim() === 'Proof slip');
            inner.scrollTop = inner.scrollHeight;
            const slip = slipHeading.parentElement.parentElement.parentElement;
            return {
              docOverflowX: document.documentElement.scrollWidth - window.innerWidth,
              dialogOverflowX: inner.scrollWidth - inner.clientWidth,
              overflowY: getComputedStyle(inner).overflowY,
              dialog: rect(inner),
              header: { ...rect(header), position: getComputedStyle(header).position },
              sheet: rect(sheet),
              sceneBox: rect(sceneBox),
              sceneMaxHeight: parseFloat(getComputedStyle(sceneBox).maxHeight),
              close: rect(close),
              slip: rect(slip),
              status: rect(status),
              title: inner.querySelector('h2').textContent.trim(),
              viewport: { width: window.innerWidth, height: window.innerHeight },
              hasTextChoice: Boolean(inner.querySelector('[role="group"][aria-label="Text colour"]')),
              headingBottomAtScrollEnd: rect(inner.querySelector('h2')).top,
            };
          });
          assert.ok(layout.docOverflowX <= 1, `no page overflow for ${scene} #${plate}`);
          assert.ok(layout.dialogOverflowX <= 1, `no sideways scroll inside the enlarged ${scene} #${plate}`);
          assert.equal(layout.hasTextChoice, false);
          assert.equal(layout.title, scene === 'Website' ? 'Website hero' : 'Editorial poster');
          assert.ok(
            layout.dialog.left >= 0 && layout.dialog.right <= layout.viewport.width &&
              layout.dialog.top >= 0 && layout.dialog.bottom <= layout.viewport.height,
            `the enlarged ${scene} dialog fits the 320px screen (${JSON.stringify(layout.dialog)})`,
          );
          assert.equal(layout.overflowY, 'auto', 'the dialog itself scrolls when content is taller than the screen');
          assert.equal(layout.header.position, 'sticky');
          assert.ok(layout.header.top <= layout.dialog.top + 4, 'the sticky header stays at the top after scrolling');
          assert.ok(layout.header.top >= layout.dialog.top - 1);
          assert.ok(layout.close.left >= layout.dialog.left && layout.close.right <= layout.dialog.right);
          assert.ok(layout.close.height >= 40 && layout.close.width >= 40, 'Close stays tappable');
          assert.ok(layout.close.right <= layout.header.right && layout.close.left >= layout.header.left);
          assert.ok(layout.sheet.left >= layout.dialog.left && layout.sheet.right <= layout.dialog.right);
          assert.ok(layout.sceneBox.top >= layout.header.bottom - 1, 'the scene sits beneath the header');
          assert.ok(layout.sceneMaxHeight <= layout.viewport.height * 0.78 + 1, 'the scene area stays within 78dvh');
          assert.ok(layout.slip.top >= layout.sceneBox.bottom - 1, 'the proof slip follows the scene');
          assert.ok(layout.status.bottom <= layout.dialog.bottom + 1, 'scrolling the dialog reveals the whole result');
          assert.ok(layout.status.left >= layout.dialog.left && layout.status.right <= layout.dialog.right);
          if (scene === 'Website') {
            assert.ok(layout.sheet.width >= layout.dialog.width - 10, 'the website scene uses the available width');
          } else {
            assert.ok(layout.sheet.height > layout.sheet.width, 'the poster stays portrait on a phone');
          }
        });
      }
    }
  });

  it('fades the lazy Proof Room in over 150ms and animates desktop scene switches', () =>
    withPage({ path: '#plate=139&mode=light' }, async (page) => {
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await installAnimationLog(page);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await page.waitForFunction(
        () => window.__motionLog.some((entry) => entry.tag === 'SECTION' && entry.timing.duration === 150),
        { timeout: 1000 },
      );
      const enter = (await motionLog(page)).find(
        (entry) => entry.tag === 'SECTION' && entry.timing.duration === 150,
      );
      assert.deepEqual(enter.keyframes, [{ opacity: 0 }, { opacity: 1 }], 'the lazy Proof Room fades in without movement');
      await settle(220);
      await page.evaluate(() => { window.__motionLog = []; });
      await selectProofScene(page, 'Poster');
      const switchEntry = (await motionLog(page)).find(
        (entry) => entry.tag === 'DIV' && entry.timing.duration === 180,
      );
      assert.ok(switchEntry, 'desktop scene switch uses the 180ms motion');
      assert.deepEqual(switchEntry.keyframes, [
        { opacity: 0, transform: 'translate3d(0, 6px, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ]);
      assert.ok(
        switchEntry.keyframes.every((frame) => Object.keys(frame).every((key) => key === 'opacity' || key === 'transform')),
        'scene motion only touches opacity and transform',
      );
    }));

  it('uses 140ms opacity-only scene switches in light motion', () =>
    withPage({ width: 390, height: 844, path: '#plate=139&mode=light' }, async (page) => {
      await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
      await openProofRoom(page);
      await installAnimationLog(page);
      await selectProofScene(page, 'Poster');
      const log = await motionLog(page);
      const entry = log.find((item) => item.tag === 'DIV' && item.timing.duration === 140);
      assert.ok(entry, 'the phone scene switch uses the 140ms light motion');
      assert.deepEqual(entry.keyframes, [{ opacity: 0 }, { opacity: 1 }], 'light motion drops the 6px travel');
      assert.equal(log.some((item) => item.timing.duration === 180), false, 'light motion does not use the desktop duration');
    }));

  it('skips the Proof Room fades and switches scenes instantly under reduced motion', () =>
    withPage({ path: '#plate=139&mode=light' }, async (page) => {
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await page.reload({ waitUntil: 'networkidle0' });
      await page.waitForSelector('dialog[open]');
      await settle(200);
      await installAnimationLog(page);
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog section[aria-label="Proof Room"]', { timeout: 5000 });
      await settle(150);
      assert.deepEqual(await motionLog(page), [], 'mounting the Proof Room runs no WAAPI under reduced motion');
      await selectProofScene(page, 'Poster');
      assert.deepEqual(await motionLog(page), [], 'a reduced-motion scene switch is instant');
      assert.ok(await page.$('dialog [data-proof="poster"]'));
    }));

  it('opens the enlarged proof with a 220ms scale fade and closes it with a 150ms fade', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await openProofRoom(page);
      await installAnimationLog(page);
      await pressButton(page, 'Enlarge', { within: 'dialog' });
      await page.waitForSelector('dialog[data-proof-dialog][open]');
      const open = (await motionLog(page)).find((entry) => entry.tag === 'DIALOG' && entry.timing.duration === 220);
      assert.ok(open, 'the enlarged view opens with the 220ms motion');
      assert.deepEqual(open.keyframes, [
        { opacity: 0, transform: 'scale(0.97)' },
        { opacity: 1, transform: 'scale(1)' },
      ]);
      await settle(200);
      await page.evaluate(() => { window.__motionLog = []; });
      await pressButton(page, 'Close', { within: 'dialog[data-proof-dialog]' });
      await page.waitForFunction(() => !document.querySelector('dialog[data-proof-dialog]'), { timeout: 1000 });
      const close = (await motionLog(page)).find((entry) => entry.tag === 'DIALOG' && entry.timing.duration === 150);
      assert.ok(close, 'the enlarged view closes with the 150ms fade');
      assert.deepEqual(close.keyframes, [{ opacity: 1 }, { opacity: 0 }]);
      assert.equal(close.timing.fill, 'forwards');
    }));

  it('uses opacity-only enlarged open and close with no transform under reduced motion', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await page.reload({ waitUntil: 'networkidle0' });
      await openProofRoom(page);
      await installAnimationLog(page);
      await pressButton(page, 'Enlarge', { within: 'dialog' });
      await page.waitForSelector('dialog[data-proof-dialog][open]');
      const open = (await motionLog(page)).find((entry) => entry.tag === 'DIALOG' && entry.timing.duration === 150);
      assert.ok(open, 'the reduced-motion enlarged view fades open in 150ms');
      assert.deepEqual(open.keyframes, [{ opacity: 0 }, { opacity: 1 }]);
      await settle(100);
      await page.evaluate(() => { window.__motionLog = []; });
      await pressButton(page, 'Close', { within: 'dialog[data-proof-dialog]' });
      await page.waitForFunction(() => !document.querySelector('dialog[data-proof-dialog]'), { timeout: 1000 });
      const close = (await motionLog(page)).find((entry) => entry.tag === 'DIALOG' && entry.timing.duration === 150);
      assert.ok(close, 'the reduced-motion enlarged view fades closed in 150ms');
      assert.deepEqual(close.keyframes, [{ opacity: 1 }, { opacity: 0 }]);
      assert.equal(close.timing.fill, 'forwards');
    }));

  it('applies Shuffle, Swap, Reset, text colour and typing without any WAAPI motion', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await openProofRoom(page);
      await installAnimationLog(page);
      const immediate = await page.evaluate(async () => {
        const root = document.querySelector('dialog section[aria-label="Proof Room"]');
        const proof = () => root.querySelector('[data-proof="website"]');
        const button = (text) => [...root.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
        const before = getComputedStyle(proof()).backgroundColor;
        button('Shuffle colours').click();
        await new Promise((done) => requestAnimationFrame(done));
        return { before, after: getComputedStyle(proof()).backgroundColor };
      });
      assert.notEqual(immediate.after, immediate.before, 'Shuffle recolours the proof in the next frame');
      await page.$eval('dialog section[aria-label="Proof Room"] details', (el) => { el.open = true; });
      await pressButton(page, 'Palette only', { within: 'dialog' });
      await pressButton(page, 'Readable', { within: 'dialog' });
      await pressButton(page, 'Reset colours', { within: 'dialog' });
      await pressButton(page, 'Swap roles', { within: 'dialog' });
      await typeInto(page, 'dialog input[aria-describedby]', 'Typed instantly');
      await settle(100);
      assert.deepEqual(await motionLog(page), [], 'role, colour and text changes never tween');
      assert.match(await page.$eval('dialog [data-proof="website"] h4', (h) => h.textContent), /Typed instantly/);
    }));

  it('keeps the Proof Room on original colours while vision simulation is active', () =>
    withPage({ path: '#plate=241&mode=light' }, async (page) => {
      await openProofRoom(page);
      const snapshot = () =>
        page.$eval('dialog section[aria-label="Proof Room"]', (root) => {
          const proof = root.querySelector('[data-proof="website"]');
          return {
            bg: getComputedStyle(proof).backgroundColor,
            text: getComputedStyle(proof.querySelector('h4')).color,
            html: proof.outerHTML,
            status: root.querySelector('[role="status"]')?.textContent ?? '',
          };
        });
      const swatches = () =>
        page.$$eval('dialog section[aria-label="Swatches"] span[aria-hidden="true"]', (els) =>
          els.map((el) => getComputedStyle(el).backgroundColor),
        );
      const before = await snapshot();
      const beforeSwatches = await swatches();
      await selectPaletteSection(page, 'Readability');
      await pressButton(page, 'Protan', { within: 'dialog [role="group"][aria-label="Colour vision simulation"]' });
      assert.equal(
        await page.$eval('dialog [role="group"][aria-label="Colour vision simulation"] button[aria-pressed="true"]', (b) => b.textContent.trim()),
        'Protan',
      );
      await selectPaletteSection(page, 'Colours');
      assert.notDeepEqual(await swatches(), beforeSwatches, 'the simulation still changes the swatches');
      await selectPaletteSection(page, 'Preview');
      assert.deepEqual(await snapshot(), before, 'the Proof Room stays on the original Wada colours');
    }));

  it('keeps 10 rapid Shuffle and Swap operations under 500ms at 4x CPU throttle on a 320px phone', () =>
    withPage({ width: 320, height: 844, path: '#plate=241&mode=light' }, async (page) => {
      await page.setViewport({ width: 320, height: 844, hasTouch: true, isMobile: true });
      await openProofRoom(page);
      await page.$eval('dialog section[aria-label="Proof Room"] details', (el) => { el.open = true; });
      await page.emulateCPUThrottling(4);
      let result;
      try {
        result = await page.evaluate(async () => {
          const root = document.querySelector('dialog section[aria-label="Proof Room"]');
          const proof = () => root.querySelector('[data-proof="website"]');
          const button = (text) => [...root.querySelectorAll('button')].find((b) => b.textContent.trim() === text && !b.disabled);
          const nextFrame = () => new Promise((done) => requestAnimationFrame(() => done()));
          const times = [];
          let unchanged = 0;
          for (let index = 0; index < 10; index += 1) {
            const target = button(index % 2 === 0 ? 'Shuffle colours' : 'Swap roles');
            if (!target) return { missing: index % 2 === 0 ? 'Shuffle colours' : 'Swap roles' };
            const before = getComputedStyle(proof()).backgroundColor;
            const start = performance.now();
            target.click();
            await nextFrame();
            times.push(performance.now() - start);
            if (getComputedStyle(proof()).backgroundColor === before) unchanged += 1;
            await nextFrame();
          }
          const dialog = document.querySelector('dialog');
          const dr = dialog.getBoundingClientRect();
          const pr = proof().getBoundingClientRect();
          return {
            times,
            unchanged,
            pageOverflowX: document.documentElement.scrollWidth - window.innerWidth,
            dialogOverflowX: dialog.scrollWidth - dialog.clientWidth,
            proofLeft: pr.left,
            proofRight: pr.right,
            dialogLeft: dr.left,
            dialogRight: dr.right,
          };
        });
      } finally {
        await page.emulateCPUThrottling(1);
      }
      assert.equal(result.missing, undefined, 'both Shuffle and Swap stay enabled');
      assert.equal(result.times.length, 10);
      assert.equal(result.unchanged, 0, 'each of the 10 operations changes the proof immediately');
      const slowest = Math.max(...result.times);
      assert.ok(slowest < 500, `slowest throttled interaction was ${slowest.toFixed(1)}ms, under 500ms`);
      assert.ok(result.pageOverflowX <= 1, 'the page never scrolls sideways after rapid operations');
      assert.ok(result.dialogOverflowX <= 1, 'the palette dialog never scrolls sideways after rapid operations');
      assert.ok(result.proofLeft >= result.dialogLeft - 1 && result.proofRight <= result.dialogRight + 1, 'the proof stays inside the dialog');
    }));

  it('handles blank, long unbroken, RTL and special-character headlines literally on both scenes at 320px', () =>
    withPage({ width: 320, height: 844, path: '#plate=139&mode=light' }, async (page) => {
      await page.setViewport({ width: 320, height: 844, hasTouch: true, isMobile: true });
      await openProofRoom(page);
      const input = 'dialog input[aria-describedby]';
      const read = () =>
        page.evaluate(() => {
          const root = document.querySelector('dialog section[aria-label="Proof Room"]');
          const proof = root.querySelector('[data-proof]');
          const heading = proof.querySelector('h4');
          const inputEl = root.querySelector('input[aria-describedby]');
          const rect = (el) => {
            const r = el.getBoundingClientRect();
            return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
          };
          const dialog = document.querySelector('dialog');
          const sheet = rect(proof);
          const headingRect = rect(heading);
          return {
            scene: proof.dataset.proof,
            heading: heading.textContent,
            innerHTML: heading.innerHTML,
            dir: heading.getAttribute('dir'),
            direction: getComputedStyle(heading).direction,
            inputValue: inputEl.value,
            count: [...root.querySelectorAll('span')].find((span) => /^\d+\/40$/.test(span.textContent))?.textContent,
            lines: headingRect.height / parseFloat(getComputedStyle(heading).lineHeight),
            headingOverflowX: heading.scrollWidth - heading.clientWidth,
            headingRect,
            sheetRect: sheet,
            dialogRect: rect(dialog),
            dialogOverflowX: dialog.scrollWidth - dialog.clientWidth,
            pageOverflowX: document.documentElement.scrollWidth - window.innerWidth,
            children: heading.children.length,
            injected: root.querySelectorAll('script,img').length,
          };
        });
      const fits = (state) =>
        state.headingOverflowX <= 1 &&
        state.headingRect.left >= state.sheetRect.left - 1 &&
        state.headingRect.right <= state.sheetRect.right + 1 &&
        state.headingRect.bottom <= state.sheetRect.bottom + 1 &&
        state.sheetRect.left >= state.dialogRect.left - 1 &&
        state.sheetRect.right <= state.dialogRect.right + 1 &&
        state.dialogOverflowX <= 1 &&
        state.pageOverflowX <= 1;

      for (const scene of ['Website', 'Poster']) {
        if (scene === 'Poster') await selectProofScene(page, 'Poster');
        const sample = scene === 'Website' ? 'Print worth keeping.' : 'The Paper Fair';

        await typeInto(page, input, '   ');
        await settle(100);
        let state = await read();
        assert.equal(state.scene, scene.toLowerCase());
        assert.equal(state.heading, sample, `${scene} shows its sample for a whitespace headline`);
        assert.equal(state.count, '3/40');
        assert.ok(fits(state), `${scene} blank headline stays inside the sheet`);

        const long = (scene === 'Website' ? 'W' : 'M').repeat(40);
        await typeInto(page, input, long);
        await settle(100);
        state = await read();
        assert.equal(state.inputValue, long);
        assert.equal(state.count, '40/40');
        assert.equal(state.heading, long);
        assert.ok(state.lines >= 2, `${scene} long unbroken headline wraps onto several lines at 320px`);
        assert.ok(fits(state), `${scene} long headline wraps inside the sheet with no sideways scroll`);

        const rtl = 'مطبعة الورق';
        await typeInto(page, input, rtl);
        await settle(100);
        state = await read();
        assert.equal(state.heading, rtl);
        assert.equal(state.dir, 'auto');
        assert.equal(state.direction, 'rtl');
        assert.ok(fits(state), `${scene} RTL headline stays inside the sheet`);

        const special = '<b>Print & "keep"</b> 🖨️';
        await typeInto(page, input, special);
        await settle(100);
        state = await read();
        assert.equal(state.inputValue, special);
        assert.equal(state.heading, special);
        assert.equal(state.children, 0, `${scene} renders markup characters as text`);
        assert.equal(state.injected, 0);
        assert.ok(state.innerHTML.startsWith('&lt;b&gt;'), `${scene} escapes the angle brackets`);
        assert.ok(fits(state), `${scene} special characters stay inside the sheet`);
      }
    }));
});

describe('hint tooltips', () => {
  const tipText = (page) => page.$eval('[role="tooltip"]', (el) => el.textContent.trim());
  const tipBounds = (page) => page.evaluate(() => {
    const tip = document.querySelector('[role="tooltip"]');
    if (!tip) return null;
    const trigger = document.querySelector(`button[aria-describedby="${tip.id}"]`);
    const r = tip.getBoundingClientRect();
    const t = trigger.getBoundingClientRect();
    const dialog = trigger.closest('dialog')?.getBoundingClientRect() ?? null;
    return {
      left: r.left, top: r.top, right: r.right, bottom: r.bottom,
      width: r.width, height: r.height,
      trigger: { left: t.left, top: t.top, right: t.right, bottom: t.bottom },
      dialog: dialog ? { left: dialog.left, top: dialog.top, right: dialog.right, bottom: dialog.bottom } : null,
      animation: getComputedStyle(tip).animationName,
    };
  });

  it('opens on hover after about 150ms, stays on the tooltip, and closes on leave', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const trigger = await page.$('button[aria-label="About filters"]');
      const box = await trigger.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await settle(80);
      assert.equal(await page.$('[role="tooltip"]'), null, 'hover waits before opening');
      await settle(180);
      assert.match(await tipText(page), /Narrow the palette list/);

      const t = await tipBounds(page);
      await page.mouse.move(t.left + t.width / 2, t.top + t.height / 2, { steps: 10 });
      await settle(300);
      assert.ok(await page.$('[role="tooltip"]'), 'the pointer can move onto the tooltip without it vanishing');

      await page.mouse.move(5, 5);
      await settle(250);
      assert.equal(await page.$('[role="tooltip"]'), null, 'leaving closes the tooltip');
    }));

  it('opens on keyboard focus and Escape closes it without closing the palette dialog', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await openFirstPlate(page);
      assert.ok(await page.$('dialog[open]'), 'the palette dialog is open');
      await selectPaletteSection(page, 'Preview');
      await page.waitForSelector('dialog details summary', { timeout: 5000 });
      await page.$eval('dialog details summary', (summary) => summary.click());
      await settle(100);
      const trigger = await page.$('dialog button[aria-label="About colour roles"]');
      await trigger.focus();
      await settle(30);
      assert.match(await tipText(page), /Choose which colour is the background, surface, text or accent/);
      const t = await tipBounds(page);
      assert.ok(t && t.dialog, 'the tooltip and dialog bounds are readable');
      assert.ok(t.left >= t.dialog.left && t.right <= t.dialog.right && t.top >= t.dialog.top && t.bottom <= t.dialog.bottom, 'the tooltip stays inside the palette window');
      assert.ok(t.right <= t.trigger.left || t.left >= t.trigger.right || t.top >= t.trigger.bottom || t.bottom <= t.trigger.top, 'the tooltip does not cover its trigger');

      await page.keyboard.press('Escape');
      await settle(100);
      assert.equal(await page.$('[role="tooltip"]'), null, 'Escape closes the tooltip');
      assert.ok(await page.$('dialog[open]'), 'the palette dialog stays open');
    }));

  it('opens and closes on tap, and stays fully on screen at 320px', () =>
    withPage({ width: 320, height: 844, path: '#tab=combinations' }, async (page) => {
      await page.setViewport({ width: 320, height: 844, hasTouch: true, isMobile: true });
      await expandWheel(page);
      const trigger = await page.$('button[aria-label="About the colour wheel"]');
      const box = await trigger.boundingBox();
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await settle(100);
      assert.match(await tipText(page), /Tap or drag the wheel/);
      const t = await tipBounds(page);
      assert.ok(t.left >= 0 && t.right <= 320 && t.top >= 0 && t.bottom <= 844, `tooltip stays on screen (${JSON.stringify(t)})`);
      assert.ok(t.right <= t.trigger.left || t.left >= t.trigger.right || t.top >= t.trigger.bottom || t.bottom <= t.trigger.top, 'the tooltip does not cover its trigger');

      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await settle(100);
      assert.equal(await page.$('[role="tooltip"]'), null, 'a second tap closes the tooltip');
    }));

  it('is instant under reduced motion and is never nested inside a button or tab', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      const nested = await page.evaluate(() =>
        [...document.querySelectorAll('button[aria-expanded]')].filter((b) => b.parentElement.closest('button, [role="tab"]')).length);
      assert.equal(nested, 0, 'no hint sits inside another button or tab');
      const trigger = await page.$('button[aria-label="About filters"]');
      await trigger.focus();
      await settle(30);
      assert.equal(await page.$eval('[role="tooltip"]', (el) => getComputedStyle(el).animationName), 'none', 'no entrance motion when reduced motion is requested');
    }));

  it('places the four tab hints beside their page headings, outside the tab bar', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      assert.equal(await page.$$eval('[role="tablist"] button[aria-expanded]', (els) => els.length), 0, 'no hints in the tab bar');
      const beside = (page, label, selector, pattern) => page.evaluate((label, selector, pattern) => {
        const hint = document.querySelector(`button[aria-label="${label}"]`);
        const heading = hint?.closest('div')?.querySelector(selector);
        return Boolean(hint && heading && new RegExp(pattern).test(heading.textContent));
      }, label, selector, pattern);
      assert.ok(await beside(page, 'About Combinations', 'p', 'Showing \\d+ of 348 palettes'), 'Combinations hint sits beside the palette count');
      assert.equal(await page.$$('button[aria-label="About Combinations"]').then((a) => a.length), 1);

      await pressButton(page, 'Colours');
      assert.ok(await beside(page, 'About Colours', 'h2', 'All 159 Sanzo Wada colours'), 'Colours hint sits beside its heading');
      assert.equal(await page.$$('button[aria-label="About Colours"]').then((a) => a.length), 1);

      await pressButton(page, 'Saved & Export');
      assert.ok(await beside(page, 'About Saved & Export', 'h2', 'Saved & Export desk'), 'Saved & Export hint sits beside its heading');
      assert.equal(await page.$$('button[aria-label="About Saved & Export"]').then((a) => a.length), 1);

      await pressButton(page, 'Custom Builder');
      assert.ok(await beside(page, 'About Custom Builder', 'h2', 'Custom Builder'), 'Builder hint sits beside its heading');
      assert.equal(await page.$$('button[aria-label="About Custom Builder"]').then((a) => a.length), 1);
      const builderDelta = await page.$('#panel-custom button[aria-label="About ΔE"]');
      await builderDelta.focus();
      await settle(30);
      assert.equal(await tipText(page), 'How different the slot colour is from the closest Wada ink (ΔE). Smaller means a closer match.');
    }));

  it('uses the updated ΔE, live specimen and export copy', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      const focusedText = async (selector) => {
        const trigger = await page.$(selector);
        await trigger.focus();
        await settle(30);
        return tipText(page);
      };
      await expandWheel(page);
      assert.equal(await focusedText('button[aria-label="About ΔE"]'), 'How different your pick is from the closest Wada ink (ΔE). Smaller means a closer match.');
      await openFirstPlate(page);
      await selectPaletteSection(page, 'Readability');
      assert.equal(await focusedText('dialog button[aria-label="About the reading test"]'), 'A diagnostic check of the palette\'s own text colour on the surface colour, so you can see whether it is comfortable to read. The button label may use black or white to stay readable.');
      await selectPaletteSection(page, 'Export');
      assert.equal(await focusedText('dialog button[aria-label="About export"]'), 'Copy these colours as CSS, Tailwind or JSON to use in your own project. Your role changes are included.');
    }));
});

describe('first-visit landing', () => {
  const welcome = 'section[aria-label="Welcome"]';
  const logo = 'h1 button[aria-label="Back to the welcome page"]';

  it('shows three paths, a three-step guide and only the logo, credit and theme in the header', () =>
    withPage({}, async (page) => {
      assert.ok(await page.$(welcome));
      assert.deepEqual(
        await page.$$eval(`${welcome} [data-landing-paths] button`, (buttons) => buttons.map((b) => b.textContent.trim())),
        ['Browse palettes', 'Match a colour', 'Make my own'],
      );
      assert.equal(await page.$$eval(`${welcome} ol li`, (items) => items.length), 3);
      assert.deepEqual(
        await page.$$eval(`${welcome} ol li h3`, (items) => items.map((h) => h.textContent.trim())),
        ['Pick', 'Preview', 'Copy or save'],
      );
      assert.equal(await page.$$eval('main [role="tabpanel"]:not([hidden])', (panels) => panels.length), 0);
      const header = await page.evaluate(() => ({
        h1: document.querySelector('h1')?.textContent.trim() ?? '',
        credit: [...document.querySelectorAll('header a')].map((a) => a.textContent.trim()),
        theme: Boolean(document.querySelector('header button[aria-label="Switch between Paper and Ink theme"]')),
        search: Boolean(document.querySelector('header input[type="search"]')),
        tabs: document.querySelectorAll('header [role="tablist"]').length,
        actions: [...document.querySelectorAll('header button')].map((b) => b.textContent.trim()),
      }));
      assert.match(header.h1, /wada\s*Lab/i);
      assert.deepEqual(header.credit, ['by mdcue']);
      assert.equal(header.theme, true);
      assert.equal(header.search, false);
      assert.equal(header.tabs, 0);
      assert.equal(header.actions.some((t) => t === 'Create palette' || t === 'Surprise me'), false);
      assert.equal(header.h1.includes('1933 · 348 palettes'), false);
      assert.equal(await page.evaluate(() => localStorage.getItem('wada-lab:v1:landing-seen')), null);

      const heading = await page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        return {
          size: getComputedStyle(document.querySelector('section[aria-label="Welcome"] h2')).fontSize,
          displayLg: root.getPropertyValue('--text-display-lg').trim(),
          headlineMd: root.getPropertyValue('--text-headline-md').trim(),
        };
      });
      assert.equal(heading.size, heading.displayLg, 'the welcome heading uses the display-lg type token');
      assert.ok(parseFloat(heading.size) > parseFloat(heading.headlineMd), 'the welcome heading is larger than headline-md');
      assert.deepEqual(
        await page.$$eval(`${welcome} ol li > span[aria-hidden="true"]`, (items) => items.map((item) => item.textContent.trim())),
        ['1', '2', '3'],
        'the three steps are numbered 1 to 3',
      );
      const stepBoxes = await page.$$eval(`${welcome} ol li`, (items) => items.map((item) => {
        const cs = getComputedStyle(item);
        return { bg: cs.backgroundColor, border: cs.borderTopWidth, radius: cs.borderRadius };
      }));
      assert.ok(
        stepBoxes.every((box) => box.bg === 'rgba(0, 0, 0, 0)' && box.border === '0px' && box.radius === '0px'),
        'the steps have no card boxes',
      );
      assert.match(
        await page.$eval(`${welcome} ol li:last-child`, (li) => li.textContent),
        /Copy a hex or export code; save palettes and mixes\./,
      );
    }));

  it('skips the landing on a shared link', () =>
    withPage({ path: '#plate=14&mode=dark' }, async (page) => {
      assert.equal(await page.$(welcome), null);
      assert.ok(await page.$('dialog[open]'), 'the shared palette opens');
      assert.ok(await page.$('header input[type="search"]'));
      assert.ok(await page.$('header [role="tablist"]'));
    }));

  it('reopens the landing from the logo', () =>
    withPage({ path: '#tab=combinations' }, async (page) => {
      assert.equal(await page.$(welcome), null);
      await page.click(logo);
      await settle(160);
      assert.ok(await page.$(welcome));
      assert.equal(await page.$('header [role="tablist"]'), null);
      assert.equal(await page.$('header input[type="search"]'), null);
    }));

  it('takes all three paths and remembers the visit', () =>
    withPage({}, async (page) => {
      await pressButton(page, 'Match a colour');
      assert.equal(await page.$(welcome), null);
      assert.equal(await page.$eval('#tab-combinations', (b) => b.getAttribute('aria-selected')), 'true');
      assert.equal(await page.$eval('[data-wheel-collapse]', (b) => b.getAttribute('aria-expanded')), 'true');
      assert.ok(await page.$('section[aria-label="Colour wheel studio"] canvas'));
      assert.equal(await page.evaluate(() => localStorage.getItem('wada-lab:v1:landing-seen')), '1');

      await page.click(logo);
      await settle(160);
      await pressButton(page, 'Browse palettes');
      assert.equal(await page.$eval('#tab-combinations', (b) => b.getAttribute('aria-selected')), 'true');
      assert.equal(await page.$eval('[data-wheel-expand]', (b) => b.getAttribute('aria-expanded')), 'false');
      assert.equal(await page.$('section[aria-label="Colour wheel studio"] canvas'), null);

      await page.click(logo);
      await settle(160);
      await pressButton(page, 'Make my own');
      assert.equal(await page.$eval('#tab-custom', (b) => b.getAttribute('aria-selected')), 'true');

      await page.goto(app.url, { waitUntil: 'networkidle0' });
      assert.equal(await page.$(welcome), null, 'a returning visit skips the landing');
    }));

  it('shows a real featured palette, pulls another on demand and opens it without changing the route', () =>
    withPage({}, async (page) => {
      const featured = `${welcome} article[aria-label^="Featured palette"]`;
      const readFeatured = () =>
        page.evaluate((selector) => {
          const card = document.querySelector(selector);
          return {
            number: card.querySelector('.font-mono').textContent.trim(),
            names: card.querySelector('p.font-body').textContent.trim(),
            bands: [...card.querySelectorAll('button[aria-label^="Copy "]')].map((band) => ({
              label: band.getAttribute('aria-label'),
              hex: band.style.backgroundColor,
            })),
          };
        }, featured);

      const first = await readFeatured();
      assert.equal(first.number, '#313', 'first load shows a lively Wada palette');
      assert.deepEqual(first.names.split(' · '), ['Carmine', 'Yellow', 'Diamine Green', 'Black'], 'vivid, contrasting hues');
      const badge = await page.$eval(`${featured} .font-label`, (el) => el.textContent.trim());
      const contrast = /^Great for text · (\d+\.\d):1$/.exec(badge);
      assert.ok(contrast, `the featured palette is AAA contrast (${badge})`);
      assert.ok(Number(contrast[1]) >= 7, 'the featured palette has strong contrast');
      assert.ok(first.bands.length >= 2, 'the featured palette shows real colour bands');
      for (const band of first.bands) {
        assert.match(band.label, /^Copy .+ #[0-9a-f]{6}$/i);
        assert.match(band.hex, /^rgb\(/);
        const name = band.label.replace(/^Copy /, '').replace(/ #[0-9a-f]{6}$/i, '');
        assert.ok(first.names.includes(name), `the ink name "${name}" is shown on the proof card`);
      }

      await installAnimationLog(page);
      await pressButton(page, 'Pull another');
      const pulled = await readFeatured();
      assert.notEqual(pulled.number, first.number, 'Pull another changes the palette');
      assert.notEqual(pulled.names, first.names);
      const wipes = (await motionLog(page)).filter((entry) => entry.keyframes?.some((frame) => 'clipPath' in frame));
      assert.equal(wipes.length, 1, 'one short print-like wipe');
      assert.equal(wipes[0].timing.duration, 200);
      await settle(600);
      assert.deepEqual(await readFeatured(), pulled, 'no auto-rotation');

      await page.keyboard.press('Enter');
      const keyed = await readFeatured();
      assert.notEqual(keyed.number, pulled.number, 'keyboard activation also pulls a palette');
      assert.equal((await motionLog(page)).filter((entry) => 'clipPath' in (entry.keyframes?.[0] ?? {})).length, 1, 'keyboard activation snaps without motion');

      await pressButton(page, 'Open palette');
      await page.waitForSelector('dialog[open]');
      assert.equal(await page.$eval('#plate-dialog-title', (h) => h.textContent.trim()), `Palette ${keyed.number}`);
      assert.ok(await page.$(welcome), 'the welcome page stays behind the dialog');
      assert.equal(await page.evaluate(() => window.location.hash), '', 'opening from the landing keeps the URL clean');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 2000 });
      assert.ok(await page.$(welcome));
      assert.equal(await page.evaluate(() => window.location.hash), '');
    }));

  it('shows the featured outline only on hover or keyboard focus', () =>
    withPage({}, async (page) => {
      const featured = `${welcome} article[aria-label^="Featured palette"]`;
      const outline = () => page.$eval(featured, (el) => {
        const cs = getComputedStyle(el);
        return { style: cs.outlineStyle, color: cs.outlineColor };
      });
      assert.equal((await outline()).style, 'none', 'no bright outline on first load');

      await pressButton(page, 'Pull another');
      await page.mouse.move(2, 2);
      await settle(60);
      assert.equal((await outline()).style, 'none', 'a mouse click does not leave the outline on the card');

      const box = await (await page.$(featured)).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await settle(60);
      assert.equal((await outline()).style, 'solid', 'hover shows the outline');
      assert.equal((await outline()).color, 'rgb(0, 81, 87)', 'hover uses the primary outline colour');

      await page.mouse.move(2, 2);
      await page.reload({ waitUntil: 'networkidle0' });
      let reached = false;
      for (let i = 0; i < 12 && !reached; i++) {
        await page.keyboard.press('Tab');
        reached = await page.evaluate((selector) => Boolean(document.activeElement?.closest(selector)), featured);
      }
      assert.equal(reached, true, 'tabbing reaches a control inside the featured palette');
      assert.equal((await outline()).style, 'solid', 'keyboard focus shows the outline');
      assert.equal((await outline()).color, 'rgb(0, 81, 87)', 'keyboard focus uses the primary outline colour');
    }));

  it('keeps all three path cards near the first screen at 320px with names and hover flair', () =>
    withPage({ width: 320, height: 844 }, async (page) => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) <= 1, 'no sideways scrolling');
      const unnamed = await page.evaluate(() =>
        [...document.querySelectorAll('button')]
          .filter((button) => button.offsetParent !== null)
          .filter((button) => !(button.getAttribute('aria-label') || button.textContent.trim())).length);
      assert.equal(unnamed, 0, 'every landing button has a name');

      const tops = await page.$$eval('[data-landing-paths] article', (cards) => cards.map((card) => card.getBoundingClientRect().top));
      assert.equal(tops.length, 3);
      assert.ok(tops[0] < 844 && tops[2] < 964, `the three path cards sit near the first screen (${tops.join(', ')})`);
      const bands = await page.$$eval('[data-landing-paths] article .wada-swatch-tile', (tiles) => tiles.map((tile) => tile.style.backgroundColor));
      assert.ok(bands.length >= 8 && bands.every((hex) => /^rgb\(/.test(hex)), 'each path card has real Wada colour bands');

      const card = await page.$('[data-landing-paths] article');
      const box = await card.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await settle(360);
      assert.notEqual(await page.$eval('[data-landing-paths] article', (el) => getComputedStyle(el).transform), 'none', 'path cards reuse the palette card hover lift');
    }));

  it('aligns the footer with main and respects reduced motion on the welcome page', () =>
    withPage({}, async (page) => {
      const bounds = await page.evaluate(() => {
        const main = document.querySelector('main').getBoundingClientRect();
        const footer = document.querySelector('footer > div').getBoundingClientRect();
        return { main: { left: main.left, right: main.right }, footer: { left: footer.left, right: footer.right } };
      });
      assert.ok(Math.abs(bounds.main.left - bounds.footer.left) <= 1 && Math.abs(bounds.main.right - bounds.footer.right) <= 1, 'footer content aligns with main');

      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await page.reload({ waitUntil: 'networkidle0' });
      await installAnimationLog(page);
      await pressButton(page, 'Pull another');
      assert.equal((await motionLog(page)).length, 0, 'reduced motion swaps the palette without WAAPI');
      const featured = `${welcome} article[aria-label^="Featured palette"]`;
      const box = await (await page.$(featured)).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await settle(60);
      assert.equal(await page.$eval(featured, (el) => getComputedStyle(el).transform), 'none', 'no hover lift under reduced motion');
    }));
});
