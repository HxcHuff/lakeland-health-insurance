/*
 * funnel.js test harness.
 *
 * Loads js/funnel.js inside a Node vm sandbox with stubbed window/document,
 * flips __LHI_TEST=true so the IIFE attaches its private helpers to
 * window.LHI._t, then asserts behavior of the pure helpers.
 *
 * Run: node --test tests/funnel.test.mjs
 *
 * Why vm + the test surface (not extracted helper modules): funnel.js is
 * shipped as a single static IIFE loaded by <script src>; there is no
 * build step, no module graph, and no bundler. Refactoring the helpers
 * out would change the production loading surface for no behavior gain.
 * The __LHI_TEST gate is ~12 lines and only activates in this harness.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FUNNEL_SRC = readFileSync(resolve(__dirname, '../js/funnel.js'), 'utf8');
const ANALYTICS_SRC = readFileSync(resolve(__dirname, '../js/analytics.js'), 'utf8');
const THANKS_SRC = readFileSync(resolve(__dirname, '../thanks.html'), 'utf8');
const GET_HELP_SRC = readFileSync(resolve(__dirname, '../js/get-help-intake.js'), 'utf8');
const GET_HELP_HTML = readFileSync(resolve(__dirname, '../get-help/index.html'), 'utf8');
const HOME_HTML = readFileSync(resolve(__dirname, '../index.html'), 'utf8');
const GET_HELP_V2_HTML = readFileSync(resolve(__dirname, '../get-help/index-v2.html'), 'utf8');
const REDIRECTS_SRC = readFileSync(resolve(__dirname, '../_redirects'), 'utf8');
const ESTIMATOR_HTML = readFileSync(resolve(__dirname, '../aca-subsidy-estimator/index.html'), 'utf8');
const SERVICE_WORKER_SRC = readFileSync(resolve(__dirname, '../sw.js'), 'utf8');
const SITE_TEMPLATE_CSS = readFileSync(resolve(__dirname, '../css/site-template.css'), 'utf8');
const FIXED_INDEMNITY_HTML = readFileSync(resolve(__dirname, '../blog/fixed-indemnity-analysis.html'), 'utf8');
const EXTERNAL_QUOTE_SELECTOR = 'a[data-funnel-external-quote], a[href*="healthsherpa.com"], a[href*="/find-plans"]';
const MEDICARE_HUB_HTML = readFileSync(resolve(__dirname, '../medicare/index.html'), 'utf8');
const MEDICARE_BROKER_HTML = readFileSync(resolve(__dirname, '../medicare-broker-lakeland-fl/index.html'), 'utf8');
const COVERAGE_CENTER_HTML = readFileSync(resolve(__dirname, '../coverage-center/index.html'), 'utf8');
const WEBSITE_CALL_SELECTOR = 'a[href="tel:+18636403102"], a[data-lhi-business-phone="+18636403102"]';
const CITY_LEAD_PAGES = [
  'brandon-health-insurance',
  'clearwater-health-insurance',
  'davenport-health-insurance',
  'haines-city-health-insurance',
  'lake-alfred-health-insurance',
  'largo-health-insurance',
  'new-port-richey-health-insurance',
  'riverview-health-insurance',
  'st-petersburg-health-insurance',
  'tampa-health-insurance',
  'wesley-chapel-health-insurance',
  'winter-haven-health-insurance'
].map((route) => ({
  route,
  html: readFileSync(resolve(__dirname, `../${route}/index.html`), 'utf8')
}));
const MEDICARE_EDUCATION_PAGES = [
  {
    html: readFileSync(resolve(__dirname, '../blog/aep-2026-polk-county-checklist.html'), 'utf8'),
    pageKey: 'aep_2026_polk_county_checklist',
    pageRole: 'education',
    ctaKeys: ['request_review_final', 'star_ratings_faq']
  },
  {
    html: readFileSync(resolve(__dirname, '../blog/medicare-supplement-cost-lakeland.html'), 'utf8'),
    pageKey: 'medicare_supplement_cost_lakeland',
    pageRole: 'education',
    ctaKeys: ['request_review_final']
  },
  {
    html: readFileSync(resolve(__dirname, '../blog/medicare-vs-aca-central-florida-age-65.html'), 'utf8'),
    pageKey: 'medicare_vs_aca_central_florida_age_65',
    pageRole: 'education',
    ctaKeys: ['request_review_final', 'request_review_hero', 'request_review_nav']
  },
  {
    html: readFileSync(resolve(__dirname, '../blog/turning-65-medicare-checklist-florida.html'), 'utf8'),
    pageKey: 'turning_65_medicare_checklist_florida',
    pageRole: 'education',
    ctaKeys: ['request_review_final', 'request_review_nav']
  },
  {
    html: readFileSync(resolve(__dirname, '../blog/when-can-i-switch-medicare-plans-florida.html'), 'utf8'),
    pageKey: 'when_can_i_switch_medicare_plans_florida',
    pageRole: 'education',
    ctaKeys: ['request_review_final']
  },
  {
    html: readFileSync(resolve(__dirname, '../medicare/east-polk/index.html'), 'utf8'),
    pageKey: 'medicare_east_polk',
    pageRole: 'education',
    ctaKeys: ['request_review_final', 'request_review_hero', 'request_review_nav']
  },
  {
    html: readFileSync(resolve(__dirname, '../moving-florida-medicare/index.html'), 'utf8'),
    pageKey: 'moving_florida_medicare',
    pageRole: 'education',
    ctaKeys: ['request_move_review', 'request_related_review']
  },
  {
    html: readFileSync(resolve(__dirname, '../retiring-and-medicare-lakeland-fl/index.html'), 'utf8'),
    pageKey: 'retiring_and_medicare_lakeland_fl',
    pageRole: 'education',
    ctaKeys: ['request_review_final', 'request_review_hero', 'request_review_mid']
  }
];

function makeSessionStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key) => store.has(key) ? store.get(key) : null,
    setItem: (key, value) => { store.set(key, String(value)); },
    removeItem: (key) => { store.delete(key); },
    clear: () => { store.clear(); },
    _dump: () => Object.fromEntries(store)
  };
}

/* Build a sandbox that mimics the browser globals funnel.js touches.
   __LHI_IS_PROD=false silences production-only conversion helpers so loading
   the script has no side-effects beyond attaching window.LHI. */
function loadFunnel({
  pathname = '/',
  search = '',
  forms = [],
  selectorMap = {},
  selectorResults = {},
  fetchImpl,
  gtagImpl,
  isProd = false,
  receiptMarker = null,
  sessionInitial = {},
  phoneHelper
} = {}) {
  const dataLayer = [];
  const sessionStorage = makeSessionStorage(sessionInitial);
  class TestFormData {
    constructor(form) {
      this.entries = Object.entries(form._fields || {});
    }
    get(name) {
      const found = this.entries.find(([key]) => key === name);
      return found ? found[1] : null;
    }
    forEach(cb) {
      this.entries.forEach(([key, value]) => cb(value, key));
    }
  }
  const sandbox = {
    __LHI_TEST: true,
    __LHI_IS_PROD: isProd,
    crypto: globalThis.crypto,
    TextEncoder: globalThis.TextEncoder,
    navigator: { userAgent: 'node-test', sendBeacon: undefined },
    document: {
      cookie: '',
      referrer: '',
      querySelectorAll: () => [],
      addEventListener: () => {},
      createElement: () => ({ async: false, src: '', onload: null, onerror: null }),
      head: { appendChild: () => {} },
      readyState: 'complete'
    },
    location: { pathname, search, href: 'http://localhost' + pathname + search, protocol: 'http:' },
    URLSearchParams: globalThis.URLSearchParams,
    Promise: globalThis.Promise,
    Date: globalThis.Date,
    Math: globalThis.Math,
    JSON: globalThis.JSON,
    Object: globalThis.Object,
    String: globalThis.String,
    RegExp: globalThis.RegExp,
    Array: globalThis.Array,
    Uint8Array: globalThis.Uint8Array,
    Blob: globalThis.Blob,
    FormData: TestFormData,
    Error: globalThis.Error,
    fetch: fetchImpl || (() => Promise.resolve({ ok: true })),
    gtag: gtagImpl,
    setTimeout: () => 0,
    dataLayer,
    sessionStorage,
    __LHI_THANKS_LEAD_MARKER: receiptMarker
  };
  if (phoneHelper) sandbox.lhiTrackPhoneClick = phoneHelper;
  sandbox.document.querySelectorAll = (selector) => {
    if (Object.prototype.hasOwnProperty.call(selectorMap, selector)) return selectorMap[selector];
    if (Object.prototype.hasOwnProperty.call(selectorResults, selector)) return selectorResults[selector];
    if (selector === 'form[data-funnel-track], form[data-funnel-step]') return forms;
    return [];
  };
  /* funnel.js IIFE call: (function(w,d){...})(window||this, document).
     We pass the sandbox itself as `window`, and sandbox.document as `document`. */
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(FUNNEL_SRC, sandbox, { filename: 'funnel.js' });
  return sandbox;
}

function makeFunnelForm({
  eventName = 'Lead',
  contentName = 'test_lead_form',
  action = '/thanks.html',
  apiOptOut = false,
  fields = {}
} = {}) {
  const listeners = {};
  const elements = Object.fromEntries(Object.keys(fields).map((key) => [key, { value: fields[key] }]));
  return {
    _fields: fields,
    elements,
    __submitted: false,
    getAttribute(name) {
      if (name === 'data-funnel-event') return eventName;
      if (name === 'data-funnel-name') return contentName;
      if (name === 'data-funnel-step') return null;
      if (name === 'action') return action;
      return null;
    },
    hasAttribute(name) {
      return name === 'data-funnel-track' || (name === 'data-funnel-api-opt-out' && apiOptOut);
    },
    addEventListener(type, cb) {
      listeners[type] = cb;
    },
    submit() {
      this.__submitted = true;
    },
    dispatchSubmit(event = {}) {
      listeners.submit(Object.assign({
        preventDefault() {},
        stopImmediatePropagation() {}
      }, event));
    },
    dispatchFormStart() {
      if (listeners.focusin) listeners.focusin({});
    }
  };
}

function makeFunnelLink({ analyticsLabel = null } = {}) {
  const listeners = {};
  return {
    getAttribute(name) {
      if (name === 'data-analytics-label') return analyticsLabel;
      return null;
    },
    addEventListener(type, cb) {
      listeners[type] = cb;
    },
    dispatchClick() {
      listeners.click({});
    },
    listenerCount(type) {
      return listeners[type] ? 1 : 0;
    }
  };
}

async function flushPromises(count = 3) {
  for (let i = 0; i < count; i += 1) {
    await Promise.resolve();
  }
}

function makeAnalyticsDomElement(tagName, text = '', attributes = {}) {
  const attrs = new Map(Object.entries(attributes));
  const element = {
    nodeType: 1,
    tagName: String(tagName || '').toUpperCase(),
    childNodes: [],
    className: '',
    getAttribute(name) { return attrs.has(name) ? attrs.get(name) : null; },
    setAttribute(name, value) { attrs.set(name, String(value)); },
    appendChild(child) {
      this.childNodes.push(child);
      return child;
    },
    querySelector(selector) {
      if (selector !== '[data-lhi-forwarding-number]') return null;
      const pending = [...this.childNodes];
      while (pending.length) {
        const node = pending.shift();
        if (node && node.nodeType === 1 && node.getAttribute('data-lhi-forwarding-number') !== null) return node;
        if (node && node.childNodes) pending.push(...node.childNodes);
      }
      return null;
    }
  };
  Object.defineProperty(element, 'textContent', {
    get() {
      function nodeText(node) {
        if (!node) return '';
        if (node.nodeType === 3) return String(node.nodeValue || '');
        return (node.childNodes || []).map(nodeText).join('');
      }
      return this.childNodes.map(nodeText).join('');
    },
    set(value) {
      this.childNodes = [{ nodeType: 3, nodeValue: String(value) }];
    }
  });
  if (text) element.textContent = text;
  return element;
}

function makeWebsiteCallLink({ text, ariaLabel = null, analyticsLabel = null, nested = false }) {
  const attributes = { href: 'tel:+18636403102' };
  if (ariaLabel) attributes['aria-label'] = ariaLabel;
  if (analyticsLabel) attributes['data-analytics-label'] = analyticsLabel;
  const link = makeAnalyticsDomElement('a', '', attributes);
  if (nested) {
    link.__testIcon = makeAnalyticsDomElement('span', '☎', { 'aria-hidden': 'true' });
    link.appendChild(link.__testIcon);
    link.appendChild(makeAnalyticsDomElement('span', text));
  } else {
    link.textContent = text;
  }
  link.closest = function (selector) {
    if (selector === 'a') return this;
    if (selector === 'a[href^="tel:"]') return String(this.getAttribute('href') || '').startsWith('tel:') ? this : null;
    return null;
  };
  return link;
}

function loadAnalytics({
  pathname = '/',
  search = '',
  hostname = 'localhost',
  telLabel = 'Call David',
  analyticsLabel = null,
  link = null,
  phoneLinks = [],
  trackedForm = false,
  funnelScriptPresent = false,
  readyState = 'loading'
} = {}) {
  const listeners = {};
  const dataLayer = [];
  const telLink = {
    getAttribute(name) {
      if (name === 'data-analytics-label') return analyticsLabel;
      if (name === 'aria-label') return telLabel;
      return null;
    },
    textContent: telLabel
  };
  const origin = hostname === 'localhost' ? 'http://localhost' : `https://${hostname}`;
  const sessionStorage = makeSessionStorage();
  const appendedScripts = [];
  const scheduledTimeouts = [];
  const sandbox = {
    __LHI_TEST: true,
    console: { info: () => {} },
    localStorage: makeSessionStorage(),
    sessionStorage,
    dataLayer,
    location: {
      hostname,
      pathname,
      search,
      href: origin + pathname + search,
      origin,
      protocol: origin.startsWith('https:') ? 'https:' : 'http:'
    },
    crypto: globalThis.crypto,
    URL: globalThis.URL,
    URLSearchParams: globalThis.URLSearchParams,
    document: {
      addEventListener(type, cb) {
        listeners[type] = listeners[type] || [];
        listeners[type].push(cb);
      },
      querySelectorAll(selector) {
        return selector === WEBSITE_CALL_SELECTOR ? phoneLinks : [];
      },
      querySelector(selector) {
        if (selector === 'form[data-funnel-track], form[data-funnel-step]') return trackedForm ? {} : null;
        if (selector === 'script[src^="/js/funnel.js"]') return funnelScriptPresent ? {} : null;
        return null;
      },
      createElement(tagName) {
        if (tagName === 'span') return makeAnalyticsDomElement('span');
        if (tagName === 'script') return { async: false, src: '', onload: null, onerror: null };
        return { async: false, src: '' };
      },
      head: {
        appendChild(node) {
          appendedScripts.push(node);
          if (node && node.src && node.src.indexOf('/js/lead-first-touch.js') !== -1) {
            sandbox.LHILeadFirstTouch = sandbox.LHILeadFirstTouch || {
              captureIfNeeded: () => ({}),
              applyToForm: () => {}
            };
            if (typeof node.onload === 'function') node.onload();
          }
        }
      },
      readyState,
      title: 'Lakeland Health Insurance'
    },
    window: null,
    Date,
    Object,
    String,
    Math,
    setTimeout(callback, delay) {
      scheduledTimeouts.push({ callback, delay });
      return scheduledTimeouts.length;
    },
    requestIdleCallback(callback, options) {
      const delay = options && options.timeout != null ? options.timeout : 1;
      scheduledTimeouts.push({ callback, delay });
      return scheduledTimeouts.length;
    },
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(ANALYTICS_SRC, sandbox, { filename: 'analytics.js' });
  return {
    sandbox,
    dataLayer,
    sessionStorage,
    appendedScripts,
    runTimeouts() {
      while (scheduledTimeouts.length) scheduledTimeouts.shift().callback();
    },
    dispatch(type, target = link) {
      (listeners[type] || []).forEach((listener) => listener({ target }));
    },
    clickTel() {
      (listeners.click || []).forEach((listener) => listener({
        target: {
          closest(selector) {
            return selector === 'a[href^="tel:"]' ? telLink : null;
          }
        }
      }));
    }
  };
}

function gtagCommands(dataLayer) {
  return dataLayer.filter((entry) => entry && typeof entry[0] === 'string');
}

function gtagCommandIndex(dataLayer, name, id) {
  return gtagCommands(dataLayer).findIndex((entry) => (
    entry[0] === name && (id == null || entry[1] === id)
  ));
}

function makeAnalyticsLink({ href, medicareCta, ancestors = [] }) {
  const attrs = new Map([
    ['href', href],
    ['data-medicare-cta', medicareCta]
  ].filter(([, value]) => value != null));
  return {
    getAttribute(name) { return attrs.has(name) ? attrs.get(name) : null; },
    setAttribute(name, value) { attrs.set(name, String(value)); },
    closest(selector) {
      if (selector === 'a') return this;
      if (selector === 'a[href^="tel:"]') return String(attrs.get('href') || '').startsWith('tel:') ? this : null;
      return ancestors.includes(selector) ? {} : null;
    },
    textContent: 'Untrusted Jane Doe jane@example.com 863-640-3102'
  };
}

function getHelpCtas(html) {
  const chromeRanges = [...html.matchAll(/<(header|footer)\b[^>]*>[\s\S]*?<\/\1>/gi)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length
  }));
  return [...html.matchAll(/<a\b[^>]*href="([^"]*\/get-help\/[^"]*)"[^>]*>/gi)].map((match) => {
    const tag = match[0];
    const ctaMatch = tag.match(/\bdata-medicare-cta="([^"]+)"/i);
    return {
      index: match.index,
      tag,
      href: match[1].replaceAll('&amp;', '&'),
      ctaKey: ctaMatch ? ctaMatch[1] : null
    };
  }).filter((cta) => cta.ctaKey !== null || !chromeRanges.some((range) => cta.index >= range.start && cta.index < range.end));
}

function runThanksHeadScript(sessionStorage) {
  const match = THANKS_SRC.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, 'thanks.html head script found');
  const dataLayer = [];
  const sandbox = {
    dataLayer,
    sessionStorage,
    window: null,
    Date,
    JSON,
    Object
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(match[1], sandbox, { filename: 'thanks-head-script.js' });
  return { sandbox, dataLayer };
}

test('exposes test surface only when __LHI_TEST=true', () => {
  const w = loadFunnel();
  assert.ok(w.LHI, 'LHI public API attached');
  assert.ok(w.LHI._t, '_t test surface attached when gate is set');
  assert.equal(typeof w.LHI._t.pageType, 'function');
  assert.equal(w.LHI.identify, undefined);
});

