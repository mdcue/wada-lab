// Helpers for the browser tests. They use puppeteer-core with the Chrome or Edge you already have installed,
// so nothing is downloaded. Set CHROME_PATH to use a different browser.
import { existsSync } from 'node:fs';
import { preview } from 'vite';
import puppeteer from 'puppeteer-core';

const candidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  `${process.env.LOCALAPPDATA ?? ''}\\Google\\Chrome\\Application\\chrome.exe`,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

export function findBrowser() {
  const found = candidates.find((path) => path && existsSync(path));
  if (!found) throw new Error('No Chrome or Edge found. Install one, or set CHROME_PATH to its full path.');
  return found;
}

export async function startApp() {
  const server = await preview({ preview: { port: 0, host: '127.0.0.1', open: false }, logLevel: 'error' });
  const url = server.resolvedUrls?.local?.[0];
  if (!url) throw new Error('Could not start the preview server. Run "npm run build" first.');
  const browser = await puppeteer.launch({
    executablePath: findBrowser(),
    headless: process.env.E2E_HEADLESS === 'shell' ? 'shell' : true,
    args: ['--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4'].concat(process.env.CI || process.env.E2E_NO_SANDBOX || process.getuid?.() === 0 ? ['--no-sandbox'] : []),
    defaultViewport: { width: 1440, height: 900 },
  });
  return {
    url,
    browser,
    async close() {
      await browser.close();
      await new Promise((resolve) => server.httpServer.close(resolve));
    },
  };
}

/** A fresh page that records console problems and every request, so tests can assert on them. */
export async function newPage(app, { width = 1440, height = 900, path = '' } = {}) {
  const context = await app.browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width, height });
  page.problems = [];
  page.requests = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) page.problems.push(`${message.type()}: ${message.text()}`);
  });
  page.on('pageerror', (error) => page.problems.push(`pageerror: ${error.message}`));
  page.on('request', (request) => page.requests.push(request.url()));
  page.closeAll = () => context.close();
  await page.goto(app.url + path, { waitUntil: 'networkidle0' });
  return page;
}

export const settle = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

/** Click the button (optionally only those with aria-pressed) whose text is exactly `text`. */
export async function pressButton(page, text, { pressed = false, within = 'body' } = {}) {
  const handle = await page.evaluateHandle(
    (text, pressed, within) =>
      [...document.querySelector(within).querySelectorAll('button')].find(
        (button) => button.textContent.trim() === text && (!pressed || button.hasAttribute('aria-pressed')) && !button.disabled,
      ),
    text,
    pressed,
    within,
  );
  const element = handle.asElement();
  if (!element) throw new Error(`No enabled button "${text}"`);
  await element.click();
  await settle(120);
}

export async function shownCount(page) {
  const text = await page.evaluate(() => [...document.querySelectorAll('p')].map((p) => p.textContent).find((t) => /Showing \d+ of 348/.test(t)) ?? '');
  const match = /Showing (\d+) of 348/.exec(text);
  if (!match) throw new Error('No "Showing N of 348" line found');
  return Number(match[1]);
}

/** Replace the contents of a field the way a person would: focus it, select everything, type. */
export async function typeInto(page, selector, text) {
  await page.focus(selector);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.$eval(selector, (element) => element.select());
  await page.keyboard.type(text);
}

export const cardCount = (page) => page.$$eval('article', (cards) => cards.length);
export const openFirstPlate = async (page) => {
  await page.click('article ::-p-text(Open palette)');
  await page.waitForSelector('dialog[open]');
  await settle(440);
};
export const dialogRect = (page) =>
  page.$eval('dialog', (dialog) => {
    const r = dialog.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  });
