import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { chromium } from 'playwright';

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH ||
  (existsSync(chrome) ? chrome : '/usr/local/bin/google-chrome');
const origin = 'https://lhi.test';
const root = new URL('../', import.meta.url);
const campaigns = ['lp/aca/index.html', 'lp/medicare/index.html', 'lp/gap/index.html',
  'aca-2027-check/index.html', 'medicare-2027-check/index.html',
  'aca-health-insurance-agent-polk-county-fl/index.html', 'aca-health-insurance-lakeland-fl/index.html',
  'medicare/index.html', 'aca-subsidy-estimator/index.html'];
const pages = ['index.html', 'medicare-broker-lakeland-fl/index.html',
  'blog/adventhealth-unitedhealthcare-florida-2027.html', 'blog/watson-clinic-humana-2027.html',
  'health-protector-guard/guard-4000/index.html', 'small-business-choice-ichra-lakeland-fl/index.html'];

async function offlinePage(t) {
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  const page = await browser.newPage({
    serviceWorkers: 'block', timezoneId: 'America/Los_Angeles', reducedMotion: 'reduce', viewport: { width: 390, height: 844 }
  });
  const privateCalls = [];
  t.after(() => assert.deepEqual(privateCalls, [], 'public pages must work without a private desk'));
  await page.clock.setFixedTime(new Date('2026-12-11T22:00:00-05:00'));
  await page.route('**/*', route => {
    const { origin: host, pathname } = new URL(route.request().url());
    if (host !== origin || route.request().method() !== 'GET') return route.abort();
    const file = pathname.slice(1);
    if (file === '.netlify/functions/desk-status' || file === '.netlify/functions/callback-desk') {
      privateCalls.push(file);
      return route.abort();
    }
    if (!pages.includes(file) && !campaigns.includes(file) && !/^(?:js|css)\/[\w-]+\.(?:js|css)$/.test(file)) return route.abort();
    return route.fulfill({ path: new URL(file, root).pathname });
  });
  return page;
}

test('quick forms offer one optional callback field, keep neutral coverage and preserve consent', async t => {
  const page = await offlinePage(t);
  for (const file of pages) {
    if (file === 'index.html' || file.startsWith('medicare-broker-')) {
      assert.match(readFileSync(new URL(file, root), 'utf8'), /<input type="hidden" name="best_time_to_reach" value="">/);
    }
    await page.goto(origin + '/' + file);
    const form = page.locator('form[data-lhi-site-lead-form]');
    const time = form.locator('[name="best_time_to_reach"]');
    assert.equal(await time.count(), 1, file);
    assert.ok(await time.isVisible(), file);
    assert.ok(await time.evaluate(el => el.labels.length && !el.required));
    assert.equal(await time.inputValue(), '');
    assert.deepEqual(await time.locator('option').evaluateAll(options => options.map(o => o.value)),
      ['', 'Morning', 'Afternoon', 'Evening']);
    await time.selectOption('Evening');
    assert.match(await form.innerText(), /Weekday evenings until 6:30 p.m. Eastern/);
    assert.deepEqual(await form.evaluate(el => new FormData(el).getAll('best_time_to_reach')), ['Evening']);
    assert.equal(await form.locator('[name="consent"]').isChecked(), false);
    assert.equal(await form.locator('[name="coverage_status"]').inputValue(),
      file.includes('ichra') ? '' : 'not_sure', file);
    assert.equal(await form.locator('[data-callback-note]').count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), file);
  }
});

test('Step 1 ZIP or category changes preserve explicit plan choices', async t => {
  const page = await offlinePage(t);
  await page.goto(origin + '/blog/watson-clinic-humana-2027.html');
  const coverage = page.locator('form[data-lhi-site-lead-form] [name="coverage_status"]');
  await page.locator('[data-step1-zip]').fill('33805');
  assert.equal(await coverage.inputValue(), 'not_sure');
  await page.locator('.lhi-lead-hero__extras-toggle').click();
  await coverage.selectOption('medicare_supplement');
  await page.locator('[data-step1-intent]').selectOption('provider-check');
  assert.equal(await coverage.inputValue(), 'medicare_supplement');
});