test('test surface is gated — absent when __LHI_TEST is unset', () => {
  /* Re-load without the flag and confirm _t never attaches. Guards against
     someone removing the gate and silently leaking helpers to prod. */
  const dataLayer = [];
  const sandbox = {
    __LHI_IS_PROD: false,
    crypto: globalThis.crypto,
    TextEncoder: globalThis.TextEncoder,
    navigator: { userAgent: 'node-test' },
    document: { cookie: '', referrer: '', querySelectorAll: () => [], addEventListener: () => {}, readyState: 'complete' },
    location: { pathname: '/', search: '', href: 'http://localhost/' },
    URLSearchParams: globalThis.URLSearchParams,
    Promise, Date, Math, JSON, Object, String, RegExp, Array, Uint8Array, Blob,
    fetch: () => Promise.resolve({ ok: true }),
    setTimeout: () => 0,
    dataLayer
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(FUNNEL_SRC, sandbox, { filename: 'funnel.js' });
  assert.equal(sandbox.LHI._t, undefined, '_t must not leak when __LHI_TEST is unset');
});

test('pageType — known landing-page paths', () => {
  for (const [path, expected] of [
    ['/lp/aca/', 'lp_aca'],
    ['/lp/medicare/', 'lp_medicare'],
    ['/lp/gap/', 'lp_gap'],
    ['/carriers/aetna/', 'carrier_lp'],
    ['/blog/aca-vs-medicare/', 'blog'],
    ['/aca-subsidy-estimator/', 'estimator'],
    ['/get-help/', 'get_help'],
    ['/health-protector-guard/', 'guard_lp'],
    ['/aca-health-insurance-lakeland-fl/', 'local_seo_aca'],
    ['/aca-health-insurance-agent-polk-county-fl/', 'local_seo_aca'],
    ['/medicare-broker-lakeland/', 'local_seo_medicare'],
    ['/health-insurance-broker-lakeland-fl/', 'local_seo_broker'],
    ['/life-insurance-dime/', 'dime_method'],
    ['/lost-job-health-insurance/', 'lp_job_loss'],
    ['/download-free-guide/', 'guide_optin'],
    ['/thanks.html', 'conversion'],
    ['/thanks/', 'conversion'],
    ['/', 'home'],
    ['/index.html', 'home'],
    ['/about/', 'site'],
    ['/contact/', 'site']
  ]) {
    const w = loadFunnel({ pathname: path });
    assert.equal(w.LHI._t.pageType(), expected, `pageType(${path}) → ${expected}`);
  }
});

test('pageType — case-insensitive', () => {
  const w = loadFunnel({ pathname: '/LP/Medicare/' });
  assert.equal(w.LHI._t.pageType(), 'lp_medicare');
});

test('phone clicks fire canonical phone_call_click', () => {
  const { dataLayer, clickTel } = loadAnalytics({ telLabel: 'Call 863-640-3102' });

  clickTel();

  assert.ok(dataLayer.some((entry) => entry.event === 'phone_call_click'), 'canonical phone_call_click event fired');
});

test('fixed-indemnity phone CTA preserves its distinct analytics label', () => {
  const { dataLayer, clickTel } = loadAnalytics({
    analyticsLabel: 'fixed_indemnity_inline_enrollment_call'
  });

  clickTel();

  const canonicalEvents = dataLayer.filter((entry) => entry.event === 'PhoneCallClick');
  const ga4Events = dataLayer.filter((entry) => entry.event === 'phone_call_click');
  assert.equal(canonicalEvents.length, 1);
  assert.equal(ga4Events.length, 1);
  assert.equal(ga4Events[0].event_label, 'fixed_indemnity_inline_enrollment_call');
});

test('funnel phone fallback does not double-wire analytics-owned links', () => {
  const link = makeFunnelLink();
  loadFunnel({
    phoneHelper: () => {},
    selectorResults: { 'a[href^="tel:"]': [link] }
  });

  assert.equal(link.listenerCount('click'), 0);
});

test('funnel phone fallback remains available without analytics.js', () => {
  const link = makeFunnelLink();
  const w = loadFunnel({
    pathname: '/blog/fixed-indemnity-analysis.html',
    selectorResults: { 'a[href^="tel:"]': [link] }
  });

  link.dispatchClick();

  assert.equal(w.dataLayer.filter((entry) => entry.event === 'PhoneCallClick').length, 1);
});

test('explicit self-service CTAs fire one labeled, non-sensitive external_quote_click each', () => {
  for (const analyticsLabel of [
    'fixed_indemnity_inline_self_service_apply',
    'fixed_indemnity_lower_self_service_apply'
  ]) {
    const gtagCalls = [];
    const link = makeFunnelLink({ analyticsLabel });
    const w = loadFunnel({
      pathname: '/blog/fixed-indemnity-analysis.html',
      gtagImpl: (...args) => gtagCalls.push(args),
      selectorResults: { [EXTERNAL_QUOTE_SELECTOR]: [link] }
    });

    link.dispatchClick();

    const dataLayerEvents = w.dataLayer.filter((entry) => entry.event === 'ExternalQuoteClick');
    const ga4Events = gtagCalls.filter((call) => call[0] === 'event' && call[1] === 'external_quote_click');
    assert.equal(dataLayerEvents.length, 1);
    assert.equal(ga4Events.length, 1);
    assert.equal(dataLayerEvents[0].page_type, 'blog');
    assert.equal(dataLayerEvents[0].event_params.content_name, analyticsLabel);
    assert.equal(ga4Events[0][2].content_name, analyticsLabel);
    assert.equal(ga4Events[0][2].page_type, 'blog');

    const emittedParams = JSON.stringify({ dataLayerEvents, ga4Events });
    assert.doesNotMatch(emittedParams, /https?:|brokerid|tel:|AA5045127/i);
  }
});

test('fixed-indemnity enrollment CTAs declare scoped analytics attributes', () => {
  assert.match(FIXED_INDEMNITY_HTML, /data-analytics-label="fixed_indemnity_inline_enrollment_call"/);
  assert.match(FIXED_INDEMNITY_HTML, /data-funnel-external-quote data-analytics-label="fixed_indemnity_inline_self_service_apply"/);
  assert.match(FIXED_INDEMNITY_HTML, /data-funnel-external-quote data-analytics-label="fixed_indemnity_lower_self_service_apply"/);
});

test('legacy phone_call remains supported through shared helper', () => {
  const { sandbox, dataLayer } = loadAnalytics();

  sandbox.trackPhoneCall('legacy_call_button');

  assert.ok(dataLayer.some((entry) => entry.event === 'phone_call_click'), 'canonical event still fires');
  assert.ok(dataLayer.some((entry) => entry.event === 'phone_call'), 'legacy phone_call event still fires');
});

test('website-call number swapping stays disabled while click telemetry remains separate', () => {
  assert.match(ANALYTICS_SRC, /Phone conversion swaps are disabled/);
  assert.doesNotMatch(
    ANALYTICS_SRC,
    /phone_conversion_number:\s*'\(863\) 474-2500'/
  );
  assert.doesNotMatch(ANALYTICS_SRC, /phone_conversion_callback: applyGoogleForwardingNumber/);
  assert.match(ANALYTICS_SRC, /pushDataLayerEvent\('phone_call_click', params\);/);
  assert.doesNotMatch(ANALYTICS_SRC, /LHIEnhancedConversions|ENHANCED_CONVERSIONS_ENABLED/i);
  assert.doesNotMatch(ANALYTICS_SRC, /sha256_/i);
  assert.doesNotMatch(ANALYTICS_SRC, /gtag\(\s*['"]set['"]\s*,\s*['"]user_data['"]|user_\s*\+\s*['"]data['"]/);
});

test('tel clicks fire before deferred init without eager Ads phone conversion tags', () => {
  const phoneLink = makeWebsiteCallLink({ text: 'Call David' });
  const loaded = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/about/',
    phoneLinks: [phoneLink]
  });

  assert.deepEqual(loaded.appendedScripts, [], 'Google tags stay deferred until general analytics init');
  assert.equal(
    loaded.dataLayer.some((entry) => entry && entry[0] === 'config' && String(entry[1] || '').startsWith('AW-300112445')),
    false,
    'Ads phone conversion configs are not queued eagerly'
  );
  assert.equal(loaded.dataLayer.some((entry) => entry && entry.event === 'gtm.js'), false, 'general GTM remains deferred');

  loaded.clickTel();

  assert.equal(loaded.dataLayer.filter((entry) => entry && entry.event === 'phone_call_click').length, 1);

  const productionPageWithoutPhone = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/no-phone-test/'
  });
  productionPageWithoutPhone.dispatch('DOMContentLoaded');
  productionPageWithoutPhone.runTimeouts();
  assert.deepEqual(productionPageWithoutPhone.appendedScripts, [], 'pages without phone links keep all Google tags deferred');
});

test('deferred init safely loads the GA4 Google tag once on a production page without phone links', () => {
  const loaded = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/no-phone-test/',
    readyState: 'complete'
  });

  assert.deepEqual(loaded.appendedScripts, [], 'the no-phone guard keeps gtag.js deferred');
  loaded.sandbox.gtag = undefined;
  assert.doesNotThrow(() => loaded.runTimeouts(), 'deferred init restores the queue before configuring GA4');

  const googleTagScripts = loaded.appendedScripts
    .map((script) => script.src)
    .filter((src) => src.startsWith('https://www.googletagmanager.com/gtag/js?id='));
  assert.deepEqual(googleTagScripts, ['https://www.googletagmanager.com/gtag/js?id=G-W45RMKHXV0']);
  assert.equal(typeof loaded.sandbox.gtag, 'function');
  assert.equal(
    loaded.dataLayer.filter((entry) => entry && entry[0] === 'config' && entry[1] === 'G-W45RMKHXV0').length,
    1
  );

  loaded.runTimeouts();
  assert.equal(
    loaded.appendedScripts.filter((script) => script.src.startsWith('https://www.googletagmanager.com/gtag/js?id=')).length,
    1,
    'deferred initialization cannot request gtag.js twice'
  );
});

test('deferred init loads GA4 on a production phone page without Ads phone conversion tags', () => {
  const phoneLink = makeWebsiteCallLink({ text: 'Call David' });
  const loaded = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/about/',
    phoneLinks: [phoneLink],
    readyState: 'complete'
  });

  assert.deepEqual(loaded.appendedScripts, [], 'phone pages no longer request Ads tags before deferred init');
  loaded.runTimeouts();
  const googleTagScripts = loaded.appendedScripts
    .map((script) => script.src)
    .filter((src) => src.startsWith('https://www.googletagmanager.com/gtag/js?id='));
  assert.deepEqual(googleTagScripts, ['https://www.googletagmanager.com/gtag/js?id=G-W45RMKHXV0']);
  assert.equal(
    loaded.dataLayer.filter((entry) => entry && entry[0] === 'config' && entry[1] === 'G-W45RMKHXV0').length,
    1
  );
  assert.equal(
    loaded.dataLayer.some((entry) => entry && entry[0] === 'config' && String(entry[1] || '').startsWith('AW-300112445')),
    false
  );
});

test('Google consent default is queued before any gtag config after deferred init', () => {
  const phoneLink = makeWebsiteCallLink({ text: 'Call David' });
  const phonePage = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/about/',
    phoneLinks: [phoneLink],
    readyState: 'complete'
  });
  phonePage.runTimeouts();
  const consentIndex = gtagCommandIndex(phonePage.dataLayer, 'consent', 'default');
  const firstConfigIndex = gtagCommands(phonePage.dataLayer).findIndex((entry) => entry[0] === 'config');
  assert.ok(consentIndex >= 0, 'consent default is set during deferred init');
  assert.ok(consentIndex < firstConfigIndex, 'consent default precedes the first gtag config');
  assert.equal(phonePage.dataLayer[consentIndex][2].analytics_storage, 'granted');
  assert.equal(phonePage.dataLayer[consentIndex][2].ad_storage, 'granted');
  assert.equal(phonePage.dataLayer[consentIndex][2].wait_for_update, 500);

  const idleHome = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/',
    readyState: 'complete'
  });
  assert.equal(gtagCommandIndex(idleHome.dataLayer, 'consent', 'default'), -1, 'consent waits for deferred init on pages without phone links');
  idleHome.runTimeouts();
  const homeConsent = gtagCommandIndex(idleHome.dataLayer, 'consent', 'default');
  const homeConfig = gtagCommands(idleHome.dataLayer).findIndex((entry) => entry[0] === 'config');
  assert.ok(homeConsent >= 0);
  assert.ok(homeConsent < homeConfig);
});

test('idle production homepage sends one GA4 page_view as the first GA4 event', () => {
  assert.match(
    ANALYTICS_SRC,
    /window\.gtag\('event', 'page_view', \{\s*send_to: 'G-W45RMKHXV0',\s*page_location: ga4PageLocation\(\),\s*page_title: document\.title\s*\}\);/s
  );
  assert.match(ANALYTICS_SRC, /send_page_view: false,\s*debug_mode: IS_ANALYTICS_DEBUG/s);

  const loaded = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/',
    readyState: 'complete'
  });

  assert.equal(
    gtagCommandIndex(loaded.dataLayer, 'event', 'page_view'),
    -1,
    'page_view waits for deferred init'
  );

  loaded.runTimeouts();

  const commands = gtagCommands(loaded.dataLayer);
  const ga4Config = commands.find((entry) => entry[0] === 'config' && entry[1] === 'G-W45RMKHXV0');
  assert.ok(ga4Config, 'GA4 config runs during deferred init');
  assert.equal(ga4Config[2].send_page_view, false);

  const pageViews = commands.filter((entry) => entry[0] === 'event' && entry[1] === 'page_view');
  assert.equal(pageViews.length, 1, 'exactly one manual page_view, not config auto + manual');
  assert.equal(pageViews[0][2].send_to, 'G-W45RMKHXV0');
  assert.equal(pageViews[0][2].page_location, 'https://lakelandhealthinsurance.com/');
  assert.equal(pageViews[0][2].page_title, 'Lakeland Health Insurance');

  const firstGa4Event = commands.find((entry) => entry[0] === 'event');
  assert.equal(firstGa4Event[1], 'page_view', 'page_view is the first gtag event');
  assert.equal(
    commands.filter((entry) => entry[0] === 'event' && entry[1] === 'medicare_content_view').length,
    0
  );
});

test('GA4 page_location keeps sanitized UTMs and gclid after the landing query is snapshotted', () => {
  const loaded = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/get-help/',
    search: '?utm_source=facebook&utm_medium=social&utm_campaign=florida_brand&gclid=OpaqueGoogleClickIdentifier123&zip_code=33805&intent=medicare',
    readyState: 'complete'
  });
  loaded.runTimeouts();
  const pageViews = gtagCommands(loaded.dataLayer).filter((entry) => entry[0] === 'event' && entry[1] === 'page_view');
  assert.equal(pageViews.length, 1);
  assert.equal(
    pageViews[0][2].page_location,
    'https://lakelandhealthinsurance.com/get-help/?utm_source=facebook&utm_medium=social&utm_campaign=florida_brand&gclid=OpaqueGoogleClickIdentifier123'
  );
  assert.doesNotMatch(pageViews[0][2].page_location, /zip_code|intent=/);
  assert.match(loaded.sandbox.document.cookie, /_gcl_aw=GCL\.\d+\.OpaqueGoogleClickIdentifier123/);

  const metaPaidOtherNormalized = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/aca-2027-check/',
    search: '?ref=carrier_exit_fl_2027&utm_source=fb_ig&utm_medium=paid_msg&utm_campaign=lhi_2027_aca_msg_polk_fl&utm_content=aca_msg01_exit_crosswalk_2027&utm_term=polk_central_fl_u65',
    readyState: 'complete'
  });
  metaPaidOtherNormalized.runTimeouts();
  const metaPageViews = gtagCommands(metaPaidOtherNormalized.dataLayer).filter((entry) => entry[0] === 'event' && entry[1] === 'page_view');
  assert.equal(metaPageViews.length, 1);
  assert.equal(
    metaPageViews[0][2].page_location,
    'https://lakelandhealthinsurance.com/aca-2027-check/?utm_source=fb&utm_medium=paid_social&utm_campaign=lhi_2027_aca_msg_polk_fl&utm_content=aca_msg01_exit_crosswalk_2027&utm_term=polk_central_fl_u65'
  );

  const barePaidFbclid = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/medicare-2027-check/',
    search: '?fbclid=PAZXh0bgNhZW0BMABhZGlkAas256OpaqueClickIdToken',
    readyState: 'complete'
  });
  barePaidFbclid.runTimeouts();
  const barePageViews = gtagCommands(barePaidFbclid.dataLayer).filter((entry) => entry[0] === 'event' && entry[1] === 'page_view');
  assert.equal(barePageViews.length, 1);
  assert.equal(
    barePageViews[0][2].page_location,
    'https://lakelandhealthinsurance.com/medicare-2027-check/?utm_source=fb&utm_medium=paid_social'
  );
});

test('listener-order-safe DOMContentLoaded retry does not load Ads phone conversion tags for late template links', () => {
  const phoneLinks = [];
  const loaded = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/about/',
    phoneLinks,
    readyState: 'interactive'
  });
  const lateLink = makeWebsiteCallLink({ text: 'Call David', nested: true });

  assert.deepEqual(loaded.appendedScripts, [], 'no Google tag loads before a canonical phone link exists');
  loaded.sandbox.document.addEventListener('DOMContentLoaded', () => phoneLinks.push(lateLink));
  loaded.dispatch('DOMContentLoaded');
  assert.deepEqual(loaded.appendedScripts, [], 'analytics retry waits until every DOMContentLoaded listener has run');
  loaded.runTimeouts();

  assert.deepEqual(loaded.appendedScripts, [], 'late phone links do not trigger Ads phone conversion tags');
  assert.equal(
    loaded.dataLayer.filter((entry) => entry && entry[0] === 'config' && String(entry[1] || '').startsWith('AW-300112445')).length,
    0
  );

  loaded.dispatch('DOMContentLoaded');
  loaded.runTimeouts();
  assert.deepEqual(loaded.appendedScripts, [], 'a repeated retry still does not append Ads tags');
});

test('cached Google forwarding number is applied immediately to a late replacement link', () => {
  const initialLink = makeWebsiteCallLink({ text: 'Call 863-640-3102' });
  const phoneLinks = [initialLink];
  const loaded = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/about/',
    phoneLinks,
    readyState: 'interactive'
  });
  const tracking = loaded.sandbox.LHIWebsiteCallTracking;
  const lateLink = makeWebsiteCallLink({
    text: 'Call David',
    ariaLabel: 'Call David',
    nested: true
  });
  const originalIcon = lateLink.__testIcon;

  assert.equal(tracking.applyGoogleForwardingNumber('(407) 555-0112', '+14075550112'), 1);
  loaded.sandbox.document.addEventListener('DOMContentLoaded', () => phoneLinks.splice(0, phoneLinks.length, lateLink));
  loaded.dispatch('DOMContentLoaded');
  loaded.runTimeouts();

  assert.equal(lateLink.getAttribute('href'), 'tel:+14075550112');
  assert.equal(lateLink.getAttribute('data-lhi-business-phone'), '+18636403102');
  assert.equal(lateLink.getAttribute('aria-label'), 'Call David, (407) 555-0112');
  assert.match(lateLink.textContent, /\(407\) 555-0112/);
  assert.equal(lateLink.childNodes[0], originalIcon, 'late-link nested markup is preserved');
  assert.equal(loaded.appendedScripts.length, 0, 'cached application does not load Ads phone conversion tags');

  loaded.dispatch('click', lateLink);
  const canonical = loaded.dataLayer.filter((entry) => entry && entry.event === 'phone_call_click');
  assert.equal(canonical.length, 1);
  assert.equal(canonical[0].event_label, 'Call David');
});

