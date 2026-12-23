/* Optional end-to-end checks. playwright-core belongs in an external QA environment. */
'use strict';
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { solve } = require('../tools/solver.cjs');
const { levels } = require('../src/levels.js');
const L = require('../src/engine.js');
const input = path.resolve(process.env.STUDIO_PATH || path.resolve(__dirname, '../index.html'));
const output = process.env.QA_OUT;
const widths = [320, 340, 360, 374, 375, 390, 412, 440, 480, 510, 511, 520, 600, 768, 800, 849,
  850, 851, 860, 896, 940, 1024, 1109, 1110, 1111, 1200, 1280, 1366, 1440, 1680, 1920];
if (output) fs.mkdirSync(output, { recursive: true });

async function frame(p) {
  await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
}
async function capture(p, name) {
  if (!output) return;
  await p.mouse.move(1, 1);
  await p.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); });
  await frame(p);
  await p.screenshot({ path: path.join(output, name + '.png'), animations: 'disabled', fullPage: true });
}
async function view(p, width, height = width < 851 ? 844 : 780) {
  await p.setViewportSize({ width, height });
  await frame(p);
  const issues = await p.evaluate(() => {
    const problems = [];
    const box = el => el.getBoundingClientRect();
    if (document.documentElement.scrollWidth > innerWidth) problems.push('document overflow');
    const elements = [...document.querySelectorAll('button, #board, h1, #advice, .bar, #objective, #meter, .wordmark, .download')];
    for (const el of elements) {
      const b = box(el);
      if (!b.width || !b.height) continue;
      const id = el.id || el.tagName + el.className;
      if (b.x < -.6 || b.right > innerWidth + .6) problems.push(id + ' outside viewport');
      if (el.scrollWidth > el.clientWidth + 2) problems.push(id + ' clipped: ' + el.scrollWidth + ' > ' + el.clientWidth);
    }
    for (const sel of ['header', 'nav', '#tools', '#victory', '.modes', '.history', '.group']) {
      for (const row of document.querySelectorAll(sel)) {
        const rects = [...row.children].map(box).filter(r => r.width > 0);
        for (let i = 1; i < rects.length; i++) {
          if (rects[i].left < rects[i - 1].right - .6) problems.push('overlap ' + sel);
        }
      }
    }
    const rect = sel => box(document.querySelector(sel));
    if (rect('#objective').bottom > rect('#advice').top + .5) problems.push('text overlaps');
    if (rect('header').bottom - 10 > rect('#board').top) problems.push('header overlaps board');
    if (Math.abs(rect('#board').height - rect('#board').width) > .6) problems.push('not square');
    const bar = rect('.bar'), tools = rect('#tools').width ? rect('#tools') : rect('#victory');
    if (tools.right > bar.right || tools.left < bar.left) problems.push('tools escaped');
    return problems;
  });
  assert.deepEqual(issues, [], width + '×' + height + ' ' + JSON.stringify(issues));
}
async function edgeXY(p, index, id) {
  const g = L.graph(levels[index].spec), edge = g.edges[id];
  const b = await p.locator('#board').boundingBox(), side = g.n * 100 + 84;
  return [
    b.x + (42 + edge.c * 100 + (edge.vertical ? 0 : 50)) * b.width / side,
    b.y + (42 + edge.r * 100 + (edge.vertical ? 50 : 0)) * b.height / side
  ];
}
async function state(p) {
  return p.locator('.edge').evaluateAll(edges => edges.map(e => e.classList.contains('on') ? 1 : e.classList.contains('blocked') ? 2 : 0));
}
async function choose(p, index) {
  await p.click('#atlas'); await p.click('[data-level="' + index + '"]');
  await frame(p);
}
async function finish(p, index, touch) {
  const level = levels[index], g = L.graph(level.spec);
  const expected = L.outline(g, solve(level.spec).solutions[0]);
  const b = await state(p);
  assert.ok(b.every((e, id) => e !== 1 || e === expected[id]));
  for (const edge of g.edges) {
    if (expected[edge.id] !== L.PATH || b[edge.id] === L.PATH) continue;
    const xy = await edgeXY(p, index, edge.id);
    if (touch) await p.touchscreen.tap(...xy);
    else await p.mouse.click(...xy);
  }
  assert.deepEqual((await state(p)).map(v => v === 1 ? 1 : 0), expected, 'route mismatch: ' + index);
  assert.equal(await p.locator('.lit').count(), g.total);
  assert.ok(await p.isVisible('#victory'));
}
async function checkCard(p, name, expected) {
  await p.click('#postcard');
  assert.ok(await p.isVisible('#content canvas'));
  assert.equal(await p.locator('.download').getAttribute('download'), expected);
  await capture(p, name);
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('.download')]);
  assert.equal(file.suggestedFilename(), expected);
  const data = fs.readFileSync(await file.path());
  assert.deepEqual([...data.slice(0, 8)], [137,80,78,71,13,10,26,10]);
  assert.equal(data.readUInt32BE(16), 1800); assert.equal(data.readUInt32BE(20), 1200);
  assert.ok(data.length > 100000);
  if (output) await file.saveAs(path.join(output, expected));
  await p.keyboard.press('Escape');
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXE, headless: true });
  const errors = [], requests = [];
  async function page(options = {}, blocked = false) {
    const p = await browser.newPage({
      acceptDownloads: true, viewport: { width: 1440, height: 900 }, locale: 'en-US',
      reducedMotion: 'reduce', ...options
    });
    p.setDefaultTimeout(8000);
    p.on('request', r => { if (/^https?:/i.test(r.url())) requests.push(r.url()); });
    p.on('pageerror', e => errors.push(e.message));
    await p.context().setOffline(true);
    if (blocked) await p.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Denied'); } });
    });
    await p.goto(pathToFileURL(input).href);
    await p.waitForSelector('[data-edge]', { state: 'attached' }); await frame(p);
    return p;
  }
  try {
    const p = await page();
    const click = id => p.click('#' + id), txt = id => p.locator('#' + id).innerText();
    assert.equal(await txt('title'), 'First Light');
    assert.equal(await txt('lit'), '5 / 12 lit');
    assert.ok(await p.locator('html.still').count());
    await capture(p, 'desktop-en');
    await click('motion'); assert.equal(await p.locator('html.still').count(), 0);
    await click('motion'); await click('sound');
    assert.equal(await p.locator('#sound').getAttribute('title'), 'Mute sound'); await click('sound');
    await click('help'); assert.match(await txt('content'), /one closed loop/);
    await p.keyboard.press('Escape');
    const initial = await state(p);
    await click('atlas'); await click('progressCode');
    const backup = await p.inputValue('#progressField');
    await click('close');
    await p.focus('#board'); await p.keyboard.press('x');
    const edited = await state(p);
    assert.notDeepEqual(edited, initial);
    await click('atlas'); await click('progressCode');
    await p.fill('#progressField', backup); await click('loadProgress');
    assert.ok(await p.isVisible('#confirmProgress'));
    assert.deepEqual(await state(p), edited);
    await click('cancelProgress'); assert.ok(!await p.isVisible('#confirmProgress'));
    await p.fill('#progressField', backup); await click('loadProgress');
    await p.fill('#progressField', 'LL1:bad'); assert.ok(!await p.isVisible('#confirmProgress'));
    await click('loadProgress'); assert.match(await txt('progressFeedback'), /invalid/);
    await p.fill('#progressField', backup); await click('loadProgress'); await click('confirmProgress');
    assert.deepEqual(await state(p), initial); assert.ok(await p.isDisabled('#undo'));
    await p.reload(); await p.waitForSelector('[data-edge]', { state: 'attached' });
    assert.deepEqual(await state(p), initial, 'the selected board must come from the backup, not the old log');
    await p.focus('#board'); await p.keyboard.press('Space');
    assert.equal((await state(p))[0], 0);
    await p.keyboard.press('r'); await p.keyboard.press('x');
    assert.equal((await state(p))[20], 2);
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter');
    assert.equal((await state(p))[21], 1); assert.match(await txt('readout'), /Vertical/);
    await p.keyboard.press('Delete'); assert.equal((await state(p))[21], 0);
    await p.keyboard.press('Control+z'); assert.equal((await state(p))[21], 1);
    await p.keyboard.press('Control+Shift+z'); assert.equal((await state(p))[21], 0);
    await click('reset'); assert.deepEqual(await state(p), initial);
    await click('undo'); assert.equal((await state(p))[20], 2);
    await click('redo'); assert.deepEqual(await state(p), initial);
    await p.mouse.click(...await edgeXY(p, 0, 16), { button: 'right' });
    assert.equal((await state(p))[16], 2);
    await click('hint'); assert.match(await txt('message'), /Clear/);
    assert.equal((await state(p))[16], 2);
    await click('dismiss'); assert.equal(await p.locator('.suggested').count(), 0);
    await click('hint'); await click('hint'); assert.deepEqual(await state(p), initial);
    await p.mouse.click(...await edgeXY(p, 0, 6));
    assert.ok(await p.locator('#advice.warn').count()); await click('undo');
    await p.mouse.move(...await edgeXY(p, 0, 16)); await p.mouse.down();
    await p.mouse.move(...await edgeXY(p, 0, 18), { steps: 7 }); await p.mouse.up();
    assert.deepEqual((await state(p)).slice(16, 19), [1, 1, 1]);
    await click('undo'); assert.deepEqual(await state(p), initial);
    await click('redo'); const partial = await state(p);
    await click('lang'); assert.equal(await txt('title'), '初灯渡');
    await p.reload(); await p.waitForSelector('[data-edge]', { state: 'attached' });
    assert.deepEqual(await state(p), partial); assert.equal(await txt('title'), '初灯渡');
    await capture(p, 'desktop-zh');
    await choose(p, 1); await choose(p, 0); assert.deepEqual(await state(p), partial);
    await finish(p, 0, false);
    await capture(p, 'victory-zh');
    await checkCard(p, 'preview-zh', 'lanternloop-01-zh.png');
    await click('next'); assert.equal(await txt('title'), '芦苇岸');
    await click('atlas'); assert.equal(await p.locator('.finished').count(), 1);
    await capture(p, 'map-zh'); await click('close');
    await choose(p, 0); assert.ok(await p.isVisible('#victory'));
    for (const w of [320, 390, 511, 851, 1111, 1280]) await view(p, w);
    await click('replay'); assert.deepEqual(await state(p), initial);
    await click('undo'); assert.ok(await p.isVisible('#victory'));
    await click('lang');
    for (const w of [320, 390, 511, 851, 1111, 1280]) await view(p, w);
    await choose(p, 22);
    for (let lang = 0; lang < 2; lang++) {
      for (const w of widths) await view(p, w);
      for (const [w, h] of [[851, 680], [1280, 650], [1366, 695], [1024, 1366], [844, 390], [1280, 720]]) await view(p, w, h);
      await click('lang');
    }
    await view(p, 1440, 900);
    await choose(p, 23); await capture(p, 'snow-en');
    await finish(p, 23, false);
    await checkCard(p, 'preview-en', 'lanternloop-24-en.png');
    await click('next'); assert.ok(await p.isVisible('dialog'));
    assert.equal(await p.locator('.finished').count(), 2); await click('close');

    if (process.env.FULL_TOUR === '1') {
      // Replay every other village with real pointer clicks, without reading the game's witness.
      for (let i = 1; i < levels.length - 1; i++) {
        await choose(p, i); await finish(p, i, false);
      }
      await click('atlas');
      assert.equal(await p.locator('.finished').count(), levels.length);
      await click('close');
      assert.match(await txt('message'), /All 24/);
      console.log('PASS: complete 24-village browser tour.');
    }
    const mobile = await page({ hasTouch: true, isMobile: true, locale: 'zh-CN', viewport: { width: 390, height: 844 } }, true);
    assert.equal(await mobile.locator('#title').innerText(), '初灯渡');
    await capture(mobile, 'phone-zh');
    await mobile.tap('#mark'); await mobile.touchscreen.tap(...await edgeXY(mobile, 0, 16));
    assert.equal((await state(mobile))[16], 2);
    await mobile.tap('#undo'); await mobile.tap('#draw'); await mobile.tap('#hint');
    assert.equal(await mobile.locator('.suggested').count(), 1);
    await mobile.tap('#hint'); assert.notDeepEqual(await state(mobile), initial);
    await mobile.tap('#reset');
    await finish(mobile, 0, true); await mobile.tap('#next');
    await mobile.tap('#atlas'); assert.match(await mobile.locator('#content').innerText(), /存储不可用/);
    await mobile.tap('[data-level="23"]'); await mobile.tap('#lang');
    await capture(mobile, 'phone-en');
    await finish(mobile, 23, true);
    assert.deepEqual(requests, []); assert.deepEqual(errors, []);
    console.log('PASS:', path.basename(input), widths.length, 'widths × 2 locales + landscape/tablet, keyboard, drag, touch, history, hints, conflicts, all settings, saved/denied storage, solved first and last levels by mouse and touch, 2 PNG downloads, zero HTTP(S) or page errors.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
