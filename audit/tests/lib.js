const path = require('path');
// Playwright: local install (npm i playwright) or global install (npm i -g playwright).
function loadPlaywright() {
  try { return require('playwright'); } catch (e) {
    const root = require('child_process').execSync('npm root -g').toString().trim();
    return require(path.join(root, 'playwright'));
  }
}
const { chromium } = loadPlaywright();
const DIR = __dirname;
const fileUrl = name => 'file:///' + path.join(DIR, name).replace(/\\/g, '/');

async function launch({ headless = true, gpu = true } = {}) {
  const args = gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] : [];
  return chromium.launch({ headless, args });
}
async function open(browser, { file = 'inst.html', viewport = { width: 1280, height: 720 }, dpr = 1, mobile = false, touch = false } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  const t0 = Date.now();
  await page.goto(fileUrl(file));
  await page.waitForFunction(() => window.__wickwood, null, { timeout: 60000 });
  const loadWall = Date.now() - t0;
  return { ctx, page, errors, loadWall };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = { launch, open, sleep, DIR, fileUrl, chromium };