test('website-call callback updates every link, preserves labels and markup, and is idempotent', () => {
  const numericLink = makeWebsiteCallLink({
    text: 'Call 863-640-3102',
    ariaLabel: 'Call David at 863-640-3102'
  });
  const labelLink = makeWebsiteCallLink({
    text: 'Call David',
    ariaLabel: 'Call David',
    nested: true
  });
  const originalIcon = labelLink.__testIcon;
  const loaded = loadAnalytics({ phoneLinks: [numericLink, labelLink] });
  const tracking = loaded.sandbox.LHIWebsiteCallTracking;

  assert.equal(tracking.applyGoogleForwardingNumber('(407) 555-0112', '+14075550112'), 2);
  for (const link of [numericLink, labelLink]) {
    assert.equal(link.getAttribute('href'), 'tel:+14075550112');
    assert.match(link.textContent, /\(407\) 555-0112/);
    assert.equal(link.getAttribute('data-lhi-business-phone'), '+18636403102');
  }
  assert.equal(labelLink.childNodes[0], originalIcon, 'existing icon markup is preserved');
  assert.equal(labelLink.getAttribute('aria-label'), 'Call David, (407) 555-0112');
  assert.equal(numericLink.getAttribute('aria-label'), 'Call David at (407) 555-0112');

  assert.equal(tracking.applyGoogleForwardingNumber('(321) 555-0199', '+13215550199'), 2);
  assert.equal(labelLink.getAttribute('href'), 'tel:+13215550199');
  assert.match(labelLink.textContent, /\(321\) 555-0199/);
  assert.doesNotMatch(labelLink.textContent, /\(407\) 555-0112/);
  assert.equal(labelLink.querySelector('[data-lhi-forwarding-number]').textContent, ': (321) 555-0199');

  assert.equal(tracking.applyGoogleForwardingNumber('(321) 555-0199', '+13215550199'), 0);
  assert.ok(labelLink.querySelector('[data-lhi-forwarding-number]'), 'forwarding suffix is not duplicated');
  assert.equal(labelLink.getAttribute('aria-label'), 'Call David, (321) 555-0199');

  loaded.dispatch('click', labelLink);
  const canonical = loaded.dataLayer.filter((entry) => entry && entry.event === 'phone_call_click');
  assert.equal(canonical.length, 1);
  assert.equal(canonical[0].event_label, 'Call David', 'forwarding number does not create a dynamic analytics label');
});

test('website-call callback rejects malformed forwarding values without changing links', () => {
  const link = makeWebsiteCallLink({ text: 'Call David' });
  const tracking = loadAnalytics({ phoneLinks: [link] }).sandbox.LHIWebsiteCallTracking;

  assert.equal(tracking.applyGoogleForwardingNumber('<script>alert(1)</script>', '+14075550112'), 0);
  assert.equal(tracking.applyGoogleForwardingNumber('(407) 555-0112', 'javascript:alert(1)'), 0);
  assert.equal(link.getAttribute('href'), 'tel:+18636403102');
  assert.equal(link.textContent, 'Call David');
});

test('first-party attribution loads immediately on the homepage, Get Help, and paid landing pages', () => {
  for (const pathname of ['/', '/get-help/', '/lp/aca/', '/lp/medicare/', '/lp/gap/']) {
    const { appendedScripts } = loadAnalytics({ pathname });
    assert.ok(
      appendedScripts.some((script) => script.src === '/js/funnel.js?v=20261112-audit-release-v1'),
      `${pathname} requests the attribution bus during analytics initialization`
    );
  }
});

test('first-party delivery bus loads immediately on any parsed tracked form page', () => {
  const { appendedScripts } = loadAnalytics({
    pathname: '/brandon-health-insurance/',
    trackedForm: true
  });

  assert.ok(
    appendedScripts.some((script) => script.src === '/js/funnel.js?v=20261112-audit-release-v1'),
    'a tracked city-page form requests the delivery bus during analytics initialization'
  );
});

test('tracked form pages with a direct funnel script do not request it twice', () => {
  const { appendedScripts } = loadAnalytics({
    pathname: '/plans/',
    trackedForm: true,
    funnelScriptPresent: true
  });

  assert.equal(
    appendedScripts.some((script) => script.src === '/js/funnel.js?v=20261112-audit-release-v1'),
    false
  );
});

test('Medicare page context classifies hub, education, selection, and transaction pages exactly', () => {
  const hub = loadAnalytics({ pathname: '/MEDICARE/index.html' }).sandbox;
  const education = loadAnalytics({ pathname: '/moving-florida-medicare/' }).sandbox;
  const selection = loadAnalytics({ pathname: '/BEST-MEDICARE-BROKER-LAKELAND-FL/index.html' }).sandbox;
  const transaction = loadAnalytics({ pathname: '/medicare-broker-lakeland-fl/' }).sandbox;

  assert.deepEqual(JSON.parse(JSON.stringify(hub.LHIMedicareAttribution.pageContext(hub.location.pathname))), {
    schema_version: 'medicare-attribution.v1',
    page_key: 'medicare',
    page_role: 'hub',
    content_cluster: 'lakeland_medicare_broker',
    intent: 'medicare'
  });
  assert.deepEqual(JSON.parse(JSON.stringify(education.LHIMedicareAttribution.pageContext(education.location.pathname))), {
    schema_version: 'medicare-attribution.v1',
    page_key: 'moving_florida_medicare',
    page_role: 'education',
    content_cluster: 'lakeland_medicare_broker',
    intent: 'medicare'
  });
  assert.deepEqual(JSON.parse(JSON.stringify(selection.LHIMedicareAttribution.pageContext(selection.location.pathname))), {
    schema_version: 'medicare-attribution.v1',
    page_key: 'best_medicare_broker_lakeland_fl',
    page_role: 'selection',
    content_cluster: 'lakeland_medicare_broker',
    intent: 'medicare'
  });
  assert.deepEqual(JSON.parse(JSON.stringify(transaction.LHIMedicareAttribution.pageContext(transaction.location.pathname))), {
    schema_version: 'medicare-attribution.v1',
    page_key: 'medicare_broker_lakeland_fl',
    page_role: 'transaction',
    content_cluster: 'lakeland_medicare_broker',
    intent: 'medicare'
  });
  assert.equal(selection.LHIMedicareAttribution.pageContext('/blog/best-medicare-broker-lakeland-fl/'), null);
});

test('Coverage Center Medicare lane carries approved source keys without forcing generic Get Help to Medicare', () => {
  const coverage = loadAnalytics({ pathname: '/coverage-center/' }).sandbox;
  assert.deepEqual(JSON.parse(JSON.stringify(coverage.LHIMedicareAttribution.pageContext('/coverage-center/'))), {
    schema_version: 'medicare-attribution.v1',
    page_key: 'coverage_center',
    page_role: 'hub',
    content_cluster: 'lakeland_medicare_broker',
    intent: 'medicare'
  });
  assert.deepEqual(JSON.parse(JSON.stringify(coverage.LHIMedicareAttribution.sourceContext(
    '?intent=medicare&source_page_key=coverage_center&source_cta_key=plan_review_medicare_lane'
  ))), {
    schema_version: 'medicare-attribution.v1',
    source_page_key: 'coverage_center',
    source_page_role: 'hub',
    source_cta_key: 'plan_review_medicare_lane',
    content_cluster: 'lakeland_medicare_broker',
    intent: 'medicare'
  });
  assert.equal(coverage.LHIMedicareAttribution.sourceContext(
    '?intent=medicare&source_page_key=coverage_center&source_cta_key=plan_review_hero'
  ), null);

  const medicareLane = makeAnalyticsLink({
    href: '/get-help/?intent=medicare',
    medicareCta: 'plan_review_medicare_lane'
  });
  const medicareLoaded = loadAnalytics({ pathname: '/coverage-center/', link: medicareLane });
  medicareLoaded.dispatch('click');
  const medicareDestination = new URL(medicareLane.getAttribute('href'), 'https://lakelandhealthinsurance.com');
  assert.equal(medicareDestination.pathname, '/get-help/');
  assert.equal(medicareDestination.searchParams.get('intent'), 'medicare');
  assert.equal(medicareDestination.searchParams.get('source_page_key'), 'coverage_center');
  assert.equal(medicareDestination.searchParams.get('source_cta_key'), 'plan_review_medicare_lane');
  assert.equal(medicareLoaded.dataLayer.some((entry) => entry && entry.event === 'MedicareCtaClick'), true);

  const hero = makeAnalyticsLink({ href: '/get-help/' });
  const heroLoaded = loadAnalytics({ pathname: '/coverage-center/', link: hero });
  heroLoaded.dispatch('click');
  assert.equal(hero.getAttribute('href'), '/get-help/');
  assert.equal(heroLoaded.dataLayer.some((entry) => entry && entry.event === 'MedicareCtaClick'), false);

  const header = makeAnalyticsLink({ href: '/get-help/', ancestors: ['.cta-group'] });
  const headerLoaded = loadAnalytics({ pathname: '/coverage-center/', link: header });
  headerLoaded.dispatch('click');
  assert.equal(header.getAttribute('href'), '/get-help/');
  assert.equal(headerLoaded.dataLayer.some((entry) => entry && entry.event === 'MedicareCtaClick'), false);

  const under65 = makeAnalyticsLink({ href: '/get-help/?intent=under-65' });
  const under65Loaded = loadAnalytics({ pathname: '/coverage-center/', link: under65 });
  under65Loaded.dispatch('click');
  assert.equal(under65.getAttribute('href'), '/get-help/?intent=under-65');
  assert.equal(under65Loaded.dataLayer.some((entry) => entry && entry.event === 'MedicareCtaClick'), false);

  assert.match(COVERAGE_CENTER_HTML, /<body[^>]*data-page-key="coverage_center"[^>]*data-page-role="hub"[^>]*data-content-cluster="lakeland_medicare_broker"/);
  assert.match(COVERAGE_CENTER_HTML, /href="\/get-help\/"/);
  assert.match(COVERAGE_CENTER_HTML, /href="\/get-help\/\?intent=under-65"/);
  assert.match(COVERAGE_CENTER_HTML, /data-medicare-cta="plan_review_medicare_lane"/);
  const medicareCta = getHelpCtas(COVERAGE_CENTER_HTML).find((cta) => cta.ctaKey === 'plan_review_medicare_lane');
  assert.ok(medicareCta, 'Coverage Center Medicare lane is keyed');
  const medicareUrl = new URL(medicareCta.href, 'https://lakelandhealthinsurance.com');
  assert.equal(medicareUrl.searchParams.get('intent'), 'medicare');
  assert.equal(medicareUrl.searchParams.get('source_page_key'), 'coverage_center');
  assert.equal(medicareUrl.searchParams.get('source_cta_key'), 'plan_review_medicare_lane');
  assert.equal(medicareUrl.searchParams.has('source_page_role'), false);

  const funnelSource = loadFunnel().LHI._t.canonicalSourceContext({
    source_page_key: 'coverage_center',
    source_cta_key: 'plan_review_medicare_lane'
  });
  assert.deepEqual(JSON.parse(JSON.stringify(funnelSource)), {
    schema_version: 'medicare-attribution.v1',
    source_page_key: 'coverage_center',
    source_page_role: 'hub',
    source_cta_key: 'plan_review_medicare_lane',
    content_cluster: 'lakeland_medicare_broker',
    intent: 'medicare'
  });
});

test('Medicare content view emits once after GA4 page_view with only the versioned allowlisted context', () => {
  const loaded = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/best-medicare-broker-lakeland-fl/',
    readyState: 'complete'
  });
  assert.equal(
    loaded.dataLayer.filter((entry) => entry && entry.event === 'MedicareContentView').length,
    0,
    'MedicareContentView must not fire at script evaluate'
  );

  loaded.runTimeouts();

  const commands = gtagCommands(loaded.dataLayer);
  const pageViewIndex = commands.findIndex((entry) => entry[0] === 'event' && entry[1] === 'page_view');
  const medicareIndex = commands.findIndex((entry) => entry[0] === 'event' && entry[1] === 'medicare_content_view');
  assert.ok(pageViewIndex >= 0, 'production Medicare pages still send page_view');
  assert.ok(medicareIndex > pageViewIndex, 'medicare_content_view is not the first GA4 hit');

  const views = loaded.dataLayer.filter((entry) => entry && entry.event === 'MedicareContentView');

  assert.equal(views.length, 1);
  assert.deepEqual(Object.keys(views[0]).sort(), [
    'content_cluster',
    'event',
    'event_id',
    'intent',
    'page_key',
    'page_role',
    'schema_version'
  ]);
  assert.match(views[0].event_id, /^lhi_measurement_/);
  assert.equal(views[0].page_key, 'best_medicare_broker_lakeland_fl');
  assert.equal(views[0].page_role, 'selection');

  const directGA4 = loaded.dataLayer.filter((entry) => entry && entry[0] === 'event' && entry[1] === 'medicare_content_view');
  assert.equal(directGA4.length, 1);
  assert.equal(directGA4[0][2].event_id, views[0].event_id);
});

test('Medicare CTA click uses a registered key, preserves safe campaign values, and ignores link text', () => {
  const link = makeAnalyticsLink({
    href: '/get-help/',
    medicareCta: 'request_review_hero'
  });
  const { dataLayer, sessionStorage, dispatch } = loadAnalytics({
    pathname: '/best-medicare-broker-lakeland-fl/',
    search: '?utm_source=google&utm_campaign=medicare_review&utm_term=jane%40example.com',
    link
  });

  dispatch('click');

  const clicks = dataLayer.filter((entry) => entry && entry.event === 'MedicareCtaClick');
  assert.equal(clicks.length, 1);
  assert.deepEqual(Object.keys(clicks[0]).sort(), [
    'content_cluster',
    'cta_key',
    'event',
    'event_id',
    'intent',
    'page_key',
    'page_role',
    'schema_version'
  ]);
  assert.equal(clicks[0].cta_key, 'request_review_hero');
  assert.equal(JSON.stringify(clicks[0]).includes('Jane Doe'), false);
  assert.equal(JSON.stringify(clicks[0]).includes('jane@example.com'), false);
  assert.equal(JSON.stringify(clicks[0]).includes('863-640-3102'), false);

  const destination = new URL(link.getAttribute('href'), 'https://lakelandhealthinsurance.com');
  assert.equal(destination.pathname, '/get-help/');
  assert.equal(destination.searchParams.get('intent'), 'medicare');
  assert.equal(destination.searchParams.get('source_page_key'), 'best_medicare_broker_lakeland_fl');
  assert.equal(destination.searchParams.get('source_cta_key'), 'request_review_hero');
  assert.equal(destination.searchParams.get('utm_source'), 'google');
  assert.equal(destination.searchParams.get('utm_campaign'), 'medicare_review');
  assert.equal(destination.searchParams.has('utm_term'), false);

  const stored = JSON.parse(sessionStorage.getItem('lhi_medicare_source'));
  assert.equal(stored.source_page_role, 'selection');
  assert.equal(stored.source_cta_key, 'request_review_hero');
});

test('Medicare attribution rejects tampered page, CTA, and campaign values', () => {
  const unregistered = makeAnalyticsLink({
    href: '/get-help/',
    medicareCta: 'jane@example.com'
  });
  const loaded = loadAnalytics({
    pathname: '/best-medicare-broker-lakeland-fl/',
    link: unregistered
  });

  loaded.dispatch('click');

  assert.equal(loaded.dataLayer.some((entry) => entry && entry.event === 'MedicareCtaClick'), false);
  assert.equal(unregistered.getAttribute('href'), '/get-help/');
  assert.equal(loaded.sessionStorage.getItem('lhi_medicare_source'), null);

  const helper = loaded.sandbox.LHIMedicareAttribution;
  assert.equal(helper.sourceContext('?intent=medicare&source_page_key=unknown&source_cta_key=request_review_hero'), null);
  assert.equal(helper.sourceContext('?intent=medicare&source_page_key=best_medicare_broker_lakeland_fl&source_cta_key=unknown'), null);
  assert.equal(helper.sourceContext('?intent=aca&source_page_key=best_medicare_broker_lakeland_fl&source_cta_key=request_review_hero'), null);
  for (const hostileKey of ['constructor', 'toString', '__proto__']) {
    assert.equal(helper.sourceContext(`?intent=medicare&source_page_key=${hostileKey}&source_cta_key=request_review_hero`), null);
    assert.equal(helper.sourceContext(`?intent=medicare&source_page_key=best_medicare_broker_lakeland_fl&source_cta_key=${hostileKey}`), null);

    const hostileLink = makeAnalyticsLink({
      href: '/get-help/',
      medicareCta: hostileKey
    });
    const hostileLoaded = loadAnalytics({
      pathname: '/best-medicare-broker-lakeland-fl/',
      link: hostileLink
    });
    hostileLoaded.dispatch('click');
    assert.equal(hostileLoaded.dataLayer.some((entry) => entry && entry.event === 'MedicareCtaClick'), false);
    assert.equal(hostileLink.getAttribute('href'), '/get-help/');
  }
  assert.equal(helper.approvedCampaignValue('jane@example.com'), null);
  assert.equal(helper.approvedCampaignValue('863-640-3102'), null);
  assert.equal(helper.approvedCampaignValue('FACEBOOK'), 'facebook');
  assert.equal(helper.approvedCampaignValue('Retiree Spouse Tips!'), 'retireespousetips');
  assert.equal(helper.approvedCampaignValue('<script>alert(1)</script>'), 'scriptalert1script');
  assert.equal(helper.approvedCampaignValue('🎉🎉🎉'), null);
  assert.equal(helper.approvedCampaignValue('a'.repeat(80)), 'a'.repeat(64));

  assert.deepEqual(JSON.parse(JSON.stringify(helper.sourceContext(
    '?intent=medicare&source_page_key=best_medicare_broker_lakeland_fl&source_page_role=transaction&source_cta_key=request_review_hero'
  ))), {
    schema_version: 'medicare-attribution.v1',
    source_page_key: 'best_medicare_broker_lakeland_fl',
    source_page_role: 'selection',
    source_cta_key: 'request_review_hero',
    content_cluster: 'lakeland_medicare_broker',
    intent: 'medicare'
  });
});

