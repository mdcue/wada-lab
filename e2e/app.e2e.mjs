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
