import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';

const ROOT = resolve(new URL('..', import.meta.url).pathname);

function source(rel) {
  return readFileSync(join(ROOT, rel), 'utf8');
}

const REFUND = 'blog/healthcare-gov-500-refund-checks-florida.html';
const ENDING = 'blog/marketplace-plan-ending-2027-what-now.html';
const EXCLUDED_CARRIER = /\b(?:Aetna|FL\s*Blue|Florida\s+Blue|Capital\s+(?:HP|Health\s+Plan)|Bright\s+Health|Medica|Wellmark|Cigna|Ambetter|Sunshine|Molina)\b/i;

test('refund and plan-ending posts are listed, sourced, and carrier-neutral', () => {
  const refund = source(REFUND);
  const ending = source(ENDING);
  const index = source('blog/index.html');
  const sitemap = source('sitemap.xml');
  const search = source('js/site-search.js');

  assert.match(refund, /<title>\$500 HealthCare.gov Refund Checks: Who Gets One in Florida<\/title>/);
  assert.match(ending, /<title>My Marketplace Plan Is Ending in 2027\. What Now\?<\/title>/);

  assert.match(refund, /127,900/);
  assert.match(refund, /https:\/\/www\.cnbc\.com\/2026\/09\/30\/obamacare-aca-refund-checks\.html/);
  assert.match(refund, /https:\/\/www\.healthcare\.gov\/quick-guide\/dates-and-deadlines\//);
  assert.match(refund, /How to spot a scam while the checks are in the mail/);
  assert.doesNotMatch(refund, /\b(?:avoid|beat|escape|expose|outsmart|stop)\s+(?:the\s+)?scam\b/i);
  assert.doesNotMatch(refund, /\bfree\b/i);

  assert.match(ending, /https:\/\/www\.healthcare\.gov\/keep-or-change-plan\//);
  assert.match(ending, /https:\/\/www\.healthcare\.gov\/quick-guide\/dates-and-deadlines\//);
  assert.match(ending, /Do your doctors and prescriptions carry over\?/);
  for (const post of [ending, refund]) {
    assert.match(post, /January 1 coverage[^<.]*December 22, 2026/);
    assert.match(post, /Open Enrollment ends January 31, 2027/);
    assert.doesNotMatch(post, /January 1 coverage[^<.]*December 15|Open Enrollment ends January 15/);
  }
  assert.doesNotMatch(ending, EXCLUDED_CARRIER);
  assert.doesNotMatch(refund, EXCLUDED_CARRIER);
  assert.doesNotMatch(refund, /href="tel:\+(?!18636403102|18636403102)/);
  assert.match(refund, /Marketplace Call Center at 1-800-318-2596/);

  assert.match(index, /\/blog\/healthcare-gov-500-refund-checks-florida\.html/);
  assert.match(index, /\/blog\/marketplace-plan-ending-2027-what-now\.html/);
  assert.match(sitemap, /<loc>https:\/\/lakelandhealthinsurance\.com\/blog\/healthcare-gov-500-refund-checks-florida\.html<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/lakelandhealthinsurance\.com\/blog\/marketplace-plan-ending-2027-what-now\.html<\/loc>/);
  assert.doesNotMatch(sitemap, /marketplace-plan-ending-2027\.html</);
  assert.match(search, /\/blog\/healthcare-gov-500-refund-checks-florida\.html/);
  assert.match(search, /\/blog\/marketplace-plan-ending-2027-what-now\.html/);
});