test('Medicare source pages declare exact roles and deterministic keyed Get Help CTAs', () => {
  for (const [html, expected] of [
    [MEDICARE_HUB_HTML, {
      pageKey: 'medicare',
      pageRole: 'hub',
      ctaKeys: ['csnp_section', 'request_review_process', 'start_review_final', 'start_review_hero']
    }],
    [MEDICARE_BROKER_HTML, {
      pageKey: 'medicare_broker_lakeland_fl',
      pageRole: 'transaction',
      ctaKeys: ['request_review_final', 'request_review_hero', 'request_review_verification']
    }],
    ...MEDICARE_EDUCATION_PAGES.map((page) => [page.html, page])
  ]) {
    assert.match(html, new RegExp(`<body[^>]*data-page-key="${expected.pageKey}"[^>]*data-page-role="${expected.pageRole}"[^>]*data-content-cluster="lakeland_medicare_broker"`));
    const ctas = getHelpCtas(html);
    assert.ok(ctas.length > 0, `${expected.pageKey} has Get Help CTAs`);
    assert.equal(ctas.some((cta) => cta.ctaKey === null), false, `${expected.pageKey} has an unkeyed in-content Get Help CTA`);
    assert.deepEqual(ctas.map((cta) => cta.ctaKey).sort(), expected.ctaKeys);
    assert.match(html, /\/js\/analytics\.js\?v=20261112-audit-release-v1/);

    for (const cta of ctas) {
      const url = new URL(cta.href, 'https://lakelandhealthinsurance.com');
      assert.equal(url.pathname, '/get-help/');
      assert.equal(url.searchParams.get('intent'), 'medicare');
      assert.equal(url.searchParams.get('source_page_key'), expected.pageKey);
      assert.equal(url.searchParams.get('source_cta_key'), cta.ctaKey);
      assert.equal(url.searchParams.has('source_page_role'), false, 'role is derived from the registry, not trusted from the URL');
    }
  }

  assert.match(MEDICARE_BROKER_HTML, /href="#how-to-choose" data-medicare-cta="selection_guide_nav"/);
  assert.doesNotMatch(MEDICARE_BROKER_HTML, /href="\/best-medicare-broker-lakeland-fl\//);
});

test('Lead tracking sets pending thank-you lead marker', () => {
  const w = loadFunnel({ pathname: '/lp/aca/' });
  const eventID = '223e4567-e89b-42d3-a456-426614174000';

  w.LHI.track('Lead', {
    content_name: 'first_party_lead',
    step: 'submit',
    event_id: eventID,
    acceptance_status: 'forms_accepted'
  });

  const raw = w.sessionStorage.getItem('lhi_lead_submitted');
  assert.ok(raw, 'pending lead marker stored');
  const marker = JSON.parse(raw);
  assert.equal(marker.event_id, eventID);
  assert.equal(marker.content_name, 'first_party_lead');
  assert.equal(marker.page_type, 'lp_aca');
  assert.equal(marker.page_path, '/lp/aca/');
  assert.equal(typeof marker.fired_at, 'number');
  const leadEvents = w.dataLayer.filter((entry) => entry && entry.event === 'Lead');
  assert.equal(leadEvents.length, 1, 'one GTM Lead event fires at the delivery boundary');
  assert.equal(leadEvents[0].event_id, marker.event_id);
});

test('Lead tracking fails closed without a Forms-accepted server receipt', () => {
  const w = loadFunnel({ pathname: '/get-help/' });

  assert.equal(w.LHI.track('Lead', { content_name: 'get_help_lead_form' }), false);
  assert.equal(w.LHI.track('Lead', {
    content_name: 'first_party_lead',
    event_id: '323e4567-e89b-42d3-a456-426614174000'
  }), false);
  assert.equal(w.LHI.track('Lead', {
    content_name: 'first_party_lead',
    event_id: 'not-approved',
    acceptance_status: 'forms_accepted'
  }), false);

  assert.equal(w.dataLayer.some((entry) => entry && entry.event === 'Lead'), false);
  assert.equal(w.sessionStorage.getItem('lhi_lead_submitted'), null);
});

test('Lead tracking emits one GTM event for one accepted server event ID', () => {
  const w = loadFunnel({ pathname: '/get-help/' });
  const receipt = {
    content_name: 'first_party_lead',
    step: 'submit',
    event_id: '423e4567-e89b-42d3-a456-426614174000',
    acceptance_status: 'forms_accepted'
  };

  assert.equal(w.LHI.track('Lead', receipt), true);
  assert.equal(w.LHI.track('Lead', receipt), false);
  assert.equal(w.LHI.track('Lead', Object.assign({}, receipt, {
    event_id: '523e4567-e89b-42d3-a456-426614174000'
  })), true);

  const leadEvents = w.dataLayer.filter((entry) => entry && entry.event === 'Lead');
  assert.equal(leadEvents.length, 2);
  assert.equal(leadEvents[0].event_id, receipt.event_id);
  assert.equal(leadEvents[1].event_id, '523e4567-e89b-42d3-a456-426614174000');
});

test('non-API Lead forms remain deliverable but never emit a canonical conversion', () => {
  const form = makeFunnelForm({
    apiOptOut: true,
    fields: { 'form-name': 'get-help' }
  });
  const w = loadFunnel({ pathname: '/get-help/', forms: [form] });
  let prevented = false;

  form.dispatchSubmit({ preventDefault() { prevented = true; } });

  assert.equal(prevented, false, 'native form delivery is not blocked');
  assert.equal(w.dataLayer.some((entry) => entry && entry.event === 'Lead'), false);
  assert.equal(w.sessionStorage.getItem('lhi_lead_submitted'), null);
});

test('city lead pages rely only on the canonical delivery bus', () => {
  for (const page of CITY_LEAD_PAGES) {
    assert.match(page.html, /<form\b[^>]*data-funnel-track[^>]*data-funnel-event="Lead"/i, `${page.route} has a canonical tracked form`);
    assert.doesNotMatch(page.html, /gtag\('event',\s*'lead_submit'/, `${page.route} has no legacy lead_submit event`);
    assert.doesNotMatch(page.html, /fetch\('\/'\s*,\s*\{[\s\S]{0,240}application\/x-www-form-urlencoded/, `${page.route} has no page-local direct Forms POST`);
  }
});

test('Medicare Lead fires once only after semantic Forms acceptance and carries canonical context', async () => {
  const calls = [];
  const form = makeFunnelForm({
    contentName: 'get_help_medicare',
    fields: {
      'form-name': 'get-help',
      full_name: 'Jane Doe',
      phone_number: '863-640-3102',
      email: 'jane@example.com',
      zip_code: '33801',
      coverage_status: 'Uninsured',
      best_time_to_reach: 'Anytime during business hours',
      normalized_intent: 'medicare',
      line_of_business: 'Medicare',
      need_timing: 'Within 30 days',
      source_page_key: 'best_medicare_broker_lakeland_fl',
      source_page_role: 'attacker-supplied-role',
      source_cta_key: 'request_review_hero',
      content_cluster: 'attacker-supplied-cluster',
      lead_priority: '',
      lead_priority_reason: ''
    }
  });
  const w = loadFunnel({
    pathname: '/get-help/',
    search: '?intent=medicare&source_page_key=best_medicare_broker_lakeland_fl&source_cta_key=request_review_hero',
    forms: [form],
    fetchImpl: (url, init) => {
      calls.push({ url, init });
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          ok: true,
          forms: true,
          event_id: '123e4567-e89b-42d3-a456-426614174000',
          accepted_at: '2026-08-14T14:00:00.000Z',
          source_page_key: 'best_medicare_broker_lakeland_fl',
          source_page_role: 'selection',
          source_cta_key: 'request_review_hero',
          content_cluster: 'lakeland_medicare_broker',
          lead_priority: 'high',
          lead_priority_reason: 'urgent_or_high_intent_with_contact_path'
        })
      });
    }
  });
  let prevented = false;
  let stopped = false;

  form.dispatchSubmit({
    preventDefault() { prevented = true; },
    stopImmediatePropagation() { stopped = true; }
  });
  await flushPromises();

  assert.equal(prevented, true);
  assert.equal(stopped, true);
  const apiCalls = calls.filter((call) => call.url === '/api/lead');
  assert.equal(apiCalls.length, 1);
  assert.equal(apiCalls[0].init.method, 'POST');
  assert.equal(apiCalls[0].init.headers['Content-Type'], 'application/json');

  const payload = JSON.parse(apiCalls[0].init.body);
  assert.equal(payload.content_name, 'get_help_medicare');
  assert.equal(payload['form-name'], 'get-help');
  assert.equal(payload.phone_number, '863-640-3102');
  assert.equal(payload.zip_code, '33801');

  const leadEvents = w.dataLayer.filter((entry) => entry && entry.event === 'Lead');
  assert.equal(leadEvents.length, 1, 'one GTM Lead event queued');
  const leadParams = JSON.parse(JSON.stringify(leadEvents[0]));
  assert.deepEqual(leadParams, {
    event: 'Lead',
    content_name: 'first_party_lead',
    step: 'submit',
    acceptance_status: 'forms_accepted',
    schema_version: 'medicare-attribution.v1',
    page_key: 'get_help',
    page_role: 'intake',
    source_page_key: 'best_medicare_broker_lakeland_fl',
    source_page_role: 'selection',
    source_cta_key: 'request_review_hero',
    content_cluster: 'lakeland_medicare_broker',
    intent: 'medicare',
    event_id: '123e4567-e89b-42d3-a456-426614174000',
    page_type: 'get_help',
    original_event_name: 'Lead',
  });
  assert.equal(leadParams.full_name, undefined);
  assert.equal(leadParams.email, undefined);
  assert.equal(leadParams.phone_number, undefined);
  assert.equal(JSON.stringify(leadParams).includes('attacker-supplied'), false);
  assert.equal(form.elements.lead_priority.value, 'high');
  assert.equal(form.elements.lead_priority_reason.value, 'urgent_or_high_intent_with_contact_path');
  assert.ok(w.sessionStorage.getItem('lhi_lead_submitted'), 'thank-you marker set');
  assert.equal(JSON.parse(w.sessionStorage.getItem('lhi_lead_submitted')).event_id, '123e4567-e89b-42d3-a456-426614174000');
  assert.equal(w.dataLayer.filter((entry) => entry && entry[0] === 'event' && entry[1] === 'generate_lead').length, 0);

  const thanks = runThanksHeadScript(w.sessionStorage);
  assert.equal(thanks.dataLayer.some((entry) => entry && entry[0] === 'event' && entry[1] === 'generate_lead'), false);
  assert.equal(w.sessionStorage.getItem('lhi_lead_submitted'), null, 'thank-you page consumes the marker without another conversion');
});

test('funnel forms fire StartLead once as a diagnostic event', () => {
  const form = makeFunnelForm({ contentName: 'get_help_conversational' });
  const w = loadFunnel({ pathname: '/get-help/', forms: [form] });

  form.dispatchFormStart();
  form.dispatchFormStart();

  const starts = w.dataLayer.filter((entry) => entry.event === 'StartLead');
  assert.equal(starts.length, 1);
  assert.equal(starts[0].event_params.content_name, 'get_help_conversational');
  assert.equal(starts[0].event_params.step, 'start');
});

test('Medicare intake start fires once with canonical source context', () => {
  const form = makeFunnelForm({ contentName: 'get_help_medicare' });
  const w = loadFunnel({
    pathname: '/get-help/',
    search: '?intent=medicare&source_page_key=medicare_broker_lakeland_fl&source_cta_key=request_review_final',
    forms: [form]
  });

  form.dispatchFormStart();
  form.dispatchFormStart();

  const starts = w.dataLayer.filter((entry) => entry && entry.event === 'MedicareIntakeStart');
  assert.equal(starts.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(starts[0])), {
    event: 'MedicareIntakeStart',
    page_type: 'get_help',
    content_name: 'get_help_medicare',
    step: 'start',
    schema_version: 'medicare-attribution.v1',
    page_key: 'get_help',
    page_role: 'intake',
    source_page_key: 'medicare_broker_lakeland_fl',
    source_page_role: 'transaction',
    source_cta_key: 'request_review_final',
    content_cluster: 'lakeland_medicare_broker',
    intent: 'medicare'
  });
  const directGA4 = w.dataLayer.filter((entry) => entry && entry[0] === 'event' && entry[1] === 'medicare_intake_start');
  assert.equal(directGA4.length, 1);
});

test('safeProps uses a positive analytics allowlist and canonicalizes Medicare context', () => {
  const { safeProps } = loadFunnel().LHI._t;
  const safe = JSON.parse(JSON.stringify(safeProps({
    content_name: 'first_party_lead',
    step: 'submit',
    event_id: '323e4567-e89b-42d3-a456-426614174000',
    source_page_path: '/get-help/?email=jane@example.com',
    page_key: 'get_help',
    page_role: 'intake',
    source_page_key: 'best_medicare_broker_lakeland_fl',
    source_page_role: 'tampered',
    source_cta_key: 'request_review_hero',
    content_cluster: 'tampered',
    acceptance_status: 'forms_accepted',
    full_name: 'Jane Doe',
    email: 'jane@example.com',
    phone: '863-640-3102',
    zip_code: '33801',
    date_of_birth: '1955-01-01',
    age: 71,
    medicare_id: '1EG4-TE5-MK72',
    current_plan: 'Private plan name',
    provider_name: 'Private Clinic',
    facility_name: 'Private Hospital',
    prescription_name: 'Private Drug',
    household_income: '65000',
    health_status: 'Private status',
    coverage_status: 'Uninsured',
    notes: 'Private note',
    message: 'Private message',
    free_text: 'Private text',
    mystery: 'Jane Doe',
    nested: { email: 'jane@example.com' }
  })));

  assert.deepEqual(safe, {
    content_name: 'first_party_lead',
    step: 'submit',
    event_id: '323e4567-e89b-42d3-a456-426614174000',
    source_page_path: '/get-help/',
    schema_version: 'medicare-attribution.v1',
    source_page_key: 'best_medicare_broker_lakeland_fl',
    source_page_role: 'selection',
    source_cta_key: 'request_review_hero',
    content_cluster: 'lakeland_medicare_broker',
    intent: 'medicare',
    page_key: 'get_help',
    page_role: 'intake',
    acceptance_status: 'forms_accepted'
  });
  const serialized = JSON.stringify(safe);
  for (const prohibited of ['Jane Doe', 'jane@example.com', '863-640-3102', '33801', 'Private']) {
    assert.equal(serialized.includes(prohibited), false, `${prohibited} excluded from analytics`);
  }
});

test('Medicare funnel helpers reject prototype-chain registry keys', () => {
  const { canonicalSourceContext, safeProps } = loadFunnel().LHI._t;

  for (const hostileKey of ['constructor', 'toString', '__proto__']) {
    assert.equal(canonicalSourceContext({
      source_page_key: hostileKey,
      source_cta_key: 'start_review_hero'
    }), null);
    assert.equal(canonicalSourceContext({
      source_page_key: 'medicare',
      source_cta_key: hostileKey
    }), null);
    assert.deepEqual(JSON.parse(JSON.stringify(safeProps({
      page_key: hostileKey,
      page_role: 'hub',
      cta_key: 'start_review_hero',
      source_page_key: hostileKey,
      source_cta_key: 'start_review_hero'
    }))), {});

    const validPage = JSON.parse(JSON.stringify(safeProps({
      page_key: 'medicare',
      page_role: 'hub',
      cta_key: hostileKey
    })));
    assert.equal(validPage.page_key, 'medicare');
    assert.equal('cta_key' in validPage, false);
  }
});

test('Subscriber form posts through /api/lead and never fires Lead', async () => {
  const calls = [];
  const form = makeFunnelForm({
    eventName: 'Subscriber',
    contentName: 'newsletter_optin',
    fields: {
      'form-name': 'newsletter-signup',
      email: 'reader@example.com',
      consent: 'yes'
    }
  });
  const w = loadFunnel({
    pathname: '/newsletter/',
    forms: [form],
    fetchImpl: (url, init) => {
      calls.push({ url, init });
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          ok: true,
          forms: true,
          event_id: '223e4567-e89b-42d3-a456-426614174000'
        })
      });
    }
  });

  form.dispatchSubmit();
  await flushPromises();

  const apiCalls = calls.filter((call) => call.url === '/api/lead');
  assert.equal(apiCalls.length, 1);
  assert.equal(w.dataLayer.some((entry) => entry.event === 'Subscriber'), true);
  assert.equal(w.dataLayer.some((entry) => entry.event === 'Lead'), false);
  assert.equal(w.sessionStorage.getItem('lhi_lead_submitted'), null);
  assert.ok(w.sessionStorage.getItem('lhi_submission_completed'), 'subscriber thank-you marker set');
});

test('completed lead receipt keeps review hours visible without promising an immediate response', () => {
  assert.match(THANKS_SRC, /Your request was received\./);
  assert.match(THANKS_SRC, /David reviews requests during business hours/);
  assert.match(THANKS_SRC, /'thanksSubtitle'\)\.setAttribute\('data-callback-receipt'/);
  assert.doesNotMatch(THANKS_SRC, /reach out shortly|reach David right away|need help immediately/i);
  assert.match(THANKS_SRC, /\['thanksEyebrow', 'nextGrid', 'ctaRow', 'privacyNote'\]\.forEach\(hide\)/);
  assert.match(THANKS_SRC, /\/js\/analytics\.js\?v=20261112-audit-release-v1/);
});

test('direct thank-you visits show customer-facing help copy', () => {
  assert.match(THANKS_SRC, /Need help choosing coverage\?/);
  assert.match(THANKS_SRC, /Start with the short request form or call David\./);
  assert.doesNotMatch(THANKS_SRC, /conversion accuracy|do not create a lead event/i);
});

test('funnel events bridge directly to named GA4 events while GTM owns Lead', () => {
  const gtagCalls = [];
  const w = loadFunnel({
    pathname: '/get-help/',
    gtagImpl: (...args) => gtagCalls.push(args)
  });

  w.LHI.track('Subscriber', { content_name: 'homepage_newsletter_optin', step: 'submit' });
  w.LHI.track('Schedule', { content_name: 'get_help_calendly_click' });
  w.LHI.track('ExternalQuoteClick', { content_name: 'get_help_external_quote_click' });
  w.LHI.track('messenger_click', { content_name: 'get_help_messenger_click' });
  w.LHI.track('Lead', {
    content_name: 'first_party_lead',
    step: 'submit',
    event_id: '823e4567-e89b-42d3-a456-426614174000',
    acceptance_status: 'forms_accepted'
  });
  w.LHI.track('PhoneCallClick', { content_name: 'get_help_phone_click' });

  const ga4Events = gtagCalls.filter((call) => call[0] === 'event');
  assert.deepEqual(ga4Events.map((call) => call[1]), [
    'newsletter_signup',
    'schedule_appointment',
    'external_quote_click',
    'messenger_click'
  ]);
  assert.equal(ga4Events.filter((call) => call[1] === 'generate_lead').length, 0);
  assert.equal(w.dataLayer.filter((entry) => entry && entry.event === 'Lead').length, 1);
  assert.equal(ga4Events.some((call) => call[1] === 'phone_call_click'), false);
  assert.equal(ga4Events[0][2].page_type, 'get_help');
  assert.equal(ga4Events[0][2].original_event_name, 'Subscriber');
  assert.equal(ga4Events[0][2].transport_type, 'beacon');
});

