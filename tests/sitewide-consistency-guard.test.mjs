import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import test from 'node:test';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const SKIP_DIRS = new Set([
  '.git', '.netlify', '.claude', '.codex', '.playwright-cli', '.audit-data',
  '.ai-worker-local', 'node_modules', 'output', 'netlify',
  'scripts', 'tests', 'search-engine-from-zip', 'audit'
]);
const SKIP_FILES = new Set([
  '404.html',
  'google79927e3ae56b9c82.html',
  'offline.html'
]);

function walkHtml(dir = ROOT, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walkHtml(full, out);
    else if (name.endsWith('.html')) out.push(relative(ROOT, full).replace(/\\/g, '/'));
  }
  return out.sort();
}

function relToCanonicalPath(rel) {
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel;
}

function getMeta(html, attr, name) {
  const re1 = new RegExp(`<meta\\s+[^>]*${attr}=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i');
  const re2 = new RegExp(`<meta\\s+[^>]*content=["']([^"']*)["'][^>]*${attr}=["']${name}["']`, 'i');
  return (html.match(re1) || html.match(re2))?.[1] ?? null;
}

function hasBreadcrumbSchema(html) {
  for (const match of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let parsed;
    try {
      parsed = JSON.parse(match[1]);
    } catch {
      continue;
    }
    const items = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
    for (const item of items) {
      if (item?.['@type'] === 'BreadcrumbList') return true;
      if (item?.breadcrumb?.['@type'] === 'BreadcrumbList') return true;
    }
  }
  return false;
}

const ALL_HTML = walkHtml();
const BLOG_INDEX = readFileSync(join(ROOT, 'blog/index.html'), 'utf8');
const SITE_SEARCH = readFileSync(join(ROOT, 'js/site-search.js'), 'utf8');
const LLMS_TXT = readFileSync(join(ROOT, 'llms.txt'), 'utf8');

test('every indexable blog article is listed in blog/index.html', () => {
  const missing = [];
  for (const rel of ALL_HTML) {
    if (!rel.startsWith('blog/') || rel === 'blog/index.html') continue;
    const html = readFileSync(join(ROOT, rel), 'utf8');
    if (/<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i.test(html)) continue;
    const canonPath = relToCanonicalPath(rel);
    if (!BLOG_INDEX.includes(canonPath)) missing.push(rel);
  }
  assert.deepEqual(missing, [], `Blog articles missing from blog/index.html: ${missing.join(', ')}`);
});

test('every indexable HTML page is indexed in js/site-search.js and llms.txt', () => {
  const missingSearch = [];
  const missingLlms = [];
  for (const rel of ALL_HTML) {
    if (SKIP_FILES.has(rel)) continue;
    const html = readFileSync(join(ROOT, rel), 'utf8');
    if (/<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i.test(html)) continue;
    const canonPath = relToCanonicalPath(rel);
    if (!SITE_SEARCH.includes(canonPath)) missingSearch.push(rel);
    if (!LLMS_TXT.includes(`https://lakelandhealthinsurance.com${canonPath}`)) missingLlms.push(rel);
  }
  assert.deepEqual(missingSearch, [], `Pages missing from js/site-search.js: ${missingSearch.join(', ')}`);
  assert.deepEqual(missingLlms, [], `Pages missing from llms.txt: ${missingLlms.join(', ')}`);
});

test('no HTML page uses invalid lhi-chrome-intent="aca"', () => {
  const invalid = [];
  for (const rel of ALL_HTML) {
    const html = readFileSync(join(ROOT, rel), 'utf8');
    const intent = getMeta(html, 'name', 'lhi-chrome-intent');
    if (intent && intent.toLowerCase() === 'aca') invalid.push(rel);
  }
  assert.deepEqual(invalid, [], `Pages with invalid lhi-chrome-intent="aca": ${invalid.join(', ')}`);
});

test('og:type matches page role across all indexable HTML pages', () => {
  const mismatched = [];
  for (const rel of ALL_HTML) {
    if (SKIP_FILES.has(rel)) continue;
    const html = readFileSync(join(ROOT, rel), 'utf8');
    if (/<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i.test(html)) continue;
    const ogType = getMeta(html, 'property', 'og:type');
    const isBlogArticle = rel.startsWith('blog/') && rel !== 'blog/index.html';
    if (isBlogArticle && ogType !== 'article') mismatched.push(`${rel} (expected article, got ${ogType})`);
    if (!isBlogArticle && ogType !== 'website') mismatched.push(`${rel} (expected website, got ${ogType})`);
  }
  assert.deepEqual(mismatched, [], `og:type mismatches:\n${mismatched.join('\n')}`);
});

test('every indexable non-home page includes BreadcrumbList JSON-LD', () => {
  const missing = [];
  for (const rel of ALL_HTML) {
    if (SKIP_FILES.has(rel) || rel === 'index.html') continue;
    const html = readFileSync(join(ROOT, rel), 'utf8');
    if (/<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i.test(html)) continue;
    if (!hasBreadcrumbSchema(html)) missing.push(rel);
  }
  assert.deepEqual(missing, [], `Indexable pages missing BreadcrumbList JSON-LD: ${missing.join(', ')}`);
});

test('no HTML page uses absolute internal lakelandhealthinsurance.com anchor hrefs', () => {
  const absoluteLinks = [];
  for (const rel of ALL_HTML) {
    const html = readFileSync(join(ROOT, rel), 'utf8');
    for (const match of html.matchAll(/<a\s+[^>]*href=["'](https?:\/\/(?:www\.)?lakelandhealthinsurance\.com[^"']*)["']/gi)) {
      absoluteLinks.push(`${rel} -> ${match[1]}`);
    }
  }
  assert.deepEqual(absoluteLinks, [], `Absolute internal anchor links found:\n${absoluteLinks.join('\n')}`);
});
