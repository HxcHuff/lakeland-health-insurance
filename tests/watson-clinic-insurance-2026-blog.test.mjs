import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';
import { assertApprovedStaticTpmo } from './lib/tpmo-10-74.mjs';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const CHROME_PATH =
  process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH ||
  (existsSync('/usr/local/bin/google-chrome')
    ? '/usr/local/bin/google-chrome'
    : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
const PAGE = 'blog/orlando-health-watson-clinic-insurance-2026.html';
const PAGE_URL = '/blog/orlando-health-watson-clinic-insurance-2026.html';

function source() {
  return readFileSync(join(ROOT, PAGE), 'utf8');
}

function extractJsonLd(html, type) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)<\/script>/g)].map(
    (m) => m[1]
  );
  for (const block of blocks) {
    const data = JSON.parse(block);
    if (data['@type'] === type) return data;
  }
  return null;
}

function extractVisibleFaq(html) {
  const faqSection = html.match(/<section class="card">\s*<h2>FAQ<\/h2>([\s\S]*?)<\/section>/i);
  assert.ok(faqSection, 'FAQ section exists');
  const chunk = faqSection[1];
  const pairs = [];
  for (const m of chunk.matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)) {
    pairs.push({
      name: m[1].replace(/\s+/g, ' ').trim(),
      text: m[2].replace(/\s+/g, ' ').trim()
    });
  }
  return pairs;
}

test('Watson blog schema headline matches visible H1', () => {
  const html = source();
  const posting = extractJsonLd(html, 'BlogPosting');
  assert.ok(posting?.headline);
  const h1Html = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '';
  const h1Text = h1Html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.equal(h1Text, 'Orlando Health and Watson Clinic Insurance Guide');
  assert.equal(posting.headline, h1Text);
});

test('Watson FAQPage JSON-LD matches visible FAQ copy', () => {
  const html = source();
  const faq = extractJsonLd(html, 'FAQPage');
  const visible = extractVisibleFaq(html);
  assert.ok(faq?.mainEntity?.length);
  assert.equal(faq.mainEntity.length, visible.length);
  for (let i = 0; i < visible.length; i += 1) {
    assert.equal(faq.mainEntity[i].name, visible[i].name);
    assert.equal(faq.mainEntity[i].acceptedAnswer.text, visible[i].text);
  }
});

test('Watson blog keeps #318 internal links', () => {
  const html = source();
  assert.match(
    html,
    /href="\/local-health-insurance-answers\/lakeland-regional-unitedhealthcare-2027\/"/
  );
  assert.match(html, /href="\/retiring-and-medicare-lakeland-fl\/"/);
});

test('Watson blog offers a callback without requesting medical information by text', () => {
  const html = source();
  assert.match(html, /lhi-sms-doctor-cta/);
  assert.match(html, /Checking whether your Watson Clinic doctor is in network for 2027\?/);
  assert.match(
    html,
    /href="sms:\+18636403102\?body=Hi%20David%2C%20could%20you%20call%20me%20about%20a%202027%20network%20check%3F"/
  );
  assert.match(html, /data-lhi-sms-cta="watson_doctor_network_2027"/);
  assert.match(html, /Text David for a callback/);
  assert.doesNotMatch(html, /Text me your doctor/i);
  assert.match(html, /\(863\) 640-3102/);
});

test('Watson blog keeps static bottom TPMO (SHIP) for no-JS compliance', () => {
  const html = source();
  assert.match(html, /class="site-page-disclosures"/, 'static bottom disclosure block');
  assertApprovedStaticTpmo(html, 'Watson blog static HTML');
  assert.doesNotMatch(html, /class="tpmo-cta-disclaimer"/, 'no inline TPMO near CTAs');
  assert.match(html, /site-template\.js/, 'shared chrome skips footer TPMO when static block exists');
});

function contentType(pathname) {
  if (pathname.endsWith('.css')) return 'text/css';
  if (pathname.endsWith('.js')) return 'application/javascript';
  if (pathname.endsWith('.woff2')) return 'font/woff2';
  return 'text/html';
}

function startStaticServer() {
  const server = createServer((request, response) => {
    try {
      const url = new URL(request.url, 'http://127.0.0.1');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const filePath = join(ROOT, pathname.replace(/^\//, ''));
      const body = readFileSync(filePath);
      response.writeHead(200, { 'Content-Type': contentType(pathname) });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end('not found');
    }
  });
  return new Promise((resolvePromise) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolvePromise({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => server.close(() => r()))
      });
    });
  });
}

test('Watson H1 is visible in first mobile viewport', async () => {
  const server = await startStaticServer();
  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME_PATH
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`${server.baseUrl}${PAGE_URL}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);
    const h1Box = await page.locator('h1').first().boundingBox();
    assert.ok(h1Box, 'h1 has layout box');
    assert.ok(h1Box.y >= 0, 'h1 top is not above viewport');
    const nameField = await page.locator('.lhi-lead-hero input[name="full_name"]').first().boundingBox();
    assert.ok(nameField, 'lead form Name field is present');
    assert.ok(h1Box.y < nameField.y, 'h1 appears above lead form on mobile');
    assert.ok(nameField.y < 844 * 1.5, 'Name field starts within ~1.5 mobile viewports');
  } finally {
    await browser.close();
    await server.close();
  }
});