test('production Lead queues one GTM event without direct GA4 or Ads conversion', async () => {
  const gtagCalls = [];
  const w = loadFunnel({
    pathname: '/get-help/',
    isProd: true,
    gtagImpl: (...args) => gtagCalls.push(args),
    fetchImpl: () => Promise.resolve({ ok: false })
  });

  w.LHI.track('Lead', {
    content_name: 'first_party_lead',
    step: 'submit',
    event_id: '923e4567-e89b-42d3-a456-426614174000',
    acceptance_status: 'forms_accepted'
  });
  await flushPromises();

  assert.equal(w.dataLayer.filter((entry) => entry && entry.event === 'Lead').length, 1);
  assert.equal(gtagCalls.some((call) => call[0] === 'event' && call[1] === 'generate_lead'), false);
  assert.equal(gtagCalls.some((call) => call[0] === 'event' && call[1] === 'conversion'), false);
});

test('secondary funnel events queue named GA4 events when gtag is not initialized yet', () => {
  const w = loadFunnel({ pathname: '/get-help/' });

  w.LHI.track('Schedule', { content_name: 'get_help_calendly_click' });

  const queuedCommand = w.dataLayer.find((entry) => entry && entry[0] === 'event' && entry[1] === 'schedule_appointment');
  assert.ok(queuedCommand, 'schedule_appointment command should be queued for gtag.js');
  assert.equal(queuedCommand[2].page_type, 'get_help');
  assert.equal(queuedCommand[2].original_event_name, 'Schedule');
  assert.equal(queuedCommand[2].transport_type, 'beacon');
});

test('funnel tracking does not send third-party telemetry or raw PII in event params', () => {
  const calls = [];
  const w = loadFunnel({
    pathname: '/get-help/',
    fetchImpl: (url, init) => {
      calls.push({ url, init });
      return Promise.resolve({ ok: true });
    }
  });

  w.LHI.track('StartLead', {
    content_name: 'get_help_aca',
    name: 'Jane Doe',
    email: 'jane@example.com',
    phone: '863-640-3102',
    zip: '33801',
    provider_name: 'Clinic Name',
    household_income: '65000',
    coverage_status: 'uninsured'
  });

  assert.equal(calls.length, 0);

  const startLead = w.dataLayer.find((entry) => entry && entry.event === 'StartLead');
  assert.ok(startLead, 'StartLead should still reach dataLayer');
  assert.equal(startLead.event_params.email, undefined);
  assert.equal(startLead.event_params.zip, undefined);
  assert.equal(startLead.event_params.provider_name, undefined);
  assert.equal(startLead.event_params.household_income, undefined);
  assert.equal(startLead.event_params.coverage_status, undefined);
  assert.equal(JSON.stringify(startLead).includes('jane@example.com'), false);
  assert.equal(JSON.stringify(startLead).includes('863-640-3102'), false);
  assert.equal(JSON.stringify(startLead).includes('Jane Doe'), false);
});

test('Lead form client rejection does not submit fallback or keep thank-you marker', async () => {
  const form = makeFunnelForm({
    fields: {
      'form-name': 'get-help',
      email: 'bot@example.com'
    }
  });
  const w = loadFunnel({
    pathname: '/get-help/',
    forms: [form],
    fetchImpl: () => Promise.resolve({ ok: false, status: 422 })
  });

  form.dispatchSubmit();
  await Promise.resolve();
  await Promise.resolve();

  assert.equal(form.__submitted, false);
  assert.equal(w.sessionStorage.getItem('lhi_lead_submitted'), null);
  assert.equal(w.dataLayer.some((entry) => entry.event === 'Lead'), false);
});

test('Lead form API failure falls back to native Netlify submit without delivered lead marker', async () => {
  const form = makeFunnelForm({
    fields: {
      'form-name': 'lp-aca-lead',
      email: 'jane@example.com'
    }
  });
  const w = loadFunnel({
    pathname: '/lp/aca/',
    forms: [form],
    fetchImpl: () => Promise.resolve({ ok: false, status: 500 })
  });

  form.dispatchSubmit();
  await Promise.resolve();
  await Promise.resolve();

  assert.equal(form.__submitted, true);
  assert.equal(w.sessionStorage.getItem('lhi_lead_submitted'), null);
  assert.equal(w.dataLayer.some((entry) => entry.event === 'Lead'), false);
});

test('HTTP 200 without semantic Forms acceptance never fires Lead or redirects', async () => {
  const cases = [
    {
      name: 'body ok is false',
      json: () => Promise.resolve({ ok: false, forms: true, event_id: '423e4567-e89b-42d3-a456-426614174000' })
    },
    {
      name: 'forms is false',
      json: () => Promise.resolve({ ok: true, forms: false, event_id: '523e4567-e89b-42d3-a456-426614174000' })
    },
    {
      name: 'event id is missing',
      json: () => Promise.resolve({ ok: true, forms: true })
    },
    {
      name: 'event id is malformed',
      json: () => Promise.resolve({ ok: true, forms: true, event_id: 'jane@example.com' })
    },
    {
      name: 'response body is invalid JSON',
      json: () => Promise.reject(new Error('invalid json'))
    }
  ];

  for (const scenario of cases) {
    const form = makeFunnelForm({
      contentName: 'get_help_medicare',
      fields: {
        'form-name': 'get-help',
        normalized_intent: 'medicare',
        source_page_key: 'best_medicare_broker_lakeland_fl',
        source_cta_key: 'request_review_hero'
      }
    });
    const w = loadFunnel({
      pathname: '/get-help/',
      search: '?intent=medicare&source_page_key=best_medicare_broker_lakeland_fl&source_cta_key=request_review_hero',
      forms: [form],
      fetchImpl: () => Promise.resolve({ ok: true, json: scenario.json })
    });

    form.dispatchSubmit();
    await flushPromises(6);

    assert.equal(w.dataLayer.some((entry) => entry && entry.event === 'Lead'), false, scenario.name);
    assert.equal(w.sessionStorage.getItem('lhi_lead_submitted'), null, scenario.name);
    assert.equal(form.__submitted, false, `${scenario.name} must not fall back after a semantically invalid 200`);
    assert.equal(w.location.href, 'http://localhost/get-help/?intent=medicare&source_page_key=best_medicare_broker_lakeland_fl&source_cta_key=request_review_hero', scenario.name);
  }
});

test('ACA semantic success remains one accepted Lead without Medicare attribution', async () => {
  const form = makeFunnelForm({
    contentName: 'get_help_aca',
    fields: {
      'form-name': 'get-help',
      normalized_intent: 'aca',
      line_of_business: 'ACA',
      email: 'jane@example.com'
    }
  });
  const w = loadFunnel({
    pathname: '/get-help/',
    search: '?intent=aca',
    forms: [form],
    fetchImpl: () => Promise.resolve({
      ok: true,
      json: () => Promise.resolve({
        ok: true,
        forms: true,
        event_id: '623e4567-e89b-42d3-a456-426614174000'
      })
    })
  });

  form.dispatchSubmit();
  await flushPromises(6);

  const leads = w.dataLayer.filter((entry) => entry && entry.event === 'Lead');
  assert.equal(leads.length, 1);
  assert.equal(leads[0].event_id, '623e4567-e89b-42d3-a456-426614174000');
  assert.equal(leads[0].acceptance_status, 'forms_accepted');
  assert.equal(leads[0].source_page_key, undefined);
  assert.equal(leads[0].content_cluster, undefined);
  assert.equal(w.dataLayer.some((entry) => entry && entry.event === 'MedicareIntakeStart'), false);
  assert.equal(w.dataLayer.some((entry) => entry && entry[0] === 'event' && entry[1] === 'generate_lead'), false);
});

test('double Medicare submit produces one API call and one accepted Lead', async () => {
  let resolveFetch;
  let callCount = 0;
  const form = makeFunnelForm({
    contentName: 'get_help_medicare',
    fields: {
      'form-name': 'get-help',
      normalized_intent: 'medicare',
      source_page_key: 'medicare_broker_lakeland_fl',
      source_cta_key: 'request_review_final'
    }
  });
  const w = loadFunnel({
    pathname: '/get-help/',
    search: '?intent=medicare&source_page_key=medicare_broker_lakeland_fl&source_cta_key=request_review_final',
    forms: [form],
    fetchImpl: () => {
      callCount += 1;
      return new Promise((resolveFetchPromise) => { resolveFetch = resolveFetchPromise; });
    }
  });

  form.dispatchSubmit();
  form.dispatchSubmit();
  assert.equal(callCount, 1);

  resolveFetch({
    ok: true,
    json: () => Promise.resolve({
      ok: true,
      forms: true,
      event_id: '723e4567-e89b-42d3-a456-426614174000',
      source_page_key: 'medicare_broker_lakeland_fl',
      source_page_role: 'transaction',
      source_cta_key: 'request_review_final',
      content_cluster: 'lakeland_medicare_broker'
    })
  });
  await flushPromises(6);

  const leads = w.dataLayer.filter((entry) => entry && entry.event === 'Lead');
  assert.equal(leads.length, 1);
  assert.equal(leads[0].event_id, '723e4567-e89b-42d3-a456-426614174000');
  assert.equal(leads[0].acceptance_status, 'forms_accepted');
  assert.equal(w.dataLayer.some((entry) => entry && entry[0] === 'event' && entry[1] === 'generate_lead'), false);
});

test('thanks.html does not fire generate_lead without pending marker', () => {
  const { dataLayer, sandbox } = runThanksHeadScript(makeSessionStorage());

  assert.equal(sandbox.__LHI_THANKS_LEAD_MARKER, null);
  assert.equal(dataLayer.some((entry) => entry[0] === 'event' && entry[1] === 'generate_lead'), false);
});

test('thanks.html consumes pending Lead marker without firing a second generate_lead', () => {
  const marker = {
    event_id: 'lhi_test_123',
    content_name: 'lp_aca_lead_form',
    page_type: 'lp_aca',
    page_path: '/lp/aca/',
    fired_at: Date.now()
  };
  const storage = makeSessionStorage({ lhi_lead_submitted: JSON.stringify(marker) });

  const { dataLayer, sandbox } = runThanksHeadScript(storage);

  assert.deepEqual(sandbox.__LHI_THANKS_LEAD_MARKER, marker);
  assert.equal(storage.getItem('lhi_lead_submitted'), null, 'marker consumed after use');

  const generateLeadEvents = dataLayer.filter((entry) => entry[0] === 'event' && entry[1] === 'generate_lead');
  assert.equal(generateLeadEvents.length, 0);

  const secondRun = runThanksHeadScript(storage);
  assert.equal(secondRun.dataLayer.some((entry) => entry[0] === 'event' && entry[1] === 'generate_lead'), false);
});

test('thank-you arrival records one diagnostic final-funnel view without another Lead conversion', () => {
  const marker = {
    kind: 'Lead',
    event_id: 'lhi_test_receipt_123',
    page_type: 'get_help',
    page_path: '/get-help/?zip_code=33801',
    fired_at: Date.now()
  };
  const w = loadFunnel({ pathname: '/thanks.html', receiptMarker: marker });

  const receiptViews = w.dataLayer.filter((entry) => entry && entry.event === 'LeadReceiptView');
  assert.equal(receiptViews.length, 1);
  assert.equal(receiptViews[0].event_params.content_name, 'lead_thank_you');
  assert.equal(receiptViews[0].event_params.step, 'complete');
  assert.equal(receiptViews[0].event_params.source_page_type, 'get_help');
  assert.equal(receiptViews[0].event_params.source_page_path, '/get-help/');
  assert.equal(w.dataLayer.filter((entry) => entry && entry.event === 'Lead').length, 0);
  assert.equal(w.dataLayer.filter((entry) => entry[0] === 'event' && entry[1] === 'generate_lead').length, 0);
  assert.equal(w.dataLayer.filter((entry) => entry[0] === 'event' && entry[1] === 'lead_receipt_view').length, 1);

  const directVisit = loadFunnel({ pathname: '/thanks.html' });
  assert.equal(directVisit.dataLayer.filter((entry) => entry && entry.event === 'LeadReceiptView').length, 0);
});

test('thanks.html shows Subscriber marker without generate_lead', () => {
  const marker = {
    kind: 'Subscriber',
    event_id: 'lhi_subscriber_123',
    content_name: 'newsletter_optin',
    page_type: 'site',
    page_path: '/newsletter/',
    fired_at: Date.now()
  };
  const storage = makeSessionStorage({ lhi_submission_completed: JSON.stringify(marker) });

  const { dataLayer, sandbox } = runThanksHeadScript(storage);

  assert.deepEqual(sandbox.__LHI_THANKS_SUBMISSION, marker);
  assert.equal(sandbox.__LHI_THANKS_LEAD_MARKER, null);
  assert.equal(dataLayer.some((entry) => entry[0] === 'event' && entry[1] === 'generate_lead'), false);
});

test('analytics QA override is session-bounded and explicitly clearable', () => {
  assert.match(ANALYTICS_SRC, /sessionStorage\.setItem\('lhi_analytics_test', '1'\)/);
  assert.match(ANALYTICS_SRC, /sessionStorage\.removeItem\('lhi_analytics_test'\)/);
  assert.doesNotMatch(ANALYTICS_SRC, /localStorage\.(?:getItem|setItem)\('lhi_analytics_test'/);
  assert.match(ANALYTICS_SRC, /debug_mode: IS_ANALYTICS_DEBUG/);
});

test('attribution cookies add Secure on HTTPS', () => {
  assert.match(FUNNEL_SRC, /location\.protocol === 'https:' \? '; Secure'/);
  assert.match(FUNNEL_SRC, /SameSite=Lax' \+ secure/);
  assert.match(GET_HELP_SRC, /location\.protocol === 'https:' \? '; Secure'/);
  assert.match(GET_HELP_SRC, /SameSite=Lax' \+ secure/);
});

test('retired Get Help v2 is a noindex redirect without a lead form or Offer schema', () => {
  assert.match(GET_HELP_V2_HTML, /name="robots" content="noindex, nofollow"/);
  assert.match(GET_HELP_V2_HTML, /rel="canonical" href="https:\/\/lakelandhealthinsurance\.com\/get-help\/"/);
  assert.match(GET_HELP_V2_HTML, /http-equiv="refresh" content="0; url=\/get-help\/"/);
  assert.match(GET_HELP_V2_HTML, /window\.location\.replace\('\/get-help\/'\)/);
  assert.doesNotMatch(GET_HELP_V2_HTML, /<form\b/i);
  assert.doesNotMatch(GET_HELP_V2_HTML, /"@type"\s*:\s*"Offer"/);
  assert.doesNotMatch(GET_HELP_V2_HTML, /generate_lead|window\.LHI\.track\('Lead'/);
  assert.match(REDIRECTS_SRC, /^\/get-help\/index-v2\.html\s+\/get-help\/\s+301!$/m);
});

test('retired plan finder aliases redirect to the canonical Get Help intake', () => {
  assert.match(REDIRECTS_SRC, /^\/find-plans\s+\/get-help\/\s+301!$/m);
  assert.match(REDIRECTS_SRC, /^\/find-plans\/\s+\/get-help\/\s+301!$/m);
  assert.doesNotMatch(REDIRECTS_SRC, /^\/find-plans\/?\s+\/search-engine-from-zip\//m);
});

test('legacy campaign aliases land on current canonical articles', () => {
  assert.match(REDIRECTS_SRC, /^\/blog\/florida-aca-subsidy-most-people-miss\/?\s+\/blog\/aca-2026-subsidy-expiration-florida-impact\.html\s+301!$/m);
  assert.match(REDIRECTS_SRC, /^\/blog\/no-health-insurance-florida-er-cost\/?\s+\/blog\/er-visit-cost-lakeland-without-insurance-2026\.html\s+301!$/m);
  assert.doesNotMatch(REDIRECTS_SRC, /\/blog\/(?:florida-aca-subsidy-most-people-miss|no-health-insurance-florida-er-cost)\.html\s+301!/);
});

test('shared release invalidates stale asset caches and keeps desktop navigation on one row', () => {
  assert.match(SERVICE_WORKER_SRC, /const CACHE_NAME = 'lhi-20261112-audit-release-v1';/);
  assert.match(SITE_TEMPLATE_CSS, /header \.nav-links\s*\{[^}]*flex-wrap:\s*nowrap;/s);
});

test('get-help intent allowlist falls back safely', () => {
  const sandbox = {
    window: null,
    location: {
      pathname: '/get-help/',
      search: '',
      origin: 'https://lakelandhealthinsurance.com'
    },
    document: {
      referrer: '',
      addEventListener: () => {},
      getElementById: () => null,
      querySelectorAll: () => []
    },
    URL,
    URLSearchParams,
    String,
    Object,
    Date,
    btoa: (value) => Buffer.from(value).toString('base64')
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(GET_HELP_SRC, sandbox, { filename: 'get-help-intake.js' });

  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('under-65'), 'under-65');
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('individual-family'), 'under-65');
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('under65'), 'under-65');
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('pre-medicare'), 'under-65');
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('retiring-before-65'), 'retiring-before-65');
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('early-retirement'), 'retiring-before-65');
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('losing-coverage'), 'lost-coverage');
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('provider-prescription-check'), 'provider-check');
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('local-answer'), 'not-sure');
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('medicare'), 'medicare');
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('provider-check'), 'provider-check');
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent('<script>alert(1)</script>'), 'not-sure');
  for (const hostileKey of ['constructor', 'toString', '__proto__']) {
    assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent(hostileKey), 'not-sure');
  }
  assert.ok(sandbox.LHIGetHelpIntake.intents['under-65']);
  assert.equal(sandbox.LHIGetHelpIntake.intents['under-65'].label, 'Individual and Family Coverage');
  assert.equal(sandbox.LHIGetHelpIntake.intents['under-65'].optionLabel, 'Health coverage for me or my family');
  assert.equal(sandbox.LHIGetHelpIntake.intents['not-sure'].optionLabel, 'I am not sure yet');
  assert.ok(sandbox.LHIGetHelpIntake.intents['retiring-before-65']);
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.LHIGetHelpIntake.intents.medicare.optional)), [
    'medicare_timing',
    'primary_concern',
    'referral',
    'notes'
  ]);
  assert.match(sandbox.LHIGetHelpIntake.intents.medicare.intro, /Do not enter medication names, medical details, policy numbers, Medicare numbers, or Social Security numbers/);

  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.LHIGetHelpIntake.medicareSourceContext(new URLSearchParams(
    'intent=medicare&source_page_key=medicare&source_page_role=transaction&source_cta_key=start_review_hero'
  )))), {
    source_page_key: 'medicare',
    source_page_role: 'hub',
    source_cta_key: 'start_review_hero',
    content_cluster: 'lakeland_medicare_broker'
  });
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.LHIGetHelpIntake.medicareSourceContext(new URLSearchParams(
    'intent=medicare&source_page_key=moving_florida_medicare&source_page_role=hub&source_cta_key=request_move_review'
  )))), {
    source_page_key: 'moving_florida_medicare',
    source_page_role: 'education',
    source_cta_key: 'request_move_review',
    content_cluster: 'lakeland_medicare_broker'
  });
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.LHIGetHelpIntake.medicareSourceContext(new URLSearchParams(
    'intent=medicare&source_page_key=best_medicare_broker_lakeland_fl&source_page_role=transaction&source_cta_key=request_review_hero'
  )))), {
    source_page_key: 'best_medicare_broker_lakeland_fl',
    source_page_role: 'selection',
    source_cta_key: 'request_review_hero',
    content_cluster: 'lakeland_medicare_broker'
  });
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.LHIGetHelpIntake.medicareSourceContext(new URLSearchParams(
    'intent=medicare&source_page_key=coverage_center&source_page_role=transaction&source_cta_key=plan_review_medicare_lane'
  )))), {
    source_page_key: 'coverage_center',
    source_page_role: 'hub',
    source_cta_key: 'plan_review_medicare_lane',
    content_cluster: 'lakeland_medicare_broker'
  });
  assert.equal(sandbox.LHIGetHelpIntake.medicareSourceContext(new URLSearchParams(
    'intent=under-65&source_page_key=coverage_center&source_cta_key=plan_review_medicare_lane'
  )), null);
  assert.equal(sandbox.LHIGetHelpIntake.medicareSourceContext(new URLSearchParams(
    'intent=medicare&source_page_key=coverage_center&source_cta_key=plan_review_hero'
  )), null);
  assert.equal(sandbox.LHIGetHelpIntake.medicareSourceContext(new URLSearchParams(
    'intent=medicare&source_page_key=best_medicare_broker_lakeland_fl&source_cta_key=unknown'
  )), null);
  for (const hostileKey of ['constructor', 'toString', '__proto__']) {
    assert.equal(sandbox.LHIGetHelpIntake.medicareSourceContext(new URLSearchParams(
      `intent=medicare&source_page_key=${hostileKey}&source_cta_key=request_review_hero`
    )), null);
    assert.equal(sandbox.LHIGetHelpIntake.medicareSourceContext(new URLSearchParams(
      `intent=medicare&source_page_key=best_medicare_broker_lakeland_fl&source_cta_key=${hostileKey}`
    )), null);
  }
  assert.equal(sandbox.LHIGetHelpIntake.approvedCampaignValue('medicare_review'), 'medicare_review');
  assert.equal(sandbox.LHIGetHelpIntake.approvedCampaignValue('jane@example.com'), '');
  assert.equal(sandbox.LHIGetHelpIntake.approvedCampaignValue('863-640-3102'), '');
  assert.equal(sandbox.LHIGetHelpIntake.approvedCampaignValue('Retiree Spouse Tips!'), 'retireespousetips');
  assert.equal(sandbox.LHIGetHelpIntake.approvedCampaignValue('FACEBOOK'), 'facebook');
  assert.equal(sandbox.LHIGetHelpIntake.approvedCampaignTerm('Health Insurance Lakeland'), 'health insurance lakeland');
  assert.equal(sandbox.LHIGetHelpIntake.approvedCampaignTerm('jane@example.com'), '');
  assert.equal(sandbox.LHIGetHelpIntake.approvedCampaignTerm('863-640-3102'), '');
});

