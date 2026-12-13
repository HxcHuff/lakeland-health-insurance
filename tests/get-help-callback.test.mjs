import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { chromium } from 'playwright';

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH ||
  (existsSync(chrome) ? chrome : '/usr/local/bin/google-chrome');
const html = readFileSync(new URL('../get-help/index.html', import.meta.url));
const intake = readFileSync(new URL('../js/get-help-intake.js', import.meta.url));

async function intakePage(t) {
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://lhi.test' || route.request().method() !== 'GET') return route.abort();
    if (url.pathname === '/get-help/') return route.fulfill({ body: html, contentType: 'text/html; charset=utf-8' });
    if (url.pathname === '/js/get-help-intake.js') return route.fulfill({ body: intake, contentType: 'application/javascript' });
    return route.abort();
  });
  return page;
}

test('Get Help reflects licensed state links and preserves out-of-area Medicare routing', async t => {
  const page = await intakePage(t);
  const states = {
    AL: 'Alabama', IA: 'Iowa', LA: 'Louisiana', MD: 'Maryland', MI: 'Michigan', MS: 'Mississippi',
    NE: 'Nebraska', NJ: 'New Jersey', OH: 'Ohio', OK: 'Oklahoma', TN: 'Tennessee', TX: 'Texas'
  };
  for (const [state, name] of Object.entries(states)) {
    await page.goto('https://lhi.test/get-help/?state=' + state + '&intent=medicare');
    assert.ok((await page.locator('#form-title').textContent()).includes(name));
    assert.ok((await page.locator('#zipCodeHelp').textContent()).includes(name));
    assert.equal(await page.locator('#normalizedIntentInput').inputValue(), 'medicare');
    assert.equal(await page.locator('#medicareGenericTpmoDisclaimer').isVisible(), true);
    assert.equal(await page.locator('#floridaTpmoInventoryNote').isVisible(), false);
  }
  await page.locator('#zipCode').fill('48201');
  assert.match(await page.locator('#zipCodeHelp').textContent(), /Michigan/);
  assert.equal(await page.locator('#coverageStateInput').inputValue(), 'MI');
  await page.goto('https://lhi.test/get-help/?state=CA&intent=medicare');
  assert.equal(await page.locator('#normalizedIntentInput').inputValue(), 'under-65');
  assert.equal(await page.locator('#outOfStateMedicareNote').isVisible(), true);
  assert.doesNotMatch(await page.locator('#zipCodeHelp').textContent(), /Florida|California/);
});

test('Get Help exposes preferences without inferring timing or permission', async t => {
  const page = await intakePage(t);
  await page.goto('https://lhi.test/get-help/?intent=under-65&state=FL');
  await page.locator('#zipCode').fill('33805');
  await page.locator('#step1ContinueButton').click();
  const timing = page.locator('#needTiming');
  const method = page.locator('#preferredContact');
  const time = page.locator('#bestTimeToReach');
  const hasTiming = () => page.locator('#leadForm').evaluate(form => new FormData(form).has('need_timing'));
  for (const field of [timing, method, time]) {
    assert.ok(await field.isVisible());
    assert.ok(await field.evaluate(el => el.labels.length && !el.closest('details')));
  }
  assert.equal(await hasTiming(), false);
  await method.selectOption('Text message');
  await time.selectOption('Evening');
  assert.equal(await page.locator('#leadForm input[type=checkbox]:checked').count(), 0);
  await timing.selectOption('Within 30 days');
  assert.equal(await hasTiming(), true);
  await timing.selectOption('');
  assert.equal(await hasTiming(), false);
  await page.locator('.step2-summary-edit').click();
  await page.locator('#step1ContinueButton').click();
  assert.equal(await method.inputValue(), 'Text message');
  assert.equal(await time.inputValue(), 'Evening');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
});
