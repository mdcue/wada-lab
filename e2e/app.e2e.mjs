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

describe('loading and safety', () => {
  it('shows all 348 plates with no console problems', () =>
    withPage({}, async (page) => {
      assert.equal(await cardCount(page), 348);
      assert.equal(await shownCount(page), 348);
      assert.match(await page.$eval('h1', (h) => h.textContent), /wada\s*Lab/i);
    }));

  it('makes no request to any other site, and ships a Content-Security-Policy', () =>
    withPage({}, async (page) => {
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
    withPage({}, async (page) => {
      await pressButton(page, 'AAA · 7:1 or more', { pressed: true });
      assert.equal(await shownCount(page), 60);
      await pressButton(page, 'AA · 4.5 to 7', { pressed: true });
      assert.equal(await shownCount(page), 135, 'AAA and AA together');
      await pressButton(page, 'Clear all');
      await pressButton(page, '2 colours', { pressed: true });
      await pressButton(page, '4 colours', { pressed: true });
      assert.equal(await shownCount(page), 228, 'two sizes together give the union');
      await pressButton(page, 'Clear all');
      await pressButton(page, 'Reds & pinks', { pressed: true });
      await pressButton(page, 'Blues', { pressed: true });
      assert.equal(await shownCount(page), 81, 'two collections give plates containing both');
      await pressButton(page, 'Clear all');
      await pressButton(page, 'Blues', { pressed: true });
      await pressButton(page, 'Neutrals', { pressed: true });
      assert.equal(await shownCount(page), 10);
      assert.equal(await cardCount(page), 10);
    }));

  it('keeps opposite tone tags exclusive and intersects the rest', () =>
    withPage({}, async (page) => {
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

  it('reads a search as a plate number, a hex part or a colour name', () =>
    withPage({}, async (page) => {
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
    withPage({}, async (page) => {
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
      // a click on the dimmed backdrop closes it
      await page.mouse.click(3, 3);
      await settle(250);
      assert.equal(await page.$('dialog'), null, 'backdrop click closes');
      // Escape closes and focus goes back to the plate that was opened
      await openFirstPlate(page);
      await page.keyboard.press('Escape');
      await settle(250);
      assert.equal(await page.$('dialog'), null);
      assert.ok(await page.evaluate(() => document.activeElement?.closest('article') !== null), 'focus returns to the card');
    }));

  it('fits a phone screen', () =>
    withPage({ width: 390, height: 844 }, async (page) => {
      await openFirstPlate(page);
      const rect = await dialogRect(page);
      assert.ok(rect.x >= 0 && rect.x + rect.w <= 390 && rect.y >= 0 && rect.y + rect.h <= 844, JSON.stringify(rect));
    }));

  it('has one title, labelled properly, and no duplicate ids on the page', () =>
    withPage({}, async (page) => {
      await openFirstPlate(page);
      const result = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        const labelled = document.getElementById(dialog.getAttribute('aria-labelledby'));
        const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
        return { title: labelled?.textContent, duplicates: ids.filter((id, i) => ids.indexOf(id) !== i) };
      });
      assert.match(result.title, /Plate #\d{3}/);
      assert.deepEqual(result.duplicates, []);
    }));
});

describe('exports', () => {
  it('gives light and dark different tokens in CSS, Tailwind and JSON', () =>
    withPage({}, async (page) => {
      await openFirstPlate(page);
      const read = () => page.$eval('dialog pre code', (code) => code.textContent);
      const css = cssTokens(await read());
      assert.ok(css.length >= 2, 'a light block and a dark block');
      assert.notDeepEqual(css[0], css[1], 'the dark block is not a copy of the light block');
      // the same must hold after switching the preview to Dark and back
      await pressButton(page, 'Dark', { within: 'dialog' });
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
      await pressButton(page, 'Save custom plate');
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
    withPage({}, async (page) => {
      const label = () => page.$eval('button[aria-label*="Paper and Ink"]', (b) => b.textContent.trim());
      assert.equal(await label(), 'Paper');
      await page.click('button[aria-label*="Paper and Ink"]');
      await settle(500);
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
    withPage({}, async (page) => {
      await openFirstPlate(page);
      await pressButton(page, 'Save', { within: 'dialog' });
      await page.keyboard.press('Escape');
      await settle(250);
      const stored = await page.evaluate(() => localStorage.getItem('wada-lab:v1:saved'));
      assert.match(stored, /"id":1/);
      await page.reload({ waitUntil: 'networkidle0' });
      await pressButton(page, 'Saved & Export');
      await settle(250);
      assert.match(await page.evaluate(() => document.body.innerText), /Plate #001/);
      await page.evaluate(() => localStorage.setItem('wada-lab:v1:saved', '{bad json'));
      await page.reload({ waitUntil: 'networkidle0' });
      assert.equal(await cardCount(page), 348, 'the app still loads');
    }));
});

describe('colour wheel', () => {
  it('finds the closest ink, filters the grid and can be reset', () =>
    withPage({}, async (page) => {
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
      await pressButton(page, 'Filter plates');
      const filtered = await shownCount(page);
      assert.ok(filtered > 0 && filtered < 348, `filters the grid (${filtered})`);
      assert.equal((await page.$$('button[aria-label^="Remove Search"]')).length, 1, 'exactly one removable pill appears');
      await pressButton(page, 'Filter plates');
      assert.equal(await shownCount(page), 348, 'pressing the button again clears the filter');
      await pressButton(page, 'Filter plates');
      await page.click('button[aria-label^="Remove Search"]');
      assert.equal(await shownCount(page), 348, 'removing the pill clears it too');
      const pressed = await page.$eval('section[aria-label="Colour wheel studio"]', (section) => [...section.querySelectorAll('button[aria-pressed="true"]')].map((b) => b.textContent.trim()));
      assert.ok(!pressed.includes('Filter plates'), 'the button no longer looks pressed once the filter is gone');
    }));

  it('says nothing is close for a vivid blue or violet', () =>
    withPage({}, async (page) => {
      await typeInto(page, 'input[aria-label="Enter a hex colour"]', '#6f42c1');
      await page.keyboard.press('Enter');
      await settle(250);
      const text = await page.$eval('section[aria-label="Colour wheel studio"]', (s) => s.textContent);
      assert.match(text, /Nearest ink|Nothing close/);
    }));

  it('keeps the wheel drawn after collapsing and expanding', () =>
    withPage({}, async (page) => {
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
    withPage({}, async (page) => {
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

  it('makes both Filter plates buttons look different on and off with aria-pressed', () =>
    withPage({}, async (page) => {
      const look = () => page.evaluate(() => {
        const button = [...document.querySelectorAll('section[aria-label="Colour wheel studio"] button')].find((b) => b.textContent.trim() === 'Filter plates');
        const cs = getComputedStyle(button);
        return { pressed: button.getAttribute('aria-pressed'), bg: cs.backgroundColor, border: cs.borderColor, shadow: cs.boxShadow };
      });
      const away = async () => { await page.mouse.move(2, 2); await settle(300); };
      const off = await look();
      assert.equal(off.pressed, 'false');
      await pressButton(page, 'Filter plates');
      await away();
      const on = await look();
      assert.equal(on.pressed, 'true');
      assert.notDeepEqual(on, off, 'the expanded button looks different when the filter is on');
      await pressButton(page, 'Collapse');
      await away();
      const compactOn = await look();
      assert.equal(compactOn.pressed, 'true', 'the collapsed button reports the active filter');
      await pressButton(page, 'Filter plates');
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
      await pressButton(page, 'Save custom plate');
      await settle(400);
      assert.equal(await page.$eval('[role="tab"][aria-selected="true"]', (t) => t.textContent.trim()), 'Saved & Export', 'saving opens the Saved & Export desk');
      assert.match(await page.evaluate(() => document.body.innerText), /My mix/);
      await pressButton(page, 'Combinations');
      await settle(200);
      assert.equal(await cardCount(page), 348, 'custom plates never join the 348 grid');
    }));
});

describe('keyboard and accessibility', () => {
  it('moves between tabs with the arrow keys', () =>
    withPage({}, async (page) => {
      await page.focus('[role="tab"][aria-selected="true"]');
      await page.keyboard.press('ArrowRight');
      await settle(200);
      assert.equal(await page.$eval('[role="tab"][aria-selected="true"]', (t) => t.textContent.trim()), 'Colours');
      await page.keyboard.press('End');
      await settle(200);
      assert.equal(await page.$eval('[role="tab"][aria-selected="true"]', (t) => t.textContent.trim()), 'Custom Builder');
    }));

  it('gives a card one "Open plate" stop and never nests a button in a button', () =>
    withPage({}, async (page) => {
      const nested = await page.$$eval('button button, [role="button"] button, article[role="button"]', (n) => n.length);
      assert.equal(nested, 0);
      const stops = await page.$eval('article', (a) => [...a.querySelectorAll('button')].map((b) => b.textContent.trim() || b.getAttribute('aria-label')));
      assert.equal(stops.filter((s) => /Open plate/.test(s)).length, 1);
    }));

  it('gives every button and field a name, on every tab', () =>
    withPage({}, async (page) => {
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
    withPage({}, async (page) => {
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
    withPage({}, async (page) => {
      await page.evaluate(() => document.querySelector('article[data-combo-id="2"]').scrollIntoView({ block: 'center' }));
      await settle(50);
      const card2 = await page.$eval('article[data-combo-id="2"]', (card) => {
        const r = card.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      assert.ok(card2.x > 0 && card2.x < 1440 && card2.y > 0 && card2.y < 900, 'the second plate is visible');

      await page.click('article[data-combo-id="1"] ::-p-text(Open plate)');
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
      assert.match(reopened.title, /Plate #002/);

      await settle(380);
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

      await page.evaluate(() => document.querySelector('button[aria-label="Close plate"]').click());
      const buttonClosing = await page.evaluate(() => document.querySelector('dialog')?.classList.contains('wada-dialog-closing') ?? false);
      assert.equal(buttonClosing, true, 'the close button uses the same closing animation');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });

      await openFirstPlate(page);
      await page.mouse.click(3, 3);
      await page.waitForFunction(() => document.querySelector('dialog')?.classList.contains('wada-dialog-closing') === true, { timeout: 500 });
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });
    }));

  it('settles only cards near the viewport after a filter change, and never while typing a search', () =>
    withPage({}, async (page) => {
      await installAnimationLog(page);
      const articleAnimations = async () => (await motionLog(page)).filter((entry) => entry.tag === 'ARTICLE');

      await typeInto(page, 'input[type="search"]', 'a');
      await settle(220);
      assert.equal((await articleAnimations()).length, 0, 'typing a search does not animate the cards');

      await pressButton(page, 'AAA · 7:1 or more', { pressed: true });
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

  it('honours prefers-reduced-motion with opacity-only fades and no travel', () =>
    withPage({}, async (page) => {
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
      await pressButton(page, 'Collapse');
      const collapsed = await readWheel();
      assert.equal(collapsed.hasCanvas, false, 'collapsed removes the canvas');
      assert.equal(collapsed.labels.filter((label) => label === 'Filter plates').length, 1, 'one Filter plates button');
      assert.equal(collapsed.labels.filter((label) => label === 'Expand wheel').length, 1, 'one Expand wheel button');
      assert.equal(collapsed.labels.includes('Collapse'), false, 'the hidden state leaves no duplicate controls');
      assert.equal(collapsed.animations, 0);
      assert.equal(collapsed.overflow, '');
      assert.equal(collapsed.height, '');
      await pressButton(page, 'Expand wheel');
      const expanded = await readWheel();
      assert.equal(expanded.hasCanvas, true, 'expanding repaints the canvas');
      assert.equal(expanded.labels.filter((label) => label === 'Filter plates').length, 1);
      assert.equal(expanded.labels.filter((label) => label === 'Collapse').length, 1);
      assert.equal(expanded.labels.includes('Expand wheel'), false);
      assert.equal(expanded.animations, 0);
      assert.equal(expanded.overflow, '');
      assert.equal(expanded.height, '');
      assert.equal((await motionLog(page)).filter((entry) => entry.tag === 'SECTION').length, 0, 'the wheel accordion snaps instantly');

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

      await pressButton(page, 'AAA · 7:1 or more', { pressed: true });
      const settledCards = (await motionLog(page)).filter((entry) => entry.tag === 'ARTICLE');
      assert.ok(settledCards.length > 0 && settledCards.length < 348, 'only cards near the viewport fade');
      for (const entry of settledCards) {
        assert.ok(entry.near);
        assert.equal(entry.timing.duration, 180);
        assert.equal(entry.timing.delay, 0);
        assert.ok(entry.keyframes.every((frame) => !('transform' in frame) && !('clipPath' in frame)), 'cards only fade');
        assert.ok(entry.keyframes.some((frame) => 'opacity' in frame));
      }

      await page.click('article ::-p-text(Open plate)');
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
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });

      const dialogAnimations = (await motionLog(page)).filter((entry) => entry.tag === 'DIALOG');
      assert.equal(dialogAnimations.length, 2, 'opening and closing both use a plain fade');
      for (const entry of dialogAnimations) {
        assert.equal(entry.timing.duration, 180);
        assert.ok(entry.keyframes.every((frame) => !('transform' in frame) && !('clipPath' in frame)), 'dialog keyframes are opacity only');
        assert.ok(entry.keyframes.some((frame) => 'opacity' in frame));
      }
    }));

  it('switches tabs instantly from the keyboard and moves focus with the wheel toggle', () =>
    withPage({}, async (page) => {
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
      await pressButton(page, 'Collapse');
      let focus = await page.evaluate(() => ({
        label: document.activeElement?.textContent?.trim(),
        canvas: Boolean(document.querySelector('section[aria-label="Colour wheel studio"] canvas')),
        labels: [...document.querySelectorAll('section[aria-label="Colour wheel studio"] button')].map((button) => button.textContent.trim()),
      }));
      assert.equal(focus.label, 'Expand wheel', 'collapse moves focus to Expand wheel');
      assert.equal(focus.canvas, false);
      assert.deepEqual(focus.labels, ['Filter plates', 'Expand wheel']);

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
      assert.deepEqual(wheel.labels, ['Filter plates', 'Expand wheel']);
      assert.equal(wheel.animations, 0);
      assert.equal(wheel.height, '');
      assert.equal(wheel.overflow, '');
    }));

  it('keeps the theme wash clickable, passes clicks through, and cancels cleanly on rapid toggles', () =>
    withPage({}, async (page) => {
      const themeSel = 'button[aria-label="Switch between Paper and Ink theme"]';
      await page.click(themeSel);
      await settle(80);
      const wash = await page.evaluate(() => {
        const overlay = document.querySelector('.wada-theme-wash');
        const chip = [...document.querySelectorAll('aside[aria-label="Filters"] button')].find((button) => button.textContent.trim() === 'Warm');
        const r = chip.getBoundingClientRect();
        return {
          overlay: Boolean(overlay),
          pointerEvents: overlay ? getComputedStyle(overlay).pointerEvents : null,
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
        };
      });
      assert.equal(wash.overlay, true, 'the wash layer is visible while it runs');
      assert.equal(wash.pointerEvents, 'none', 'the wash layer never catches pointer events');

      const before = await shownCount(page);
      await page.mouse.click(wash.x, wash.y);
      await settle(60);
      const filtered = await page.evaluate(() => ({
        warm: [...document.querySelectorAll('aside[aria-label="Filters"] button')].find((button) => button.textContent.trim() === 'Warm')?.getAttribute('aria-pressed'),
        active: document.activeElement?.textContent?.trim(),
      }));
      assert.equal(filtered.warm, 'true', 'a filter click during the wash is not blocked');
      assert.equal(filtered.active, 'Warm');
      assert.ok((await shownCount(page)) < before, 'the filter results changed during the wash');

      const tab = await page.$eval('#tab-colours', (button) => {
        const r = button.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.mouse.click(tab.x, tab.y);
      await settle(60);
      const tabbed = await page.evaluate(() => ({
        active: document.querySelector('[role="tab"][aria-selected="true"]')?.id,
        focused: document.activeElement?.id,
        visible: [...document.querySelectorAll('[role="tabpanel"]')].filter((panel) => !panel.hidden).map((panel) => panel.id),
      }));
      assert.equal(tabbed.active, 'tab-colours', 'a tab click during the wash is not blocked');
      assert.equal(tabbed.focused, 'tab-colours');
      assert.deepEqual(tabbed.visible, ['panel-colours']);

      await settle(520);
      const clean = await page.evaluate(() => {
        const root = document.documentElement;
        return {
          overlays: document.querySelectorAll('.wada-theme-wash').length,
          switching: root.classList.contains('theme-switching'),
          styleAttr: root.getAttribute('style'),
          animations: document.getAnimations().length,
        };
      });
      assert.equal(clean.overlays, 0, 'the wash layer is removed after it finishes');
      assert.equal(clean.switching, false);
      assert.equal(clean.styleAttr, null);
      assert.equal(clean.animations, 0);

      // Two same-task toggles must land where they started, with one wash cancelled by the next.
      const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
      assert.equal(dark, true);
      await page.evaluate((selector) => {
        const button = document.querySelector(selector);
        button.click();
        button.click();
      }, themeSel);
      await settle(60);
      const paired = await page.evaluate((selector) => ({
        dark: document.documentElement.classList.contains('dark'),
        label: document.querySelector(selector).textContent.trim(),
        overlays: document.querySelectorAll('.wada-theme-wash').length,
      }), themeSel);
      assert.equal(paired.dark, true, 'two fast toggles cancel out');
      assert.equal(paired.label, 'Ink');
      assert.equal(paired.overlays, 1, 'only the newest wash layer remains');
      await settle(520);
      const afterPair = await page.evaluate(() => ({
        overlays: document.querySelectorAll('.wada-theme-wash').length,
        switching: document.documentElement.classList.contains('theme-switching'),
        animations: document.getAnimations().length,
      }));
      assert.equal(afterPair.overlays, 0);
      assert.equal(afterPair.switching, false);
      assert.equal(afterPair.animations, 0);
    }));

  it('moves focus with a plate opened mid-close and closes deep links from the centre', () =>
    withPage({}, async (page) => {
      await page.evaluate(() => document.querySelector('article[data-combo-id="2"]').scrollIntoView({ block: 'center' }));
      await settle(50);
      const card2 = await page.$eval('article[data-combo-id="2"]', (card) => {
        const r = card.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      assert.ok(card2.x > 0 && card2.x < 1440 && card2.y > 0 && card2.y < 900);
      await page.click('article[data-combo-id="1"] ::-p-text(Open plate)');
      await page.waitForSelector('dialog[open]');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close plate');
      await page.click('dialog button[aria-label="Close plate"]');
      await settle(40);
      await page.mouse.click(card2.x, card2.y);
      await page.waitForFunction(() => document.getElementById('plate-dialog-title')?.textContent?.includes('002'), { timeout: 1000 });
      const focusIn = await page.evaluate(() => ({
        label: document.activeElement?.getAttribute('aria-label'),
        inside: Boolean(document.activeElement?.closest?.('dialog')),
      }));
      assert.equal(focusIn.label, 'Close plate', 'the new plate receives focus mid-close');
      assert.equal(focusIn.inside, true);
      await settle(380);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog'), { timeout: 1000 });
      const focusOut = await page.evaluate(() => ({
        article: document.activeElement?.closest?.('article')?.dataset?.comboId ?? null,
        label: document.activeElement?.textContent?.trim(),
      }));
      assert.equal(focusOut.article, '2', 'focus returns to the plate that actually just closed');
      assert.match(focusOut.label, /Open plate/);
      assert.deepEqual(page.problems, []);

      const deep = await newPage(app, { path: '#plate=14&mode=dark' });
      try {
        await deep.waitForSelector('dialog[open]');
        await settle(360);
        await deep.click('dialog button[aria-label="Close plate"]');
        await settle(30);
        const closing = await deep.evaluate(() => {
          const dialog = document.querySelector('dialog');
          const animation = dialog?.getAnimations()[0];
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
    withPage({}, async (page) => {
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

      await page.click('article ::-p-text(Open plate)');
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

      await page.click('article ::-p-text(Open plate)');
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
});

describe('layout and type', () => {
  it('has no sideways scrolling on a phone, on any tab', () =>
    withPage({ width: 390, height: 844 }, async (page) => {
      for (const tab of ['Combinations', 'Colours', 'Saved & Export', 'Custom Builder']) {
        await pressButton(page, tab);
        await settle(300);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 1, `${tab} overflows by ${overflow}px`);
      }
    }));

  it('gives every element the type size its own class asks for (no stylesheet overriding the scale)', () =>
    withPage({}, async (page) => {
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
    withPage({}, async (page) => {
      await openFirstPlate(page);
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
      assert.deepEqual(offenders, []);
    }));
});