test('Get Help stores only bounded Medicare attribution and approved campaign fields', () => {
  for (const field of [
    'source_page_key',
    'source_page_role',
    'source_cta_key',
    'content_cluster',
    'event_id',
    'server_received_at',
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'gclid',
    'gbraid',
    'wbraid',
    'gad_campaignid',
    'first_gclid',
    'first_gbraid',
    'first_wbraid',
    'first_gad_campaignid'
  ]) {
    assert.match(GET_HELP_HTML, new RegExp(`name="${field}"`));
  }
  assert.doesNotMatch(GET_HELP_HTML, /name="fbclid"/);
  assert.match(GET_HELP_HTML, /get-help-intake\.js\?v=20261214-contact/);
  for (const field of [
    'lead_source',
    'lead_medium',
    'lead_campaign',
    'landing_page',
    'referrer',
    'click_id_type',
    'lead_channel'
  ]) {
    assert.match(GET_HELP_HTML, new RegExp(`name="${field}"`));
  }
  assert.match(GET_HELP_SRC, /LHILeadFirstTouch\.applyToForm/);
  assert.match(GET_HELP_SRC, /setValue\('sourcePageInput', String\(window\.location\.pathname \|\| '\/'\)\.slice\(0, 160\)\);/);
  assert.doesNotMatch(GET_HELP_SRC, /window\.location\.pathname \+ window\.location\.search/);
  assert.match(GET_HELP_HTML, /id="optionalPrivacyNote">Do not enter medication names, medical details, policy or member numbers, Medicare numbers, Social Security numbers, or medical records in optional fields\./);
  assert.doesNotMatch(GET_HELP_HTML, /id="optionalPrivacyNote" hidden/);
  assert.match(GET_HELP_SRC, /privacyNote\.hidden = false;/);
  assert.doesNotMatch(GET_HELP_SRC, /privacyNote\.hidden = intentKey !== 'medicare';/);
  assert.match(GET_HELP_SRC, /setValue\('utmTermInput', approvedCampaignTerm\(qs\.get\('utm_term'\)\) \|\| approvedCampaignTerm\(stored\.utm_term\)\);/);
});

test('shared attribution hydrates hero ZIP and lead forms with a bounded multi-word Google keyword', () => {
  const elements = {};
  const listeners = {};
  const heroForm = {
    elements,
    appendChild(input) { this.elements[input.name] = input; },
    addEventListener(type, handler) { listeners[type] = handler; }
  };
  const sandbox = loadFunnel({
    pathname: '/plans/',
    search: '?utm_source=google&utm_medium=cpc&utm_campaign=cid_24123358247&utm_term=Health+Insurance+Lakeland&utm_content=sitelink_plans',
    selectorMap: { 'form.hero-zip-form[action="/get-help/"]': [heroForm] }
  });

  assert.equal(heroForm.elements.utm_source.value, 'google');
  assert.equal(heroForm.elements.utm_medium.value, 'cpc');
  assert.equal(heroForm.elements.utm_campaign.value, 'cid_24123358247');
  assert.equal(heroForm.elements.utm_term.value, 'health insurance lakeland');
  assert.equal(heroForm.elements.utm_content.value, 'sitelink_plans');
  assert.equal(typeof listeners.submit, 'function');
  assert.equal(sandbox.LHI._t.approvedCampaignTerm('jane@example.com'), null);
  assert.equal(sandbox.LHI._t.approvedCampaignTerm('863-640-3102'), null);
});

test('homepage hero opens the review directly and get-help still accepts ZIP query values', () => {
  assert.match(HOME_HTML, /href="\/get-help\/"[^>]*data-lhi-ab-home-primary[^>]*>Review my coverage<\/a>/);
  assert.match(HOME_HTML, /href="tel:\+18636403102">Call \(863\) 640-3102<\/a>/);
  assert.match(HOME_HTML, /class="home-sticky-cta"/);
  assert.match(GET_HELP_SRC, /setValue\('zipCode', qsValue\(qs, 'zip_code'\)\);/);
});

test('get-help consent evidence is channel-specific and versioned', () => {
  for (const field of [
    'consent_request',
    'consent_call',
    'consent_sms',
    'consent_email',
    'consent_text_version',
    'consent_recorded_at',
    'consent_request_state',
    'consent_call_state',
    'consent_sms_state',
    'consent_email_state',
    'consent_withdrawal_state'
  ]) {
    assert.match(GET_HELP_HTML, new RegExp(`name="${field}"`));
  }
  assert.match(GET_HELP_HTML, /name="consent_text_version" value="get-help-2026-09-29-v2"/);
  assert.match(GET_HELP_SRC, /consentCallStateInput/);
  assert.match(GET_HELP_SRC, /consentSmsStateInput/);
  assert.match(GET_HELP_SRC, /consentEmailStateInput/);
});

