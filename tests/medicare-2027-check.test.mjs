import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';

const CHROME_PATH =
  process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH ||
  (existsSync('/usr/local/bin/google-chrome')
    ? '/usr/local/bin/google-chrome'
    : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const HTML = readFileSync(resolve(ROOT, 'medicare-2027-check/index.html'), 'utf8');
const ACA_HTML = readFileSync(resolve(ROOT, 'aca-2027-check/index.html'), 'utf8');
const HEADERS = readFileSync(resolve(ROOT, '_headers'), 'utf8');
const SITEMAP = readFileSync(resolve(ROOT, 'sitemap.xml'), 'utf8');

const V2_SMS_SNIPPET =
  'By checking this box, I give my prior express consent for Lakeland Health Insurance (David Huff, licensed insurance agent) to send text messages about this request to the mobile number I entered above.';
const META_DESCRIPTION =
  'Request help checking whether your doctors appear in 2027 Medicare plan directories (Turning 65, Special Enrollment, Medigap, or Jan 1 to Mar 31 Medicare Advantage Open Enrollment). A local Lakeland agent will review your options.';

test('medicare-2027-check and aca-2027-check are noindex demand-gen routes excluded from sitemap but Meta PageView eligible', () => {
  assert.match(HTML, /<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(HTML, /<link rel="canonical"/);
  assert.match(HTML, /<meta name="meta-audience-eligible" content="pageview">/);
  assert.doesNotMatch(SITEMAP, /medicare-2027-check/);
  assert.match(HEADERS, /\/medicare-2027-check\/\n\s+X-Robots-Tag: noindex, nofollow/);

  assert.match(ACA_HTML, /<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(ACA_HTML, /<link rel="canonical"/);
  assert.match(ACA_HTML, /<meta name="meta-audience-eligible" content="pageview">/);
  assert.doesNotMatch(SITEMAP, /aca-2027-check/);
  assert.match(HEADERS, /\/aca-2027-check\/\n\s+X-Robots-Tag: noindex, nofollow/);
});

test('medicare-2027-check mobile-first hero and four-field get-help v2 form', () => {
  assert.match(HTML, /Is your doctor still in your 2027 Medicare plan\?/);
  assert.match(HTML, new RegExp(META_DESCRIPTION.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(HTML, /property="og:description" content="[^"]*Jan 1 to Mar 31 Medicare Advantage Open Enrollment/);
  assert.match(HTML, /name="twitter:description" content="[^"]*Jan 1 to Mar 31 Medicare Advantage Open Enrollment/);
  assert.match(
    HTML,
    /A local Lakeland agent will check your doctors for you\. A review is not enrollment or a network guarantee\./
  );
  assert.match(HTML, /data-page-key="medicare-2027-check"/);
  assert.doesNotMatch(HTML, /paid-landing-page/);
  assert.doesNotMatch(HTML, /m27-mobile-jump/);
  assert.match(HTML, /<label for="medicare2027Name">Your name<\/label>/);
  assert.doesNotMatch(HTML, /placeholder="33805"/);
  const form = HTML.match(/<form[^>]*data-sitelink-lead-form[\s\S]*?<\/form>/);
  assert.ok(form, 'get-help sitelink form is present');
  const markup = form[0];
  assert.match(markup, /name="get-help"/);
  assert.match(markup, /name="consent_text_version" value="get-help-2026-09-29-v2"/);
  assert.match(markup, /name="consent_page" value="\/medicare-2027-check\/"/);
  assert.match(markup, /name="source_page_key" value="medicare-2027-check"/);
  assert.match(markup, /name="content_name" value="first_party_lead"/);
  assert.match(markup, /name="line_of_business" value="medicare"/);
  assert.match(markup, /name="_subject" value="New Lead: Medicare 2027 doctor check"/);
  assert.match(markup, /name="full_name"/);
  assert.match(markup, /name="phone"[^>]*required/);
  assert.match(markup, /name="zip_code"/);
  assert.match(markup, /name="providers"/);
  assert.match(markup, /name="consent_request" value="yes"/);
  assert.match(markup, new RegExp(V2_SMS_SNIPPET.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.ok(
    markup.indexOf('name="consent_request"') < markup.indexOf('Check my doctors'),
    'consent block must appear before submit button (get-help order)'
  );
  assert.match(markup, /class="cta-button m27-submit" type="submit">Check my doctors<\/button>/);
  assert.doesNotMatch(markup, /name="email"/);
  assert.doesNotMatch(markup, /preferred_contact_method/);
  assert.doesNotMatch(markup, /name="consent_email"/);
  assert.doesNotMatch(markup, /<input type="hidden" name="consent_call"/);
  assert.doesNotMatch(markup, /<input type="hidden" name="consent_sms"/);
  assert.match(markup, /type="checkbox" name="consent_call"/);
  assert.match(markup, /type="checkbox" name="consent_sms"/);
  assert.doesNotMatch(markup, /lp-medicare-lead/);
  assert.match(markup, /data-sitelink-inline-thank-you/);
});

test('aca-2027-check mobile-first hero and four-field get-help v2 form', () => {
  assert.match(ACA_HTML, /Are your doctors &amp; hospital in your 2027 ACA plan\?/);
  const subheads = [...ACA_HTML.matchAll(/<p class="m27-subhead">([\s\S]*?)<\/p>/g)];
  assert.equal(subheads.length, 2, 'Florida and Ohio ACA landing variants');
  for (const [, subhead] of subheads) {
    assert.match(subhead, /For January 1 coverage, .*enroll by December 22/i);
    assert.match(subhead, /Open Enrollment ends January 31/);
  }
  assert.match(ACA_HTML, /November 1, 2026 through January 31, 2027/);
  assert.match(ACA_HTML, /December 23 through January 31 generally start February 1/);
  assert.doesNotMatch(ACA_HTML, /\b(?:Dec(?:ember)? 1[56]|Jan(?:uary)? 15)\b/);
  assert.match(ACA_HTML, /data-page-key="aca-2027-check"/);
  assert.doesNotMatch(ACA_HTML, /site-template\.css/);
  assert.doesNotMatch(ACA_HTML, /m27-mobile-jump/);
  assert.match(ACA_HTML, /<label for="aca2027Name">Your name<\/label>/);
  assert.doesNotMatch(ACA_HTML, /placeholder="33805"/);
  const form = ACA_HTML.match(/<form[^>]*data-sitelink-lead-form[\s\S]*?<\/form>/);
  assert.ok(form, 'get-help sitelink form is present on aca-2027-check');
  const markup = form[0];
  assert.match(markup, /name="get-help"/);
  assert.match(markup, /name="consent_text_version" value="get-help-2026-09-29-v2"/);
  assert.match(markup, /name="consent_page" value="\/aca-2027-check\/"/);
  assert.match(markup, /name="source_page_key" value="aca-2027-check"/);
  assert.match(markup, /name="normalized_intent" value="aca"/);
  assert.match(markup, /name="line_of_business" value="ACA Marketplace"/);
  assert.match(markup, new RegExp(V2_SMS_SNIPPET.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(markup, /class="cta-button m27-submit" type="submit">Check my 2027 options<\/button>/);
});

test('medicare-2027-check avoids site-template.css (layout isolated to page styles)', () => {
  assert.doesNotMatch(HTML, /site-template\.css/);
});

test('medicare-2027-check trust bullets and TPMO disclosure ids', () => {
  assert.match(HTML, /Local Lakeland agent/);
  assert.match(HTML, /Compares plans from multiple carriers/);
  assert.match(HTML, /Help comparing 2027 plans for your doctors and prescriptions/);
  assert.match(HTML, /id="medicareTpmoDisclaimer"/);
  assert.match(HTML, /id="floridaTpmoInventoryNote"/);
  assert.match(HTML, /id="medicareGenericTpmoDisclaimer"/);
  assert.match(HTML, /id="outOfStateMedicareNote"/);
  assert.match(HTML, /Licensed Insurance Agent #W371813/);
  assert.match(HTML, /get-help-intake\.js\?v=20261214-contact/);
  assert.doesNotMatch(HTML, /\/lp\//);
});

test('medicare-2027-check sitelink submit succeeds when call consent is checked', async () => {
  const server = createServer((request, response) => {
    try {
      let pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
      if (pathname === '/api/lead') {
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ ok: true, forms: true, event_id: 'lhi_test_event_001' }));
        return;
      }
      if (pathname.endsWith('/')) pathname += 'index.html';
      const body = readFileSync(join(ROOT, pathname.replace(/^\//, '')));
      const type = pathname.endsWith('.js') ? 'application/javascript' : 'text/html';
      response.writeHead(200, { 'Content-Type': type });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end('not found');
    }
  });
  await new Promise((resolvePromise) => server.listen(0, '127.0.0.1', resolvePromise));
  const { port } = server.address();
  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME_PATH
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`http://127.0.0.1:${port}/medicare-2027-check/`, { waitUntil: 'networkidle' });
    await page.addScriptTag({ url: `http://127.0.0.1:${port}/js/funnel.js?v=20261112-audit-release-v1` });
    await page.waitForFunction(() => {
      const form = document.getElementById('medicare2027CheckForm');
      return Boolean(form && form.__lhiSitelinkLeadWired);
    });
    await page.fill('#medicare2027Name', 'Jane');
    await page.fill('#medicare2027Phone', '8635551212');
    await page.fill('#medicare2027Zip', '33805');
    assert.equal(await page.isChecked('input[name="consent_call"]'), false, 'consent_call should remain unchecked by default');
    assert.equal(await page.isChecked('input[name="consent_sms"]'), false, 'consent_sms should remain optional/unchecked by default');
    await page.check('input[name="consent_request"]');
    await page.check('input[name="consent_call"]');
    await page.click('.cta-button.m27-submit');
    await page.waitForSelector('.m27-thanks', { timeout: 8000 });
    const thanks = await page.locator('.m27-thanks').textContent();
    assert.match(String(thanks || ''), /Request received/i);
    assert.match(String(thanks || ''), /do not need to submit your request again/i);
    assert.doesNotMatch(String(thanks || ''), /same day|shortly/i);
    assert.doesNotMatch(String(thanks || ''), /Select at least one contact channel/i);
  } finally {
    await browser.close();
    await new Promise((resolvePromise) => server.close(() => resolvePromise()));
  }
});

test('medicare-2027-check single submit CTA and form layout at 390x844 and 1280x800', async () => {
  const server = createServer((request, response) => {
    try {
      let pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const body = readFileSync(join(ROOT, pathname.replace(/^\//, '')));
      const type = pathname.endsWith('.js') ? 'application/javascript' : pathname.endsWith('.css') ? 'text/css' : 'text/html';
      response.writeHead(200, { 'Content-Type': type });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end('not found');
    }
  });
  await new Promise((resolvePromise) => server.listen(0, '127.0.0.1', resolvePromise));
  const { port } = server.address();
  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME_PATH
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`http://127.0.0.1:${port}/medicare-2027-check/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.scrollTo(0, 0));
    const mobile = await page.evaluate(() => {
      const hero = document.querySelector('.m27-hero-stack');
      const form = document.querySelector('.m27-form');
      const jump = document.querySelector('.m27-mobile-jump');
      const button = document.querySelector('button.cta-button.m27-submit');
      const consent = document.querySelector('.m27-consent span');
      const submitRect = button.getBoundingClientRect();
      return {
        hasJump: Boolean(jump),
        gapHeroForm: form.getBoundingClientRect().top - hero.getBoundingClientRect().bottom,
        submitTop: submitRect.top,
        submitBottom: submitRect.bottom,
        consentFontPx: parseFloat(getComputedStyle(consent).fontSize)
      };
    });
    assert.equal(mobile.hasJump, false, 'duplicate mobile jump CTA should be removed');
    assert.ok(mobile.gapHeroForm <= 12, `form should start directly under hero stack (gap ${mobile.gapHeroForm}px)`);
    assert.ok(mobile.consentFontPx >= 13, `consent copy should be at least 13px (got ${mobile.consentFontPx}px)`);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const desktop = await page.evaluate(() => {
      const button = document.querySelector('button.cta-button.m27-submit');
      const submitRect = button.getBoundingClientRect();
      return {
        submitTop: submitRect.top,
        submitBottom: submitRect.bottom
      };
    });
    assert.ok(desktop.submitBottom <= 800, `submit bottom ${desktop.submitBottom}px should stay within 1280x800 first screen`);
  } finally {
    await browser.close();
    await new Promise((resolvePromise) => server.close(() => resolvePromise()));
  }
});

test('medicare-2027-check out-of-state Medicare note stays hidden until state is known and unlicensed', async () => {
  const server = createServer((request, response) => {
    try {
      let pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const body = readFileSync(join(ROOT, pathname.replace(/^\//, '')));
      const type = pathname.endsWith('.js') ? 'application/javascript' : 'text/html';
      response.writeHead(200, { 'Content-Type': type });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end('not found');
    }
  });
  await new Promise((resolvePromise) => server.listen(0, '127.0.0.1', resolvePromise));
  const { port } = server.address();
  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME_PATH
  });
  try {
    const page = await browser.newPage();
    const noteVisible = async () =>
      page.evaluate(() => {
        const note = document.getElementById('outOfStateMedicareNote');
        return Boolean(note && !note.hidden && getComputedStyle(note).display !== 'none');
      });

    await page.goto(`http://127.0.0.1:${port}/medicare-2027-check/`, { waitUntil: 'networkidle' });
    assert.equal(await noteVisible(), false, 'default load without state should hide out-of-state note');

    await page.goto(`http://127.0.0.1:${port}/medicare-2027-check/?state=NY`, { waitUntil: 'networkidle' });
    assert.equal(await noteVisible(), true, 'unlicensed state should show out-of-state note');

    await page.goto(`http://127.0.0.1:${port}/medicare-2027-check/?state=TX`, { waitUntil: 'networkidle' });
    assert.equal(await noteVisible(), false, 'licensed TX should hide out-of-state note');

    await page.goto(`http://127.0.0.1:${port}/medicare-2027-check/?state=FL`, { waitUntil: 'networkidle' });
    assert.equal(await noteVisible(), false, 'FL should hide out-of-state note');
  } finally {
    await browser.close();
    await new Promise((resolvePromise) => server.close(() => resolvePromise()));
  }
});

test('medicare-2027-check H1 offset and gold submit styles at 390x844', async () => {
  const server = createServer((request, response) => {
    try {
      let pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const body = readFileSync(join(ROOT, pathname.replace(/^\//, '')));
      const type = pathname.endsWith('.css') ? 'text/css' : 'text/html';
      response.writeHead(200, { 'Content-Type': type });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end('not found');
    }
  });
  await new Promise((resolvePromise) => server.listen(0, '127.0.0.1', resolvePromise));
  const { port } = server.address();
  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME_PATH
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`http://127.0.0.1:${port}/medicare-2027-check/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.scrollTo(0, 0));
    const metrics = await page.evaluate(() => {
      const h1 = document.querySelector('.m27-title');
      const disc = document.querySelector('.site-page-disclosures');
      const button = document.querySelector('button.cta-button.m27-submit');
      const computed = getComputedStyle(button);
      return {
        h1Top: h1.getBoundingClientRect().top,
        discWidth: disc.getBoundingClientRect().width,
        backgroundColor: computed.backgroundColor,
        color: computed.color,
        borderRadius: computed.borderRadius,
        fontWeight: computed.fontWeight
      };
    });
    assert.ok(Math.abs(metrics.h1Top - 63.03125) < 1.5, `H1 top ${metrics.h1Top}px should match pre-site-template layout (~63px)`);
    assert.ok(Math.abs(metrics.discWidth - 358) < 1.5, `disclosure width ${metrics.discWidth}px should stay 358px at 390 viewport`);
    assert.equal(metrics.backgroundColor, 'rgb(212, 168, 67)', 'gold background (#D4A843)');
    assert.equal(metrics.color, 'rgb(15, 26, 46)', 'navy-deep text (#0F1A2E)');
    assert.match(metrics.borderRadius, /100px|50%/);
    assert.match(metrics.fontWeight, /600|700/);
  } finally {
    await browser.close();
    await new Promise((resolvePromise) => server.close(() => resolvePromise()));
  }
});

test('only the exact High-QR 03 landing URL shows the Facebook line and reference', async () => {
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  try {
    const page = await browser.newPage();
    let accepted;
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'http://localhost') {
        await route.abort();
      } else if (url.pathname === '/api/lead') {
        accepted = route.request().postDataJSON();
        await route.fulfill({ json: { ok: true, forms: true, event_id: 'lhi_test_event_003' } });
      } else if (/^\/js\/[a-z0-9-]+\.js$/.test(url.pathname)) {
        await route.fulfill({ contentType: 'application/javascript', body: readFileSync(join(ROOT, url.pathname)) });
      } else if (url.pathname === '/medicare-2027-check/') {
        await route.fulfill({ contentType: 'text/html', body: HTML });
      } else {
        await route.abort();
      }
    });
    const base = 'http://localhost/medicare-2027-check/';
    const tags = '?utm_source=fb&utm_medium=paid_social&utm_campaign=lhi_2027_ma_feed_hqr&utm_content=hqr03_ma_polk_sunset_2027';
    for (const search of ['', tags.replace('hqr03', 'hqr07'), tags + '&utm_content=another', tags]) {
      await page.goto(base + search);
      const selected = search === tags;
      const number = selected ? '+18633426300' : '+18636403102';
      await page.locator('.m27-header-tel[href="tel:' + number + '"]').waitFor();
      const calls = await page.locator('a[href^="tel:"]').evaluateAll(links => links.map(link => link.getAttribute('href')));
      assert.ok(calls.length >= 3);
      assert.deepEqual([...new Set(calls)], ['tel:' + number]);
      assert.equal(await page.locator('#highQrCallReference').isVisible(), selected);
      assert.equal((await page.locator('.m27-sms-btn').getAttribute('href')).startsWith('sms:' + number + '?body=' + (selected ? 'HQR03%20' : 'Hi')), true);
    }
    await page.fill('#medicare2027Name', 'Example Caller');
    await page.fill('#medicare2027Phone', '2025550101');
    await page.fill('#medicare2027Zip', '33805');
    await page.check('input[name="consent_request"]');
    await page.check('input[name="consent_call"]');
    await page.click('.cta-button.m27-submit');
    await page.locator('.m27-thanks a[href="tel:+18633426300"]').waitFor({ timeout: 10000 });
    assert.equal(accepted.utm_content, 'hqr03_ma_polk_sunset_2027');
    assert.equal(accepted.utm_campaign, 'lhi_2027_ma_feed_hqr');
    assert.equal(accepted.utm_source, 'fb');
    assert.equal(accepted.utm_medium, 'paid_social');
  } finally {
    await browser.close();
  }
});

test('paid Ohio doctor checks and Spanish intake survive campaign query cleanup', async () => {
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  const origin = 'https://lakelandhealthinsurance.com';
  try {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin === origin && route.request().method() === 'GET') {
          const file = join(ROOT, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
          if (existsSync(file) && /\.(html|js|css)$/.test(file)) {
            const type = file.endsWith('.js') ? 'application/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html';
            return route.fulfill({ contentType: type, body: readFileSync(file) });
          }
        }
        return route.abort();
      });
      for (const kind of ['aca', 'medicare']) {
        const path = '/' + kind + '-2027-check/';
        const content = kind === 'aca' ? 'kettering_ohiohealth_aca_2027' : 'kettering_dayton_ma_2027';
        const tags = '&utm_source=fb&utm_medium=paid_social&utm_campaign=lhi_2027_t3_kettering_oh_lpv&utm_content=' + content;
        const verifyOhio = async active => {
          assert.equal((await page.locator('h1').innerText()).includes('Kettering'), active);
          assert.equal((await page.locator('.m27-sms-btn').getAttribute('href')).includes('Kettering'), active);
          assert.equal((await page.locator('.m27-trust').innerText()).includes('Ohio'), active);
          if (kind !== 'medicare') return;
          for (const id of ['medicareTpmoDisclaimer', 'floridaTpmoInventoryNote', 'm27-polk-network-watchouts']) {
            assert.equal(await page.locator('#' + id).isVisible(), !active, id);
          }
          assert.equal(await page.locator('#medicareGenericTpmoDisclaimer').isVisible(), active);
        };
        await page.goto(origin + path + '?state=OH' + tags);
        await verifyOhio(true);
        assert.equal(new URL(page.url()).search, '');
        await page.locator('input[name="zip_code"]:visible').fill('33805');
        await verifyOhio(false);
        await page.locator('input[name="zip_code"]:visible').fill('45402');
        await verifyOhio(true);
        await page.goto(origin + path + '?' + tags.slice(1));
        await verifyOhio(true);
        await page.goto(origin + path + '?utm_source=fb&utm_campaign=miami_fl');
        await verifyOhio(false);
        await page.goto(origin + path + '?state=FL' + tags);
        await verifyOhio(false);
      }
      await page.goto(origin + '/get-help/?lang=es&intent=aca&utm_source=fb&utm_medium=paid_social');
      assert.equal(new URL(page.url()).search, '');
      assert.equal(await page.locator('html').getAttribute('lang'), 'es');
      assert.match(await page.locator('#get-help-title').innerText(), /Solicite una revisión/);
      assert.equal(await page.locator('#leadForm [name="utm_source"]').inputValue(), 'fb');
      assert.equal(await page.locator('#leadForm button[type="submit"]').textContent(), 'Enviar mi solicitud');
      await page.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { get: () => '1' }));
      for (const path of ['/get-help/?lang=es', '/medicare-2027-check/?state=OH', '/aca-2027-check/?state=OH']) {
        await page.goto(origin + path);
        assert.equal(await page.evaluate(() => typeof window.fbq), 'undefined');
        assert.match(await page.locator('h1').innerText(), path.startsWith('/get-help/') ? /Solicite/ : /Kettering/);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