test('mobile callback action follows Eastern hours, preserves tracking links and focuses the form', async t => {
  const page = await offlinePage(t);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(origin + '/blog/adventhealth-unitedhealthcare-florida-2027.html');
  const bar = page.locator('#lhi-lead-sticky-bar');
  const quote = bar.locator('[data-lhi-sticky-quote]');
  await page.waitForFunction(() => window.LHICallbackHours?.current().mode === 'offline', null, { timeout: 4000 });
  const review = page.locator('.lhi-aca-review');
  await page.waitForSelector('#lhi-lead-sticky-bar[data-review-in-view]', { state: 'attached' });
  assert.ok(await quote.isHidden(), 'no duplicate sticky actions above the fold');
  assert.ok(await review.locator('a').first().evaluate(a => a.hasAttribute('data-review-callback')));
  assert.equal(await review.locator('a').last().getAttribute('href'), 'tel:+18636403102');
  await review.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().bottom + 80));
  await quote.waitFor({ state: 'visible' });
  assert.match(await page.locator('form[data-lhi-site-lead-form] [data-callback-note]').textContent(), /Saturday at 9:30 AM ET/);
  const links = () => bar.locator('a').evaluateAll(actions => actions.map(a => a.href).sort());
  const routes = await links();
  await quote.focus();
  for (const mode of ['available', 'unknown', 'offline']) {
    await page.evaluate(mode => document.dispatchEvent(new CustomEvent('lhi:desk-change', { detail: { mode } })), mode);
    assert.equal(await review.locator('a').first().getAttribute('href'),
      mode === 'available' ? 'tel:+18636403102' : '#lhi-site-lead-form');
    assert.equal(await quote.innerText(), mode === 'available' ? 'Get quote' : 'Request callback');
    assert.equal(await bar.locator('a').first().innerText(), mode === 'available' ? 'Call David' : 'Request callback');
    assert.ok(await quote.evaluate(el => document.activeElement === el));
    assert.deepEqual(await links(), routes);
  }
  assert.ok(await bar.locator('a').evaluateAll(actions => actions.every(a =>
    a.offsetWidth >= 44 && a.offsetHeight >= 44 && a.getBoundingClientRect().right <= innerWidth)));
  assert.ok(await quote.evaluate(el => {
    const bounds = el.getBoundingClientRect();
    return document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2) === el;
  }));
  assert.ok(await page.locator('form[data-lhi-site-lead-form] [name="phone"]').evaluate(el =>
    el.offsetWidth >= 210 && el.offsetWidth === el.form.elements.best_time_to_reach.offsetWidth));
  await quote.focus();
  await page.keyboard.press('Enter');
  assert.ok(await page.evaluate(() => {
    const field = document.activeElement;
    const bounds = field.getBoundingClientRect();
    return field.name === 'full_name' && document.elementFromPoint(bounds.left + 10, bounds.top + 10) === field;
  }));
});

test('campaign and dedicated forms load one shared clock with neutral timing', async t => {
  const page = await offlinePage(t);
  for (const file of campaigns) {
    await page.goto(origin + '/' + file);
    await page.waitForFunction(() => window.LHICallbackHours?.current().mode === 'offline', null, { timeout: 10000 });
    const form = page.locator('form[data-funnel-event="Lead"]').first();
    assert.equal(await page.locator('script[data-callback-hours]').count(), 1, file);
    assert.match(await form.locator('[data-callback-note]').textContent(), /Saturday at 9:30 AM ET/, file);
    const time = form.locator('select[name="best_time_to_reach"]');
    assert.equal(await time.inputValue(), '', file);
    assert.ok(await time.evaluate(el => !el.required && Boolean(el.labels.length)), file);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), file);
  }
});

test('automatic hours handle close, reopening, Sunday and daylight savings across visitor time zones', async t => {
  const page = await offlinePage(t);
  await page.goto(origin + '/index.html');
  await page.waitForFunction(() => Boolean(window.LHICallbackHours));
  for (const [at, expected] of [
    ['2026-12-11T18:29:00-05:00', 'Call David'],
    ['2026-12-11T18:30:00-05:00', 'Saturday at 9:30 AM ET'],
    ['2026-12-12T09:30:00-05:00', 'Call David'],
    ['2026-12-12T15:30:00-05:00', 'Monday at 8:30 AM ET'],
    ['2026-12-13T11:00:00-05:00', 'Monday at 8:30 AM ET'],
    ['2026-03-07T18:30:00-05:00', 'Monday at 8:30 AM ET'],
    ['2026-10-31T19:00:00-04:00', 'Monday at 8:30 AM ET'],
    ['2026-12-14T08:30:00-05:00', 'Call David']
  ]) {
    await page.clock.setFixedTime(new Date(at));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const note = await page.locator('[data-callback-note]').first().textContent();
    assert.ok(note.includes(expected), at + ' gave ' + note);
  }
});