test('estimator keeps sensitive estimate inputs out of lead forms, URLs, and analytics', () => {
  assert.doesNotMatch(ESTIMATOR_HTML, /id="leadCaptureForm"/);
  assert.doesNotMatch(ESTIMATOR_HTML, /[?&](?:age|income|household|zip|tobacco|fpl|subsidy|premium)=/);
  assert.doesNotMatch(ESTIMATOR_HTML, /gtag\(['"]event['"],\s*['"]subsidy_calculator_complete/);
  assert.match(ESTIMATOR_HTML, /href="\/get-help\/\?intent=aca"/);
  assert.match(ESTIMATOR_HTML, /Inputs stay in this browser/);
  assert.match(ESTIMATOR_HTML, /id="acaEstimatorSoftGateModal"/);
  assert.match(ESTIMATOR_HTML, /id="acaEstimatorSoftGateForm"/);
  assert.match(ESTIMATOR_HTML, /id="acaSoftGateSkipBtn"/);
  assert.match(ESTIMATOR_HTML, /class="live-results results-locked" id="live-results"/);
});

function makeAttributionForm({ eventName = 'Lead', sitelink = false } = {}) {
  const elements = {};
  return {
    elements,
    getAttribute(name) {
      if (name === 'data-funnel-event') return eventName;
      if (name === 'data-funnel-name') return 'test_form';
      return null;
    },
    hasAttribute(name) {
      return name === 'data-sitelink-lead-form' && sitelink;
    },
    addEventListener() {},
    appendChild(input) {
      this.elements[input.name] = input;
      return input;
    }
  };
}

function loadMetaAudienceForGetHelp(search) {
  const loaderMatch = ANALYTICS_SRC.match(/\/\* LHI_META_AUDIENCE_START \*\/([\s\S]*?)\/\* LHI_META_AUDIENCE_END \*\//);
  assert.ok(loaderMatch, 'analytics.js contains the Meta audience loader');
  const values = new Map([['lhi_meta_audience_consent', 'granted']]);
  const sessionValues = new Map();
  const origin = 'https://lakelandhealthinsurance.com';
  const location = {
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/get-help/',
    search,
    hash: '',
    protocol: 'https:',
    origin,
    href: `${origin}/get-help/${search}`
  };
  const sandbox = {
    URL,
    URLSearchParams,
    JSON,
    Date,
    encodeURIComponent,
    decodeURIComponent,
    document: {
      cookie: 'lhi_meta_audience_consent=granted',
      referrer: '',
      head: { appendChild() {} },
      createElement() { return { async: false, src: '' }; },
      querySelector(selector) {
        return selector === 'meta[name="meta-audience-eligible"][content="pageview"]' ? {} : null;
      },
      getElementById() { return null; }
    },
    localStorage: {
      getItem(key) { return values.has(key) ? values.get(key) : null; },
      setItem(key, value) { values.set(key, String(value)); },
      removeItem(key) { values.delete(key); }
    },
    sessionStorage: {
      getItem(key) { return sessionValues.has(key) ? sessionValues.get(key) : null; },
      setItem(key, value) { sessionValues.set(key, String(value)); },
      removeItem(key) { sessionValues.delete(key); }
    },
    location,
    history: {
      state: null,
      replaceState(state, _title, url) {
        const parsed = new URL(String(url || ''), origin);
        location.pathname = parsed.pathname;
        location.search = parsed.search;
        location.hash = parsed.hash;
        location.href = `${parsed.origin}${parsed.pathname}`;
        this.state = state;
      }
    },
    navigator: { globalPrivacyControl: false, doNotTrack: '0' },
    window: null
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(loaderMatch[1], sandbox, { filename: 'meta-audience.js' });
  return { sandbox };
}

function loadGetHelpIntake({ search = '', cookie = '', protocol = 'http:', landingQuery = null, sessionStore = null } = {}) {
  const inputs = {};
  [
    'zipCode',
    'coverageStateInput',
    'sourcePageInput',
    'referralPageInput',
    'sourcePageKeyInput',
    'sourcePageRoleInput',
    'sourceCtaKeyInput',
    'contentClusterInput',
    'productInterestInput',
    'planInterestInput',
    'utmSourceInput',
    'utmMediumInput',
    'utmCampaignInput',
    'utmTermInput',
    'utmContentInput',
    'gclidInput',
    'gbraidInput',
    'wbraidInput',
    'gadCampaignIdInput',
    'firstGclidInput',
    'firstGbraidInput',
    'firstWbraidInput',
    'firstGadCampaignIdInput',
    'startedAtInput',
    'humanCheckInput'
  ].forEach((id) => {
    inputs[id] = { id, value: '' };
  });
  const sandbox = {
    window: null,
    location: {
      pathname: '/get-help/',
      search,
      origin: 'https://lakelandhealthinsurance.com',
      protocol
    },
    LHILandingQuery: landingQuery,
    sessionStorage: sessionStore || {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {}
    },
    document: {
      cookie,
      referrer: '',
      addEventListener: () => {},
      getElementById: (id) => inputs[id] || null,
      querySelectorAll: () => []
    },
    URL,
    URLSearchParams,
    String,
    Object,
    Date,
    JSON,
    encodeURIComponent,
    decodeURIComponent,
    btoa: (value) => Buffer.from(value).toString('base64')
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(GET_HELP_SRC, sandbox, { filename: 'get-help-intake.js' });
  return { sandbox, inputs };
}

test('shared click-ID validators keep case, drop malformed values, and never invent an ID', () => {
  const { approvedClickID, approvedGoogleCampaignID, getAttribution } = loadFunnel().LHI._t;

  assert.equal(approvedClickID('CurrentGclid_CaseSensitive-001'), 'CurrentGclid_CaseSensitive-001');
  assert.equal(approvedClickID('  CurrentGbraid_CaseSensitive-001  '), 'CurrentGbraid_CaseSensitive-001');
  assert.equal(approvedClickID('jane@example.com'), null);
  assert.equal(approvedClickID('863 640 3102'), null);
  assert.equal(approvedClickID('https://example.com/'), null);
  assert.equal(approvedClickID('a'.repeat(513)), null);
  assert.equal(approvedClickID(''), null);
  assert.equal(approvedGoogleCampaignID('24123358247'), '24123358247');
  assert.equal(approvedGoogleCampaignID('cid_24123358247'), null);
  assert.equal(approvedGoogleCampaignID('24 123'), null);
  assert.equal(approvedGoogleCampaignID(''), null);

  const organic = getAttribution();
  assert.equal(Object.hasOwn(organic, 'gclid'), false);
  assert.equal(Object.hasOwn(organic, 'first_gclid'), false);
  assert.equal(Object.hasOwn(organic, 'gbraid'), false);
  assert.equal(Object.hasOwn(organic, 'wbraid'), false);
  assert.equal(Object.hasOwn(organic, 'gad_campaignid'), false);
});

test('landing with no, one, or several valid click IDs stores current-touch plus first-touch', () => {
  const none = loadFunnel({ search: '?utm_source=google&fbclid=MetaClick123&first_gclid=SpoofedFirst' });
  const noneAttr = none.LHI.getAttribution();
  assert.equal(noneAttr.utm_source, 'google');
  assert.equal(Object.hasOwn(noneAttr, 'gclid'), false);
  assert.equal(Object.hasOwn(noneAttr, 'first_gclid'), false);
  assert.equal(Object.hasOwn(noneAttr, 'fbclid'), false);

  const one = loadFunnel({ search: '?gclid=CurrentGclid_CaseSensitive-001' });
  const oneAttr = one.LHI.getAttribution();
  assert.equal(oneAttr.gclid, 'CurrentGclid_CaseSensitive-001');
  assert.equal(oneAttr.first_gclid, 'CurrentGclid_CaseSensitive-001');
  assert.equal(Object.hasOwn(oneAttr, 'gbraid'), false);

  const several = loadFunnel({
    search: '?gclid=CurrentGclid_CaseSensitive-001&gbraid=CurrentGbraid_CaseSensitive-001&wbraid=CurrentWbraid_CaseSensitive-001&gad_campaignid=24123358247'
  });
  const severalAttr = several.LHI.getAttribution();
  assert.equal(severalAttr.gclid, 'CurrentGclid_CaseSensitive-001');
  assert.equal(severalAttr.gbraid, 'CurrentGbraid_CaseSensitive-001');
  assert.equal(severalAttr.wbraid, 'CurrentWbraid_CaseSensitive-001');
  assert.equal(severalAttr.gad_campaignid, '24123358247');
  assert.equal(severalAttr.first_gclid, 'CurrentGclid_CaseSensitive-001');
  assert.equal(severalAttr.first_gbraid, 'CurrentGbraid_CaseSensitive-001');
  assert.equal(severalAttr.first_wbraid, 'CurrentWbraid_CaseSensitive-001');
  assert.equal(severalAttr.first_gad_campaignid, '24123358247');
});

test('a later click updates current-touch and keeps the first observed valid ID', () => {
  const w = loadFunnel({ search: '?gclid=FirstGclid_CaseSensitive-002&gbraid=FirstGbraid_CaseSensitive-002' });
  const first = w.LHI.getAttribution();
  assert.equal(first.gclid, 'FirstGclid_CaseSensitive-002');
  assert.equal(first.first_gclid, 'FirstGclid_CaseSensitive-002');
  assert.equal(first.first_gbraid, 'FirstGbraid_CaseSensitive-002');

  w.location.search = '?gclid=CurrentGclid_CaseSensitive-001&wbraid=CurrentWbraid_CaseSensitive-001';
  const second = w.LHI.getAttribution();
  assert.equal(second.gclid, 'CurrentGclid_CaseSensitive-001');
  assert.equal(second.first_gclid, 'FirstGclid_CaseSensitive-002');
  assert.equal(second.gbraid, 'FirstGbraid_CaseSensitive-002');
  assert.equal(second.first_gbraid, 'FirstGbraid_CaseSensitive-002');
  assert.equal(second.wbraid, 'CurrentWbraid_CaseSensitive-001');
  assert.equal(second.first_wbraid, 'CurrentWbraid_CaseSensitive-001');
});

test('malformed click IDs and spoofed first-touch query values are dropped', () => {
  const w = loadFunnel({
    search: '?gclid=CurrentGclid_CaseSensitive-001&gbraid=jane@example.com&wbraid=863%20640%203102&gad_campaignid=cid_24123358247&fbclid=MetaClick123&first_gclid=SpoofedFirst'
  });
  const attr = w.LHI.getAttribution();
  assert.equal(attr.gclid, 'CurrentGclid_CaseSensitive-001');
  assert.equal(attr.first_gclid, 'CurrentGclid_CaseSensitive-001');
  assert.equal(Object.hasOwn(attr, 'gbraid'), false);
  assert.equal(Object.hasOwn(attr, 'wbraid'), false);
  assert.equal(Object.hasOwn(attr, 'gad_campaignid'), false);
  assert.equal(Object.hasOwn(attr, 'fbclid'), false);
  assert.notEqual(attr.first_gclid, 'SpoofedFirst');
});

test('Lead and sitelink forms receive click IDs; Subscriber and hero ZIP forms do not', () => {
  const search = '?utm_source=google&gclid=CurrentGclid_CaseSensitive-001&gbraid=CurrentGbraid_CaseSensitive-001';
  const w = loadFunnel({ search });
  const leadForm = makeAttributionForm({ eventName: 'Lead' });
  const sitelinkForm = makeAttributionForm({ eventName: null, sitelink: true });
  const subscriberForm = makeAttributionForm({ eventName: 'Subscriber' });
  const heroForm = makeAttributionForm({ eventName: null });

  w.LHI._t.initializeFormAttribution(leadForm);
  w.LHI._t.initializeFormAttribution(sitelinkForm);
  w.LHI._t.initializeFormAttribution(subscriberForm);
  w.LHI._t.initializeFormAttribution(heroForm);

  assert.equal(leadForm.elements.gclid.value, 'CurrentGclid_CaseSensitive-001');
  assert.equal(leadForm.elements.first_gclid.value, 'CurrentGclid_CaseSensitive-001');
  assert.equal(leadForm.elements.gbraid.value, 'CurrentGbraid_CaseSensitive-001');
  assert.equal(sitelinkForm.elements.gclid.value, 'CurrentGclid_CaseSensitive-001');
  assert.equal(subscriberForm.elements.utm_source.value, 'google');
  assert.equal(subscriberForm.elements.gclid, undefined);
  assert.equal(subscriberForm.elements.first_gclid, undefined);
  assert.equal(heroForm.elements.utm_source.value, 'google');
  assert.equal(heroForm.elements.gclid, undefined);
});

test('consented Get Help keeps medicare handoff fields after the address bar is cleaned', () => {
  const search = '?intent=medicare&source_page_key=medicare&source_cta_key=start_review_hero&zip_code=33805&utm_source=facebook&utm_medium=social&utm_campaign=florida_brand';
  const { sandbox: meta } = loadMetaAudienceForGetHelp(search);
  assert.equal(meta.location.search, '');
  assert.doesNotMatch(meta.location.href, /[?#]/);
  assert.equal(meta.LHILandingQuery.search, search);
  assert.match(meta.sessionStorage.getItem('lhi_landing_query') || '', /intent=medicare/);

  const { sandbox, inputs } = loadGetHelpIntake({
    search: '',
    landingQuery: meta.LHILandingQuery,
    sessionStore: meta.sessionStorage
  });
  sandbox.LHIGetHelpIntake.initAttribution();
  assert.equal(inputs.zipCode.value, '33805');
  assert.equal(inputs.sourcePageKeyInput.value, 'medicare');
  assert.equal(inputs.sourceCtaKeyInput.value, 'start_review_hero');
  assert.equal(inputs.utmCampaignInput.value, 'florida_brand');
  assert.equal(sandbox.LHIGetHelpIntake.landingSearch(), search);
  assert.equal(sandbox.LHIGetHelpIntake.normalizeIntent(new URLSearchParams(sandbox.LHIGetHelpIntake.landingSearch()).get('intent')), 'medicare');
  const source = sandbox.LHIGetHelpIntake.medicareSourceContext(new URLSearchParams(sandbox.LHIGetHelpIntake.landingSearch()));
  assert.equal(source.source_page_key, 'medicare');
  assert.equal(source.source_cta_key, 'start_review_hero');

  const extraSearch = search + '&product=medicare&plan=advantage';
  const extra = loadGetHelpIntake({
    search: '',
    landingQuery: { search: extraSearch, pathname: '/get-help/' }
  });
  extra.sandbox.LHIGetHelpIntake.initAttribution();
  assert.equal(extra.inputs.productInterestInput.value, 'medicare');
  assert.equal(extra.inputs.planInterestInput.value, 'advantage');
  assert.equal(extra.sandbox.LHIGetHelpIntake.normalizeIntent(new URLSearchParams(extra.sandbox.LHIGetHelpIntake.landingSearch()).get('intent')), 'medicare');
});

test('Get Help hydrates click IDs from the URL or first-party store and ignores spoofed first-touch params', () => {
  const firstLanding = loadGetHelpIntake({
    search: '?gclid=FirstGclid_CaseSensitive-002&gbraid=jane@example.com&fbclid=MetaClick123&first_gclid=SpoofedFirst'
  });
  firstLanding.sandbox.LHIGetHelpIntake.initAttribution();
  assert.equal(firstLanding.inputs.gclidInput.value, 'FirstGclid_CaseSensitive-002');
  assert.equal(firstLanding.inputs.firstGclidInput.value, 'FirstGclid_CaseSensitive-002');
  assert.equal(firstLanding.inputs.gbraidInput.value, '');
  assert.equal(firstLanding.inputs.firstGclidInput.value !== 'SpoofedFirst', true);
  assert.match(firstLanding.sandbox.document.cookie, /lhi_attr=/);
  assert.doesNotMatch(firstLanding.sandbox.document.cookie, /fbclid/);

  const laterVisit = loadGetHelpIntake({
    search: '?gclid=CurrentGclid_CaseSensitive-001&wbraid=CurrentWbraid_CaseSensitive-001&gad_campaignid=24123358247',
    cookie: firstLanding.sandbox.document.cookie
  });
  laterVisit.sandbox.LHIGetHelpIntake.initAttribution();
  assert.equal(laterVisit.inputs.gclidInput.value, 'CurrentGclid_CaseSensitive-001');
  assert.equal(laterVisit.inputs.firstGclidInput.value, 'FirstGclid_CaseSensitive-002');
  assert.equal(laterVisit.inputs.wbraidInput.value, 'CurrentWbraid_CaseSensitive-001');
  assert.equal(laterVisit.inputs.firstWbraidInput.value, 'CurrentWbraid_CaseSensitive-001');
  assert.equal(laterVisit.inputs.gadCampaignIdInput.value, '24123358247');

  const storedOnly = loadGetHelpIntake({
    cookie: laterVisit.sandbox.document.cookie
  });
  storedOnly.sandbox.LHIGetHelpIntake.initAttribution();
  assert.equal(storedOnly.inputs.gclidInput.value, 'CurrentGclid_CaseSensitive-001');
  assert.equal(storedOnly.inputs.firstGclidInput.value, 'FirstGclid_CaseSensitive-002');
  assert.equal(storedOnly.inputs.wbraidInput.value, 'CurrentWbraid_CaseSensitive-001');

  const organic = loadGetHelpIntake({ search: '?utm_source=google' });
  organic.sandbox.LHIGetHelpIntake.initAttribution();
  assert.equal(organic.inputs.gclidInput.value, '');
  assert.equal(organic.inputs.firstGclidInput.value, '');
  assert.equal(organic.sandbox.LHIGetHelpIntake.approvedClickID('jane@example.com'), '');
  assert.equal(organic.sandbox.LHIGetHelpIntake.approvedGoogleCampaignID('cid_24123358247'), '');

  const cleaned = organic.sandbox.LHIGetHelpIntake.persistClickIds({
    fbclid: 'MetaClick123',
    extra: 'nope',
    gclid: 'CurrentGclid_CaseSensitive-001'
  }, new URLSearchParams(''));
  assert.equal(cleaned.gclid, 'CurrentGclid_CaseSensitive-001');
  assert.equal(Object.hasOwn(cleaned, 'fbclid'), false);
  assert.equal(Object.hasOwn(cleaned, 'extra'), false);
});

test('click-ID capture stays on the first-party attribution cookie and is not gated on Meta consent', () => {
  assert.match(FUNNEL_SRC, /cookie\('lhi_attr', JSON\.stringify\(stored\), days\)/);
  assert.match(FUNNEL_SRC, /CLICK_ATTRIBUTION_COOKIE_DAYS = 90/);
  assert.match(GET_HELP_SRC, /document\.cookie = 'lhi_attr='/);
  assert.doesNotMatch(FUNNEL_SRC, /approvedClickID[\s\S]{0,200}consent/i);
  assert.doesNotMatch(GET_HELP_SRC, /approvedClickID[\s\S]{0,200}consent/i);
  assert.doesNotMatch(FUNNEL_SRC, /gclid[\s\S]{0,80}fbclid|fbclid[\s\S]{0,80}gclid/);
  assert.doesNotMatch(GET_HELP_SRC, /fbclid/);
});

test('estimator uses 2027 applicable percentages and 2026 HHS poverty guidelines', () => {
  assert.match(ESTIMATOR_HTML, /<title>2027 ACA Subsidy &amp; Tax Credit Calculator \| Educational Tool<\/title>/);
  assert.match(ESTIMATOR_HTML, /<h1>2027 ACA Subsidy &amp; Tax Credit Calculator<\/h1>/);
  assert.match(ESTIMATOR_HTML, /id="estimator-zip-helper"/);
  assert.match(ESTIMATOR_HTML, /function zipToStateCode23\(/);
  assert.match(ESTIMATOR_HTML, /id="acaSoftGateLiveSummary"/);
  assert.match(ESTIMATOR_HTML, /id="inline-estimator-lead-slot"/);
  assert.match(ESTIMATOR_HTML, /function dockFormPanelInline\(/);
  assert.match(ESTIMATOR_HTML, /name="need_timing"\s+id="acaSoftGateNeedTiming"\s+value="as_soon_as_possible"/);
  assert.match(ESTIMATOR_HTML, /name="plan_interest"\s+id="acaSoftGatePlanInterest"/);
  assert.match(ESTIMATOR_HTML, /Projected 2027 Annual Income/);
  assert.doesNotMatch(ESTIMATOR_HTML, /This educational tool still uses 2026 IRS applicable percentages/);
  assert.doesNotMatch(ESTIMATOR_HTML, /Uses 2025 Federal Poverty Guidelines for 2026 coverage year/);
  assert.match(ESTIMATOR_HTML, /IRS Revenue Procedure 2026-26/);
  assert.match(ESTIMATOR_HTML, /HHS\/ASPE, 2026 poverty guidelines/);
  assert.match(ESTIMATOR_HTML, /var FPL_2026 = \{ 1:15960, 2:21640, 3:27320, 4:33000, 5:38680, 6:44360, 7:50040, 8:55720 \}/);
  assert.match(ESTIMATOR_HTML, /var FPL_ADDITIONAL = 5680/);
  assert.match(ESTIMATOR_HTML, /initialPct: 0\.0215, finalPct: 0\.0215/);
  assert.match(ESTIMATOR_HTML, /initialPct: 0\.1022, finalPct: 0\.1022/);
  assert.doesNotMatch(ESTIMATOR_HTML, /Rev\. Proc\. 2025-25/);
});

test('funnel submitLeadViaApi unlocks buttons, shows inline errors without alert, and records timeout/error telemetry', async () => {
  function runSubmitScenario({ pathname, formName, fields, fetchImpl }) {
    const dataLayer = [];
    const dispatched = [];
    const alerts = [];
    const submitBtn = {
      type: 'submit',
      disabled: false,
      textContent: 'Request Review',
      dataset: {},
      attributes: {}
    };
    const errNodes = [];
    const formListeners = {};
    const form = {
      nodeType: 1,
      __submitted: false,
      attributes: { name: formName, 'data-lhi-lead-api': '1' },
      elements: Object.entries(fields).map(([name, value]) => ({ name, value, type: 'hidden' })),
      firstChild: submitBtn,
      getAttribute(name) { return Object.hasOwn(this.attributes, name) ? this.attributes[name] : null; },
      hasAttribute(name) { return Object.hasOwn(this.attributes, name); },
      setAttribute(name, value) { this.attributes[name] = String(value); },
      addEventListener(type, cb) { formListeners[type] = cb; },
      querySelector(sel) {
        if (sel && sel.includes('data-lhi-form-error')) {
          return errNodes.find((n) => n.getAttribute && n.getAttribute('data-lhi-form-error') === '1') || null;
        }
        if (sel === 'button[type="submit"], input[type="submit"]') return submitBtn;
        if (sel === 'input[name="email"]' || sel === '[name="email"]') return null;
        return null;
      },
      querySelectorAll(sel) {
        if (sel === 'button[type="submit"], input[type="submit"]') return [submitBtn];
        if (sel === 'input[name], select[name], textarea[name]') return this.elements;
        return [];
      },
      insertBefore(node) {
        errNodes.push(node);
        return node;
      },
      appendChild(node) {
        errNodes.push(node);
        return node;
      },
      dispatchEvent(evt) { dispatched.push(evt); },
      submit() { this.__submitted = true; }
    };

    const sandbox = {
      __LHI_IS_PROD: false,
      __LHI_TEST: true,
      crypto: globalThis.crypto,
      TextEncoder: globalThis.TextEncoder,
      AbortController: globalThis.AbortController,
      CustomEvent: class CustomEvent {
        constructor(type, opts = {}) { this.type = type; this.detail = opts.detail; }
      },
      navigator: { userAgent: 'node-test', sendBeacon: () => true },
      document: {
        cookie: '',
        referrer: '',
        readyState: 'complete',
        location: { pathname, search: '', href: `http://localhost${pathname}` },
        createElement(tag) {
          const attrs = {};
          return {
            tagName: tag.toUpperCase(),
            className: '',
            textContent: '',
            children: [],
            style: {},
            hidden: false,
            setAttribute(k, v) { attrs[k] = String(v); },
            getAttribute(k) { return attrs[k] || null; },
            appendChild(child) { this.children.push(child); return child; }
          };
        },
        createTextNode(txt) {
          return { nodeType: 3, nodeValue: String(txt) };
        },
        querySelectorAll(sel) {
          if (sel && sel.includes('form')) return [form];
          return [];
        },
        querySelector() { return null; },
        addEventListener() {}
      },
      location: { pathname, search: '', href: `http://localhost${pathname}` },
      URLSearchParams: globalThis.URLSearchParams,
      URL: globalThis.URL,
      Promise, Date, Math, JSON, Object, String, RegExp, Array, Uint8Array, Blob, Error,
      FormData: class FormData {
        constructor(f) {
          this._entries = f.elements.map((el) => [el.name, el.value]);
        }
        entries() { return this._entries[Symbol.iterator](); }
        forEach(fn) { this._entries.forEach(([k, v]) => fn(v, k)); }
        get(k) {
          const hit = this._entries.find(([name]) => name === k);
          return hit ? hit[1] : null;
        }
      },
      fetch: fetchImpl,
      setTimeout,
      clearTimeout,
      alert(msg) { alerts.push(msg); },
      dispatchEvent(evt) { dispatched.push(evt); },
      dataLayer
    };
    for (const el of form.elements) form.elements[el.name] = el;
    sandbox.btoa = btoa;
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(FUNNEL_SRC, sandbox, { filename: 'funnel.js' });
    return { sandbox, form, formListeners, submitBtn, errNodes, alerts, dispatched, dataLayer };
  }

  // Case 1: 422 on get-help -> unlock button, restore original label, show inline error, no alert, non-PII lead_api_error
  const retryable = runSubmitScenario({
    pathname: '/get-help/',
    formName: 'get-help',
    fields: {
      'form-name': 'get-help',
      email: 'jane@example.com',
      phone: '863-555-1212',
      full_name: 'Jane Example'
    },
    fetchImpl: () => Promise.resolve({
      ok: false,
      status: 422,
      json: () => Promise.resolve({ ok: false, retry: true, error: 'request consent is required' })
    })
  });
  retryable.formListeners.submit({ preventDefault() {}, stopImmediatePropagation() {} });
  await flushPromises(8);

  assert.equal(retryable.submitBtn.disabled, false);
  assert.equal(retryable.submitBtn.textContent, 'Request Review');
  assert.equal(retryable.alerts.length, 0);
  assert.equal(retryable.form.__submitted, false);
  const inlineErrors = retryable.errNodes.filter((n) => n.getAttribute('data-lhi-form-error') === '1');
  assert.equal(inlineErrors.length, 1);
  assert.match(inlineErrors[0].textContent, /review the form.*640-3102/i);
  assert.equal(retryable.dispatched.some((e) => e.type === 'lhi:lead-api-error' && e.detail.status === 422 && e.detail.form === retryable.form), true);
  const apiErrorEvent = retryable.dataLayer.find((entry) => entry && entry[0] === 'event' && entry[1] === 'lead_api_error');
  assert.ok(apiErrorEvent, 'lead_api_error GA4 event emitted');
  assert.equal(JSON.stringify(apiErrorEvent).includes('jane@example.com'), false);
  assert.equal(JSON.stringify(apiErrorEvent).includes('Jane Example'), false);

  const oldStart = String(Date.now() - 5 * 3600000);
  const stale = runSubmitScenario({
    pathname: '/blog/houston-methodist-memorial-hermann-aca-medicare-2027.html',
    formName: 'site-aca-lead',
    fields: { 'form-name': 'site-aca-lead', full_name: 'Synthetic Example', started_at: oldStart, human_check: btoa(oldStart + ':lakeland-human') },
    fetchImpl: async () => ({ ok: false, status: 422, json: async () => ({ error: 'stale_submission' }) })
  });
  stale.formListeners.submit({ preventDefault() {}, stopImmediatePropagation() {} });
  await flushPromises(16);
  const refreshed = stale.form.elements.started_at.value;
  assert.ok(Number(refreshed) > Number(oldStart));
  assert.equal(stale.form.elements.human_check.value, btoa(refreshed + ':lakeland-human'));
  assert.equal(stale.form.elements.full_name.value, 'Synthetic Example');
  assert.equal(stale.form.__submitted, false);
  assert.equal(stale.submitBtn.disabled, false);
  assert.match(stale.dispatched.find(e => e.type === 'lhi:lead-api-error').detail.message, /expired/);
  assert.doesNotMatch(JSON.stringify(stale.dataLayer), /Synthetic Example|generate_lead/);

  stale.formListeners.submit({ preventDefault() {}, stopImmediatePropagation() {} });
  await flushPromises(16);
  assert.match(stale.dispatched.filter(e => e.type === 'lhi:lead-api-error').at(-1).detail.message, /call .*640-3102/);

  const offline = runSubmitScenario({
    pathname: '/get-help/', formName: 'get-help',
    fields: { 'form-name': 'get-help', full_name: 'Synthetic Example' },
    fetchImpl: async () => { throw new Error('Network unavailable'); }
  });
  offline.sandbox.window.navigator = { onLine: false };
  offline.formListeners.submit({ preventDefault() {}, stopImmediatePropagation() {} });
  await flushPromises(16);
  assert.equal(offline.form.__submitted, false);
  assert.equal(offline.submitBtn.disabled, false);
  assert.equal(offline.form.elements.full_name.value, 'Synthetic Example');
  assert.match(offline.dispatched.find(e => e.type === 'lhi:lead-api-error').detail.message, /offline/);

  // Case 2: AbortError on /lp/aca/ -> timeout & native fallback telemetry + AbortSignal passed
  let seenSignal = null;
  const timedOut = runSubmitScenario({
    pathname: '/lp/aca/',
    formName: 'lp-aca-lead',
    fields: {
      'form-name': 'lp-aca-lead',
      email: 'jane@example.com',
      phone: '863-555-1212'
    },
    fetchImpl: (_url, init) => {
      seenSignal = init && init.signal;
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      return Promise.reject(err);
    }
  });
  timedOut.formListeners.submit({ preventDefault() {}, stopImmediatePropagation() {} });
  await flushPromises(8);

  assert.ok(seenSignal && 'aborted' in seenSignal, 'AbortController signal passed to fetch');
  assert.equal(timedOut.form.__submitted, true);
  assert.ok(timedOut.dataLayer.some((entry) => entry && entry[0] === 'event' && entry[1] === 'lead_timeout'));
  assert.ok(timedOut.dataLayer.some((entry) => entry && entry[0] === 'event' && entry[1] === 'lead_native_fallback'));
});

test('estimator handles expansion Medicaid, multi-person SLCSP, ZIP CTA preservation, and .m27-thanks re-docking', () => {
  const scriptMatches = [...ESTIMATOR_HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const calcScript = scriptMatches.map((m) => m[1]).find((src) => src.includes('var FPL_2026'));
  assert.ok(calcScript, 'estimator inline calculator script located');

  function makeStubEl(id, initial = {}) {
    const listeners = {};
    const classes = new Set(initial.classes || []);
    const attrs = new Map(Object.entries(initial.attrs || {}));
    const el = {
      id,
      value: initial.value ?? '',
      textContent: initial.textContent ?? '',
      innerHTML: initial.innerHTML ?? '',
      hidden: Boolean(initial.hidden),
      disabled: false,
      style: {},
      children: [],
      parentElement: null,
      tabIndex: 0,
      focused: false,
      _hasThanks: false,
      attributes: attrs,
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        toggle(c, force) {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c);
            else classes.add(c);
          } else if (force) classes.add(c);
          else classes.delete(c);
        },
        contains(c) { return classes.has(c); }
      },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      addEventListener(type, cb) { (listeners[type] ||= []).push(cb); },
      dispatch(type, evt = {}) { (listeners[type] || []).forEach((cb) => cb.call(el, evt)); },
      appendChild(child) {
        if (child.parentElement && child.parentElement.children) {
          child.parentElement.children = child.parentElement.children.filter((c) => c !== child);
        }
        child.parentElement = el;
        el.children.push(child);
        return child;
      },
      querySelectorAll(sel) {
        if (sel.includes('button')) return modalFocusables;
        if (sel.includes('.scenario-pill') || sel.includes('.toggle-btn')) return [];
        return [];
      },
      querySelector(sel) {
        if (sel === '.m27-thanks' && el._hasThanks) return { className: 'm27-thanks' };
        return null;
      },
      focus() { el.focused = true; sandbox.document.activeElement = el; },
      scrollIntoView() {},
      closest() { return null; }
    };
    return el;
  }

  const els = new Map();
  const ids = [
    'chip-zip', 'chip-age', 'chip-income', 'chip-household', 'chip-tobacco',
    'applicant-age', 'applicant-age-slider', 'annual-income', 'annual-income-slider',
    'household-size', 'applicant-state', 'estimator-zip-helper', 'acaSoftGateZip',
    'zip-detect-badge', 'confidence-fill', 'confidence-pct', 'estimate-prompt',
    'live-results', 'status-message-area', 'csr-tier-callout', 'price-hero',
    'price-breakdown', 'result-note', 'fpl-spectrum-card', 'metal-tier-comparison',
    'age-factor-badge', 'income-fpl-badge', 'price-value', 'price-period-text',
    'hero-monthly-aptc', 'hero-annual-aptc', 'hero-tier-badge', 'cutoff-100',
    'cutoff-150', 'cutoff-200', 'cutoff-250', 'cutoff-400', 'cutoff-100-tag',
    'slider-label-100fpl', 'slider-label-250fpl', 'slider-label-400fpl',
    'fpl-marker-pin', 'fpl-spectrum-badge', 'cutoff-cell-100', 'cutoff-cell-150',
    'cutoff-cell-200', 'cutoff-cell-250', 'cutoff-cell-400', 'fpl-threshold-insight',
    'polk-2027-strategy-callout', 'polk-strategy-title', 'polk-strategy-body',
    'bd-age', 'bd-hh', 'bd-base', 'bd-fpl', 'bd-contribution', 'bd-subsidy', 'bd-total',
    'modal-live-aptc', 'modal-live-net', 'modal-live-tier', 'state-context-eyebrow',
    'estimator-hero-sub', 'estimator-state-pill', 'estimator-unlock-banner',
    'acaSoftGateState', 'acaSoftGateCoverageState', 'acaSoftGateReadyBadge',
    'acaSoftGateTitle', 'acaSoftGateSub', 'acaSoftGateTimeTextOpt',
    'reopen-soft-gate-btn', 'calculate-estimate-btn', 'get-exact-quote-btn',
    'county-carrier-preview-section', 'tobacco-toggle', 'scenario-presets',
    'unlock-results-trigger-btn', 'acaEstimatorSoftGateModal', 'acaSoftGateModalFormMount',
    'acaSoftGateFormPanel', 'inline-estimator-lead-slot', 'acaSoftGateCloseBtn',
    'acaSoftGateSkipBtn', 'acaSoftGateName', 'acaSoftGateCtaKey', 'acaSoftGatePlanInterest',
    'breakdown-toggle', 'breakdown-body', 'county-tabs', 'county-title', 'county-carriers',
    'county-watchout', 'county-guide-link', 'estimator-bottom-sms-btn',
    'estimator-cta-band-sms-btn', 'acaSoftGateDirectSms'
  ];
  for (const id of ids) els.set(id, makeStubEl(id));
  els.get('applicant-age').value = '35';
  els.get('annual-income').value = '$19,950';
  els.get('household-size').value = '1';
  els.get('applicant-state').value = 'AZ';
  els.get('acaEstimatorSoftGateModal').hidden = true;
  els.get('inline-estimator-lead-slot').hidden = true;
  const formPanel = els.get('acaSoftGateFormPanel');
  els.get('acaSoftGateModalFormMount').appendChild(formPanel);
  const modalFocusables = [els.get('acaSoftGateCloseBtn'), els.get('acaSoftGateName'), els.get('acaSoftGateSkipBtn')];

  const tracked = [];
  const docListeners = {};
  const sandbox = {
    LHI: { track(name, props) { tracked.push({ name, props }); } },
    document: {
      body: { style: {}, contains() { return true; } },
      activeElement: null,
      getElementById(id) {
        if (id === 'acaSoftGateName' && formPanel._hasThanks) return null;
        if (!els.has(id)) els.set(id, makeStubEl(id));
        return els.get(id);
      },
      querySelector(sel) {
        if (sel === '#acaSoftGateFormPanel .m27-thanks' && formPanel._hasThanks) return { className: 'm27-thanks' };
        return null;
      },
      querySelectorAll() { return []; },
      addEventListener(type, cb) { (docListeners[type] ||= []).push(cb); }
    },
    location: { search: '' },
    URLSearchParams: globalThis.URLSearchParams,
    setTimeout(fn) { fn(); return 1; },
    clearTimeout() {},
    Number, String, Boolean, Math, Object, parseInt, isNaN, encodeURIComponent
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(calcScript, sandbox, { filename: 'aca-subsidy-estimator.js' });

  // 1. Multi-person benchmark scaling
  assert.ok(sandbox.getBenchmarkPremium(35, 4) > sandbox.getBenchmarkPremium(35, 1));

  // 2. Expansion state (AZ) routes 125% FPL ($19,950 for 1 person) to Medicaid zone; FL does not
  assert.match(els.get('status-message-area').innerHTML, /Medicaid Expansion Zone/);
  assert.equal(els.get('cutoff-100-tag').textContent, 'AZ 138% Medicaid');
  assert.equal(els.get('price-hero').style.display, 'none');

  els.get('applicant-state').value = 'FL';
  sandbox.syncSelectedStateContext();
  sandbox.runCalculation(true);
  assert.equal(els.get('status-message-area').innerHTML, '');
  assert.notEqual(els.get('price-hero').style.display, 'none');
  assert.equal(tracked.some((e) => e.name === 'EstimatorComplete' || e.name === 'Lead'), false);

  // 3. ZIP + state CTA carry-through works for FL and non-FL
  sandbox.handleZipSync('33801', 'estimator-zip-helper');
  assert.equal(
    els.get('get-exact-quote-btn').getAttribute('href'),
    '/get-help/?intent=aca&product=aca_estimator_2027&state=FL&zip_code=33801'
  );

  // 4. Open modal via Calculate, Tab wraps focus, Escape dismisses cleanly, and .m27-thanks stays inline on re-calculate
  els.get('calculate-estimate-btn').dispatch('click');
  assert.equal(els.get('acaEstimatorSoftGateModal').hidden, false);
  assert.ok(tracked.some((e) => e.name === 'estimator_unlock_click'));
  assert.ok(tracked.some((e) => e.name === 'estimator_soft_gate_open'));

  sandbox.document.activeElement = els.get('acaSoftGateSkipBtn');
  let tabPrevented = false;
  (docListeners.keydown || []).forEach((cb) => cb({ key: 'Tab', shiftKey: false, preventDefault() { tabPrevented = true; } }));
  assert.equal(tabPrevented, true);
  assert.equal(els.get('acaSoftGateCloseBtn').focused, true);

  (docListeners.keydown || []).forEach((cb) => cb({ key: 'Escape', preventDefault() {} }));
  assert.equal(els.get('acaEstimatorSoftGateModal').hidden, true);
  assert.equal(formPanel.parentElement, els.get('inline-estimator-lead-slot'));
  assert.ok(tracked.some((e) => e.name === 'estimator_soft_gate_dismiss'));

  formPanel._hasThanks = true;
  els.get('calculate-estimate-btn').dispatch('click');
  assert.equal(els.get('acaEstimatorSoftGateModal').hidden, true);
  assert.equal(formPanel.parentElement, els.get('inline-estimator-lead-slot'));
});

test('analytics telemetry flushes lhi_meta_skip_reason after page_view, scrubs js_runtime_error PII, and avoids lead-hero SMS dock collision', () => {
  assert.match(
    ANALYTICS_SRC,
    /if \(document\.querySelector\('\.lhi-lead-hero'\) \|\| document\.getElementById\('lhi-lead-sticky-bar'\)\) return;/
  );

  const loaded = loadAnalytics({
    hostname: 'www.lakelandhealthinsurance.com',
    pathname: '/about/',
    readyState: 'complete'
  });

  // Before deferred init completes, diagnostic events queue rather than overtaking page_view
  assert.equal(
    gtagCommands(loaded.dataLayer).some((entry) => entry[0] === 'event' && entry[1] === 'lhi_meta_skip_reason'),
    false
  );

  const diag = loaded.sandbox.LHIAnalyticsDiagnostics;
  assert.equal(diag.classifyCwvRating('LCP', 2100), 'good');
  assert.equal(diag.classifyCwvRating('INP', 350), 'needs_improvement');
  assert.equal(diag.classifyCwvRating('CLS', 0.31), 'poor');

  // Suppresses cross-origin Script error., third-party hosts, ResizeObserver noise, empty errors, and benign abort rejections
  assert.equal(diag.reportRuntimeError('error', 'Script error.', '', 0), false);
  assert.equal(diag.reportRuntimeError('error', '', '', 0), false);
  assert.equal(diag.reportRuntimeError('error', 'ResizeObserver loop completed with undelivered notifications.', '/js/a.js', 12), false);
  assert.equal(diag.reportRuntimeError('error', 'Third-party failure', 'https://www.googletagmanager.com/gtm.js', 5), false);
  assert.equal(diag.reportRuntimeError('error', 'Extension failure', 'chrome-extension://abcdef/content.js', 1), false);
  assert.equal(diag.reportRuntimeError('unhandledrejection', 'Third-party promise failure', 'https://connect.facebook.net/en_US/fbevents.js', 0), false);
  assert.equal(diag.reportRuntimeError('unhandledrejection', 'Extension promise failure', 'chrome-extension://abcdef/inject.js', 0), false);
  assert.equal(diag.reportRuntimeError('unhandledrejection', 'TypeError: Failed to fetch', 'promise', 0), false);
  assert.equal(diag.reportRuntimeError('unhandledrejection', 'AbortError: The user aborted a request.', 'promise', 0), false);
  assert.equal(diag.reportRuntimeError('unhandledrejection', 'Load failed', 'promise', 0), false);

  assert.equal(
    diag.reportRuntimeError('error', 'Failed for jane@example.com call (863) 640-3102 at https://lakelandhealthinsurance.com/get-help/?email=secret', 'https://lakelandhealthinsurance.com/js/funnel.js?v=1', 42),
    true
  );
  // Deduplicates identical errors and caps at 3 per view
  assert.equal(
    diag.reportRuntimeError('error', 'Failed for jane@example.com call (863) 640-3102 at https://lakelandhealthinsurance.com/get-help/?email=secret', 'https://lakelandhealthinsurance.com/js/funnel.js?v=1', 42),
    false
  );
  assert.equal(diag.reportRuntimeError('error', 'Error two', '/js/a.js', 10), true);
  assert.equal(diag.reportRuntimeError('unhandledrejection', 'Error three', 'promise', 0), true);
  assert.equal(diag.reportRuntimeError('error', 'Error four over cap', '/js/b.js', 99), false);

  loaded.runTimeouts();

  const events = gtagCommands(loaded.dataLayer).filter((entry) => entry[0] === 'event');
  assert.equal(events[0][1], 'page_view', 'page_view remains the first GA4 event');

  const skipEvents = events.filter((entry) => entry[1] === 'lhi_meta_skip_reason');
  assert.equal(skipEvents.length, 1);
  assert.equal(skipEvents[0][2].skip_reason, 'page-not-eligible');
  assert.equal(skipEvents[0][2].non_interaction, true);

  const errEvents = events.filter((entry) => entry[1] === 'js_runtime_error');
  assert.equal(errEvents.length, 3);
  assert.doesNotMatch(JSON.stringify(errEvents[0][2]), /jane@example\.com|863.*640.*3102|email=secret/);
  assert.match(errEvents[0][2].error_message, /\[email\]/);
  assert.match(errEvents[0][2].error_message, /\[phone\]/);

  const nonProd = loadAnalytics({ hostname: 'localhost', pathname: '/about/', readyState: 'complete' });
  assert.equal(nonProd.sandbox.LHIAnalyticsDiagnostics.reportRuntimeError('error', 'Local error', '/js/a.js', 1), false);
});

test('funnel bridges new Step 1B events to GA4 and skips data-lhi-messenger-entry buttons', () => {
  const gtagCalls = [];
  const taggedBtn = {
    attributes: { 'data-lhi-messenger-entry': '1' },
    __listeners: {},
    hasAttribute(name) { return Boolean(this.attributes[name]); },
    getAttribute(name) { return this.attributes[name] || null; },
    addEventListener(type, cb) { this.__listeners[type] = cb; }
  };
  const chatBtn = {
    attributes: { 'data-analytics-label': 'chat_page_messenger' },
    __listeners: {},
    hasAttribute(name) { return Boolean(this.attributes[name]); },
    getAttribute(name) { return this.attributes[name] || null; },
    addEventListener(type, cb) { this.__listeners[type] = cb; }
  };
  const w = loadFunnel({
    pathname: '/chat/',
    gtagImpl: (...args) => gtagCalls.push(args),
    selectorResults: { 'a[href*="m.me/"]': [taggedBtn, chatBtn] }
  });

  assert.equal(taggedBtn.__listeners.click, undefined, 'data-lhi-messenger-entry is not double-wired by funnel.js');
  chatBtn.__listeners.click();

  w.LHI.track('EstimatorComplete', { state_code: 'FL' });
  w.LHI.track('PlanReviewCtaClick', { cta_key: 'test_cta' });
  w.LHI.track('ab_variant_exposure', { ab_test_id: 'home_hero_primary_cta_v1', ab_variant: 'control' });
  w.LHI.track('calendly_facade_click', { step: 'facade_click' });

  const ga4Names = gtagCalls.filter((c) => c[0] === 'event').map((c) => c[1]);
  assert.deepEqual(ga4Names, [
    'messenger_click',
    'estimator_complete',
    'plan_review_cta_click',
    'ab_variant_exposure',
    'calendly_facade_click'
  ]);
  const msgEntry = w.dataLayer.find((e) => e && e.event === 'messenger_click');
  assert.equal(msgEntry.event_params.content_name, 'chat_page_messenger');
});

test('direct GA4 events pin send_to G-W45RMKHXV0, track unmarked sms: links, and support redirect flush callback', () => {
  const gtagCalls = [];
  const w = loadFunnel({
    pathname: '/blog/bond-clinic-winter-haven-aca-medicare-2027.html',
    gtagImpl: (...args) => gtagCalls.push(args)
  });

  w.LHI.track('StartLead', { content_name: 'site_blog_aca_lead', step: 'start' });
  const startLeadCall = gtagCalls.find((c) => c[0] === 'event' && c[1] === 'start_lead');
  assert.ok(startLeadCall, 'StartLead bridges to GA4 start_lead');
  assert.equal(startLeadCall[2].send_to, 'G-W45RMKHXV0');

  // Verify analytics.js routes verified lead conversions with send_to + onFlushed callback
  const loaded = loadAnalytics({
    hostname: 'lakelandhealthinsurance.com',
    pathname: '/get-help/',
    readyState: 'complete'
  });
  loaded.runTimeouts();

  let flushed = 0;
  const ok = loaded.sandbox.lhiEmitVerifiedLeadConversions('88888888-8888-4888-8888-888888888888', {
    form_id: 'leadForm',
    onFlushed: () => { flushed += 1; }
  });
  assert.equal(ok, true);

  const commands = gtagCommands(loaded.dataLayer);
  const genLead = commands.find((c) => c[0] === 'event' && c[1] === 'generate_lead');
  const reqQuote = commands.find((c) => c[0] === 'event' && c[1] === 'ads_conversion_Request_quote_1');
  assert.ok(genLead, 'generate_lead emitted');
  assert.ok(reqQuote, 'ads_conversion_Request_quote_1 emitted');
  assert.equal(genLead[2].send_to, 'G-W45RMKHXV0');
  assert.equal(reqQuote[2].send_to, 'G-W45RMKHXV0');
  assert.equal(typeof genLead[2].event_callback, 'function');
  assert.equal(typeof reqQuote[2].event_callback, 'function');

  genLead[2].event_callback();
  assert.equal(flushed, 0, 'waits until both conversion callbacks finish');
  reqQuote[2].event_callback();
  assert.equal(flushed, 1, 'invokes onFlushed once both conversion callbacks finish');

  // Verify analytics.js tracks unmarked a[href^="sms:"] links and pins send_to
  assert.match(ANALYTICS_SRC, /closest\('\[data-lhi-sms-cta\], a\[href\^="sms:"\]'\)/);
  assert.match(ANALYTICS_SRC, /send_to:\s*'G-W45RMKHXV0'[\s\S]*?'sms_cta_click'/);

  // Verify funnel.js arms verified conversions before GTM Lead push and defers redirect until flush
  assert.match(FUNNEL_SRC, /w\.lhiEmitVerifiedLeadConversions\(apiResult\.event_id[\s\S]*?onFlushed:/);
  const emitIdx = FUNNEL_SRC.indexOf('w.lhiEmitVerifiedLeadConversions(apiResult.event_id');
  const trackLeadIdx = FUNNEL_SRC.indexOf('track(name, safeLeadPropsFromForm(f, fd, content, step, apiResult))');
  assert.ok(emitIdx > 0 && trackLeadIdx > emitIdx, 'lhiEmitVerifiedLeadConversions runs before GTM Lead dataLayer push');
});
