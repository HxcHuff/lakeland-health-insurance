import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createRequire } from 'node:module';

const ENV_KEYS = [
  'CONTEXT',
  'LHI_SITE_ENV',
  'META_PIXEL_ID',
  'META_CAPI_ACCESS_TOKEN',
  'META_CAPI_TEST_EVENT_CODE',
  'OPENAI_ADS_PIXEL_ID',
  'OPENAI_ADS_CAPI_KEY',
  'LEAD_FORMS_ORIGIN',
  'LEAD_ALLOWED_ORIGINS'
];
const savedEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
process.env.CONTEXT = 'production';
process.env.LHI_SITE_ENV = 'production';
process.env.META_PIXEL_ID = '1480756087079484';
process.env.META_CAPI_ACCESS_TOKEN = 'test-token';
process.env.LEAD_FORMS_ORIGIN = 'https://lakelandhealthinsurance.com';
process.env.LEAD_ALLOWED_ORIGINS = 'https://lakelandhealthinsurance.com';
delete process.env.META_CAPI_TEST_EVENT_CODE;
delete process.env.OPENAI_ADS_PIXEL_ID;
delete process.env.OPENAI_ADS_CAPI_KEY;

const require = createRequire(import.meta.url);
const { handler, _test } = require('../netlify/functions/lead.js');

after(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] == null) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
});

function spamGuardFields(offsetMs = 2_000) {
  const startedAt = Date.now() - offsetMs;
  return {
    started_at: String(startedAt),
    human_check: Buffer.from(`${startedAt}:lakeland-human`).toString('base64')
  };
}

function getHelpPayload(overrides = {}) {
  const startedAt = Date.now() - 2_000;
  return {
    'form-name': 'get-help',
    started_at: String(startedAt),
    human_check: Buffer.from(`${startedAt}:lakeland-human`).toString('base64'),
    full_name: 'Jane Example',
    phone: '863-555-1212',
    email: 'jane@example.com',
    zip_code: '33801',
    normalized_intent: 'medicare',
    inquiry_type: 'Medicare guidance',
    line_of_business: 'Medicare',
    need_timing: 'Within 30 days',
    preferred_contact_method: 'Phone call',
    coverage_status: 'Uninsured',
    consent_request: 'yes',
    consent_call: 'yes',
    consent_sms: 'yes',
    consent_email: 'yes',
    source_page: '/get-help/?email=jane@example.com',
    source_url: 'https://lakelandhealthinsurance.com/get-help/?email=jane@example.com#contact',
    source_page_key: 'best_medicare_broker_lakeland_fl',
    source_page_role: 'attacker-role',
    source_cta_key: 'request_review_hero',
    content_cluster: 'attacker-cluster',
    current_plan: 'Sensitive current plan',
    providers: 'Sensitive Clinic',
    prescriptions: 'Sensitive prescription',
    coverage_end: '2026-09-30',
    plan_year: '2027',
    notes: 'Sensitive note',
    utm_source: 'google',
    utm_medium: 'cpc',
    utm_campaign: 'medicare-review',
    utm_content: 'hero',
    utm_term: 'health insurance lakeland',
    gclid: 'CurrentGclid_CaseSensitive-001',
    fbclid: 'must-drop',
    mystery: 'must-drop',
    consent_recorded_at: '1999-01-01T00:00:00.000Z',
    consent_text_version: 'attacker-version',
    consent_call_state: 'not_granted',
    accepted_at: 'attacker-accepted',
    ...overrides
  };
}

async function invoke(payload, { formsStatus = 200, headers = {}, method = 'POST', body } = {}) {
  const calls = [];
  const logs = [];
  const originalFetch = global.fetch;
  const originalConsole = {
    info: console.info,
    warn: console.warn,
    error: console.error
  };
  global.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).startsWith('https://graph.facebook.com/')) {
      return { ok: true, status: 200 };
    }
    return { ok: formsStatus >= 200 && formsStatus < 300, status: formsStatus };
  };
  console.info = (...args) => logs.push(['info', ...args]);
  console.warn = (...args) => logs.push(['warn', ...args]);
  console.error = (...args) => logs.push(['error', ...args]);

  try {
    const response = await handler({
      httpMethod: method,
      headers: {
        origin: 'https://lakelandhealthinsurance.com',
        referer: 'https://lakelandhealthinsurance.com/get-help/?private=query',
        cookie: 'lhi_meta_audience_consent=granted',
        ...headers
      },
      body: body === undefined ? JSON.stringify(payload) : body
    });
    return { response, calls, logs };
  } finally {
    global.fetch = originalFetch;
    console.info = originalConsole.info;
    console.warn = originalConsole.warn;
    console.error = originalConsole.error;
  }
}

test('Forms acceptance mints receipt metadata, authorizes consent, and returns canonical Medicare attribution', async () => {
  const { response, calls, logs } = await invoke(getHelpPayload());
  const result = JSON.parse(response.body);

  assert.equal(response.statusCode, 200);
  assert.equal(result.ok, true);
  assert.equal(result.forms, true);
  assert.match(result.event_id, /^[0-9a-f-]{36}$/i);
  assert.match(result.form_submit_complete_event_id, /^lhi_book_[a-z0-9]+_fcomp$/);
  assert.equal(Date.parse(result.server_received_at) <= Date.parse(result.accepted_at), true);
  assert.deepEqual({
    source_page_key: result.source_page_key,
    source_page_role: result.source_page_role,
    source_cta_key: result.source_cta_key,
    content_cluster: result.content_cluster
  }, {
    source_page_key: 'best_medicare_broker_lakeland_fl',
    source_page_role: 'selection',
    source_cta_key: 'request_review_hero',
    content_cluster: 'lakeland_medicare_broker'
  });

  assert.equal(calls[0].url, 'https://lakelandhealthinsurance.com/');
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('event_id'), result.event_id);
  assert.equal(form.get('server_received_at'), result.server_received_at);
  assert.equal(form.get('source_url'), '/get-help/');
  assert.equal(form.get('source_page'), '/get-help/');
  assert.equal(form.get('source_page_role'), 'selection');
  assert.equal(form.get('content_cluster'), 'lakeland_medicare_broker');
  assert.equal(form.get('current_plan'), null);
  assert.equal(form.get('providers'), null);
  assert.equal(form.get('prescriptions'), null);
  assert.equal(form.get('coverage_end'), '2026-09-30');
  assert.equal(form.get('plan_year'), '2027');
  assert.equal(form.get('consent_recorded_at'), result.server_received_at);
  assert.equal(form.get('consent_text_version'), 'get-help-2026-09-29-v2');
  assert.equal(form.get('consent_version_source'), 'default');
  assert.equal(form.get('consent_version_mismatch'), 'false');
  assert.equal(form.get('consent_page'), '/get-help/');
  assert.equal(form.get('consent_request_state'), 'granted');
  assert.equal(form.get('consent_call_state'), 'granted');
  assert.equal(form.get('consent_sms_state'), 'granted');
  assert.equal(form.get('consent_email_state'), 'granted');
  assert.equal(form.get('consent_withdrawal_state'), 'not_withdrawn_at_submission');
  assert.equal(form.get('utm_term'), 'health insurance lakeland');
  assert.equal(form.get('gclid'), 'CurrentGclid_CaseSensitive-001');
  for (const key of ['mystery', 'fbclid', 'accepted_at']) {
    assert.equal(form.has(key), false, `${key} is not forwarded`);
  }
  assert.equal(form.toString().includes('attacker-role'), false);
  assert.equal(form.toString().includes('attacker-cluster'), false);

  assert.equal(calls.length, 2, 'Forms precedes the single Meta request');
  assert.equal(calls[1].url, 'https://graph.facebook.com/v25.0/1480756087079484/events?access_token=test-token');
  const meta = JSON.parse(calls[1].init.body);
  assert.equal(meta.data.length, 2);
  assert.equal(meta.data[0].event_name, 'Lead');
  assert.equal(meta.data[0].event_id, result.event_id);
  assert.equal(meta.data[0].event_source_url, 'https://lakelandhealthinsurance.com/get-help/');
  assert.deepEqual(meta.data[0].user_data, {});
  assert.deepEqual(Object.keys(meta.data[0]).sort(), [
    'action_source',
    'custom_data',
    'event_id',
    'event_name',
    'event_source_url',
    'event_time',
    'user_data'
  ]);
  const compactLeadId = String(result.event_id).replace(/-/g, '').slice(0, 16).toLowerCase();
  assert.equal(meta.data[1].event_name, 'form_submit_complete');
  assert.equal(meta.data[1].event_id, `lhi_book_${compactLeadId}_fcomp`);
  assert.notEqual(meta.data[1].event_id, meta.data[0].event_id);
  assert.equal(meta.data[1].event_source_url, 'https://lakelandhealthinsurance.com/get-help/');
  assert.equal('custom_data' in meta.data[1], false);
  assert.doesNotMatch(meta.data[1].event_name, /health|medicare|insurance|financial/i);
  assert.equal(
    _test.derivedCustomEventId(result.event_id, 'fcomp'),
    meta.data[1].event_id
  );
  const serializedMeta = JSON.stringify(meta);
  for (const prohibited of ['Jane Example', 'jane@example.com', '863-555-1212', '33801', 'Sensitive Clinic', 'Sensitive prescription', 'Sensitive note']) {
    assert.equal(serializedMeta.includes(prohibited), false, `Meta payload excludes ${prohibited}`);
  }

  const outcome = JSON.parse(String(logs.find((entry) => entry[0] === 'info')[1]));
  assert.equal(outcome.type, 'forms_forward_outcome_v1');
  assert.equal(outcome.event_id, result.event_id);
  const serializedLogs = JSON.stringify(logs);
  for (const secret of ['Jane Example', 'jane@example.com', 'Sensitive Clinic', 'Sensitive prescription', 'Sensitive note']) {
    assert.equal(serializedLogs.includes(secret), false, `logs exclude ${secret}`);
  }
});

test('Medicare hub attribution is canonicalized as the hub role', async () => {
  const { response } = await invoke(getHelpPayload({
    source_page_key: 'medicare',
    source_page_role: 'attacker-role',
    source_cta_key: 'start_review_hero'
  }));
  const result = JSON.parse(response.body);

  assert.equal(response.statusCode, 200);
  assert.deepEqual({
    source_page_key: result.source_page_key,
    source_page_role: result.source_page_role,
    source_cta_key: result.source_cta_key,
    content_cluster: result.content_cluster
  }, {
    source_page_key: 'medicare',
    source_page_role: 'hub',
    source_cta_key: 'start_review_hero',
    content_cluster: 'lakeland_medicare_broker'
  });
});

test('Coverage Center Medicare lane attribution is canonicalized as the hub role', async () => {
  const { response } = await invoke(getHelpPayload({
    source_page_key: 'coverage_center',
    source_page_role: 'attacker-role',
    source_cta_key: 'plan_review_medicare_lane'
  }));
  const result = JSON.parse(response.body);

  assert.equal(response.statusCode, 200);
  assert.deepEqual({
    source_page_key: result.source_page_key,
    source_page_role: result.source_page_role,
    source_cta_key: result.source_cta_key,
    content_cluster: result.content_cluster
  }, {
    source_page_key: 'coverage_center',
    source_page_role: 'hub',
    source_cta_key: 'plan_review_medicare_lane',
    content_cluster: 'lakeland_medicare_broker'
  });
});

test('direct sitelink forms record the page where consent was granted', async () => {
  const { response, calls } = await invoke(getHelpPayload({
    normalized_intent: 'not-sure',
    inquiry_type: 'Carrier comparison',
    line_of_business: 'General',
    source_url: 'https://lakelandhealthinsurance.com/carriers/?utm_source=google',
    source_page: '/carriers/',
    source_page_key: '',
    source_cta_key: ''
  }));

  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('source_url'), '/carriers/');
  assert.equal(form.get('source_page'), '/carriers/');
  assert.equal(form.get('consent_page'), '/carriers/');
  assert.equal(form.get('consent_text_version'), 'get-help-2026-07-30-v1');
  assert.equal(form.get('consent_version_source'), 'default');
  assert.equal(form.get('consent_request_state'), 'granted');
  const meta = JSON.parse(calls[1].init.body);
  assert.equal(meta.data[0].event_source_url, 'https://lakelandhealthinsurance.com/carriers/');
});

test('Medicare education-page attribution is canonicalized as the education role', async () => {
  const { response } = await invoke(getHelpPayload({
    source_page_key: 'moving_florida_medicare',
    source_page_role: 'attacker-role',
    source_cta_key: 'request_move_review'
  }));
  const result = JSON.parse(response.body);

  assert.equal(response.statusCode, 200);
  assert.deepEqual({
    source_page_key: result.source_page_key,
    source_page_role: result.source_page_role,
    source_cta_key: result.source_cta_key,
    content_cluster: result.content_cluster
  }, {
    source_page_key: 'moving_florida_medicare',
    source_page_role: 'education',
    source_cta_key: 'request_move_review',
    content_cluster: 'lakeland_medicare_broker'
  });
});

test('Medicare attribution rejects prototype-chain registry keys without throwing', () => {
  for (const hostileKey of ['constructor', 'toString', '__proto__']) {
    const hostilePage = getHelpPayload({
      source_page_key: hostileKey,
      source_cta_key: 'start_review_hero'
    });
    assert.equal(_test.canonicalizeMedicareAttribution(hostilePage), null);
    for (const field of ['source_page_key', 'source_page_role', 'source_cta_key', 'content_cluster']) {
      assert.equal(field in hostilePage, false);
    }

    const hostileCta = getHelpPayload({
      source_page_key: 'medicare',
      source_cta_key: hostileKey
    });
    assert.equal(_test.canonicalizeMedicareAttribution(hostileCta), null);
    for (const field of ['source_page_key', 'source_page_role', 'source_cta_key', 'content_cluster']) {
      assert.equal(field in hostileCta, false);
    }
  }
});

test('Forms failure does not call Meta or return accepted_at/canonical attribution', async () => {
  const { response, calls } = await invoke(getHelpPayload(), { formsStatus: 503 });
  const result = JSON.parse(response.body);

  assert.equal(response.statusCode, 502);
  assert.equal(calls.length, 1);
  assert.match(result.event_id, /^[0-9a-f-]{36}$/i);
  assert.ok(result.server_received_at);
  assert.equal('accepted_at' in result, false);
  assert.equal('source_page_key' in result, false);
  assert.equal('source_page_role' in result, false);
  assert.equal('source_cta_key' in result, false);
  assert.equal('content_cluster' in result, false);
});

test('Meta Lead preserves only strict pseudonymous browser and click identifiers', async () => {
  const validFbp = 'fb.1.1724412345678.1098115397';
  const validFbc = 'fb.1.1724412345678.IwZXh0bgNhZW0CMTEAAR2ExampleClickId';
  const valid = await invoke(getHelpPayload(), {
    headers: { cookie: `lhi_meta_audience_consent=granted; _fbp=${validFbp}; _fbc=${validFbc}` }
  });
  const validMeta = JSON.parse(valid.calls[1].init.body);
  assert.deepEqual(validMeta.data[0].user_data, { fbp: validFbp, fbc: validFbc });

  const invalid = await invoke(getHelpPayload(), {
    headers: { cookie: 'lhi_meta_audience_consent=granted; _fbp=jane%40example.com; _fbc=863-555-1212' }
  });
  assert.equal(invalid.response.statusCode, 200);
  const invalidMeta = JSON.parse(invalid.calls[1].init.body);
  assert.deepEqual(invalidMeta.data[0].user_data, {});
});

test('Meta browser identifier validation rejects duplicates and non-Meta values', () => {
  assert.equal(_test.metaBrowserIdentifier('lhi_meta_audience_consent=granted', '_fbp'), null);
  assert.equal(_test.metaBrowserIdentifier('_fbp=jane%40example.com', '_fbp'), null);
  assert.equal(_test.metaBrowserIdentifier('_fbc=863-555-1212', '_fbc'), null);
  assert.equal(
    _test.metaBrowserIdentifier('_fbp=fb.1.1724412345678.1098115397; _fbp=fb.1.1724412345678.1098115397', '_fbp'),
    null
  );
  assert.equal(
    _test.metaBrowserIdentifier('_fbp=fb.1.1724412345678.1098115397', '_fbp'),
    'fb.1.1724412345678.1098115397'
  );
});

test('Meta CAPI uses default-allow consent and honors opt-out, GPC, and DNT after Forms acceptance', async () => {
  const blocked = [
    { cookie: 'lhi_meta_audience_opt_out=1' },
    { cookie: 'lhi_meta_audience_consent=denied' },
    { cookie: 'lhi_meta_audience_consent=%E0%A4%A' },
    { cookie: 'lhi_meta_audience_consent=granted; lhi_meta_audience_consent=granted' },
    { 'sec-gpc': '1' },
    { dnt: '1' }
  ];

  for (const headers of blocked) {
    const { response, calls } = await invoke(getHelpPayload(), { headers });
    const result = JSON.parse(response.body);
    assert.equal(response.statusCode, 200);
    assert.equal(result.forms, true);
    assert.equal(result.capi, false);
    assert.match(result.capi_error, /CAPI skipped:/);
    assert.equal(calls.length, 1, 'only the Forms forward runs');
  }

  const allowed = await invoke(getHelpPayload(), { headers: { cookie: '' } });
  const allowedResult = JSON.parse(allowed.response.body);
  assert.equal(allowedResult.forms, true);
  assert.equal(allowedResult.capi, true);
  assert.equal(allowed.calls.length, 2);
});

test('site lead forms send Lead + form_submit_complete on all paths while scrubbing event_source_url to origin on non-eligible paths', async () => {
  const startedAt = Date.now() - 2_000;
  const payload = {
    'form-name': 'site-medicare-lead',
    started_at: String(startedAt),
    human_check: Buffer.from(`${startedAt}:lakeland-human`).toString('base64'),
    full_name: 'Jane Example',
    phone: '863-555-1212',
    email: 'jane@example.com',
    zip_code: '33801',
    source_url: 'https://lakelandhealthinsurance.com/blog/orlando-health-watson-clinic-2027-plan.html',
    source_page: '/blog/orlando-health-watson-clinic-2027-plan.html',
    consent_request: 'yes',
    consent_call: 'yes',
    consent_sms: 'yes',
    consent_email: 'yes',
    consent_text_version: 'site-medicare-2026-10-v1'
  };
  const { response, calls } = await invoke(payload, {
    headers: {
      cookie: '',
      referer: 'https://lakelandhealthinsurance.com/blog/orlando-health-watson-clinic-2027-plan.html'
    }
  });
  const result = JSON.parse(response.body);
  assert.equal(response.statusCode, 200);
  assert.equal(result.capi, true);
  assert.match(result.form_submit_complete_event_id, /^lhi_book_[a-z0-9]+_fcomp$/);
  assert.equal(calls.length, 2);
  const meta = JSON.parse(calls[1].init.body);
  assert.equal(meta.data.length, 2);
  assert.equal(meta.data[0].event_name, 'Lead');
  assert.equal(meta.data[0].event_source_url, 'https://lakelandhealthinsurance.com/blog/orlando-health-watson-clinic-2027-plan.html');
  assert.deepEqual(meta.data[0].custom_data, {
    content_name: 'first_party_lead',
    currency: 'USD',
    value: 0
  });
  assert.equal(meta.data[1].event_name, 'form_submit_complete');
  assert.equal('custom_data' in meta.data[1], false);
  assert.equal(meta.data[1].user_data.client_ip_address, undefined);

  const nonEligiblePayload = {
    ...payload,
    'form-name': 'site-aca-lead',
    source_url: 'https://lakelandhealthinsurance.com/losing-medicaid-florida/',
    source_page: '/losing-medicaid-florida/',
    consent_text_version: 'site-aca-2026-10-v1'
  };
  const nonEligible = await invoke(nonEligiblePayload, {
    headers: {
      cookie: '',
      referer: 'https://lakelandhealthinsurance.com/losing-medicaid-florida/'
    }
  });
  const nonEligibleMeta = JSON.parse(nonEligible.calls[1].init.body);
  assert.equal(nonEligibleMeta.data.length, 2);
  assert.equal(nonEligibleMeta.data[0].event_name, 'Lead');
  assert.equal(nonEligibleMeta.data[0].event_source_url, 'https://lakelandhealthinsurance.com/');
  assert.deepEqual(nonEligibleMeta.data[0].custom_data, {
    content_name: 'first_party_lead',
    currency: 'USD',
    value: 0
  });
  assert.equal(nonEligibleMeta.data[1].event_name, 'form_submit_complete');
  assert.equal(nonEligibleMeta.data[1].event_source_url, 'https://lakelandhealthinsurance.com/');

  const nonEligibleGetHelp = await invoke(getHelpPayload({
    source_url: 'https://lakelandhealthinsurance.com/losing-medicaid-florida/',
    source_page: '/losing-medicaid-florida/'
  }), {
    headers: {
      cookie: '',
      referer: 'https://lakelandhealthinsurance.com/losing-medicaid-florida/'
    }
  });
  const nonEligibleGetHelpMeta = JSON.parse(nonEligibleGetHelp.calls[1].init.body);
  assert.equal(nonEligibleGetHelpMeta.data[0].event_source_url, 'https://lakelandhealthinsurance.com/');
  assert.equal(nonEligibleGetHelpMeta.data[1].event_source_url, 'https://lakelandhealthinsurance.com/');

  assert.equal(_test.isProductionContext({ LHI_SITE_ENV: 'production' }), true);
  assert.equal(_test.isProductionContext({ LHI_SITE_ENV: 'production', CONTEXT: '' }), true);
  assert.equal(_test.isProductionContext({ LHI_SITE_ENV: 'production', CONTEXT: 'production' }), true);
  assert.equal(_test.isProductionContext({ LHI_SITE_ENV: 'production', CONTEXT: 'deploy-preview' }), false);
  assert.equal(_test.isProductionContext({ LHI_SITE_ENV: 'production', CONTEXT: 'branch-deploy' }), false);
  assert.equal(_test.isProductionContext({ LHI_SITE_ENV: 'preview', CONTEXT: 'production' }), false);
  assert.equal(_test.isProductionContext({ CONTEXT: 'production' }), false);
});

test('server consent cookie parser distinguishes absence, malformed, duplicate, and approved state', () => {
  assert.deepEqual(_test.readCookieState('', 'lhi_meta_audience_consent'), { state: 'absent' });
  assert.deepEqual(_test.readCookieState('lhi_meta_audience_consent=%E0%A4%A', 'lhi_meta_audience_consent'), { state: 'invalid' });
  assert.deepEqual(
    _test.readCookieState('lhi_meta_audience_consent=granted; lhi_meta_audience_consent=granted', 'lhi_meta_audience_consent'),
    { state: 'invalid' }
  );
  assert.deepEqual(
    _test.readCookieState('lhi_meta_audience_consent=granted', 'lhi_meta_audience_consent'),
    { state: 'value', value: 'granted' }
  );
});

test('accepted requests receive unique server-minted opaque event IDs', async () => {
  const first = JSON.parse((await invoke(getHelpPayload())).response.body);
  const second = JSON.parse((await invoke(getHelpPayload())).response.body);
  assert.match(first.event_id, /^[0-9a-f-]{36}$/i);
  assert.match(second.event_id, /^[0-9a-f-]{36}$/i);
  assert.notEqual(first.event_id, second.event_id);
});

test('allowlisted get-help v2 consent_text_version is recorded as client-sourced', async () => {
  const { response, calls } = await invoke(getHelpPayload({
    consent_text_version: 'get-help-2026-09-29-v2'
  }));
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('consent_text_version'), 'get-help-2026-09-29-v2');
  assert.equal(form.get('consent_version_source'), 'client');
  assert.equal(form.get('consent_version_mismatch'), 'false');
});

test('allowlisted legacy get-help v1 consent_text_version is recorded as client-sourced', async () => {
  const { response, calls } = await invoke(getHelpPayload({
    consent_text_version: 'get-help-2026-07-30-v1'
  }));
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('consent_text_version'), 'get-help-2026-07-30-v1');
  assert.equal(form.get('consent_version_source'), 'client');
  assert.equal(form.get('consent_version_mismatch'), 'true');
});

test('allowlisted version that is not the consent_page default is kept with a mismatch flag', async () => {
  const { response, calls } = await invoke(getHelpPayload({
    consent_text_version: 'get-help-2026-09-29-v2',
    source_url: 'https://lakelandhealthinsurance.com/carriers/',
    source_page: '/carriers/'
  }));
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('consent_text_version'), 'get-help-2026-09-29-v2');
  assert.equal(form.get('consent_version_source'), 'client');
  assert.equal(form.get('consent_version_mismatch'), 'true');
  assert.equal(form.get('consent_page'), '/carriers/');
});

test('unknown consent_text_version is rejected and replaced with the get-help page default', async () => {
  const { response, calls } = await invoke(getHelpPayload({
    consent_text_version: 'attacker-version'
  }));
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('consent_text_version'), 'get-help-2026-09-29-v2');
  assert.equal(form.get('consent_version_source'), 'default');
  assert.equal(form.get('consent_version_mismatch'), 'false');
  assert.equal(form.toString().includes('attacker-version'), false);
});

test('missing consent_text_version falls back to the get-help page default', async () => {
  const payload = getHelpPayload();
  delete payload.consent_text_version;
  const { response, calls } = await invoke(payload);
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('consent_text_version'), 'get-help-2026-09-29-v2');
  assert.equal(form.get('consent_version_source'), 'default');
  assert.equal(form.get('consent_version_mismatch'), 'false');
});

test('get-help consent_page follows submitted consent_page when referer points elsewhere', async () => {
  const payload = getHelpPayload({
    consent_page: '/medicare-2027-check/',
    source_page: '/medicare-2027-check/',
    source_page_key: 'medicare-2027-check',
    source_cta_key: 'start_review_hero',
    consent_text_version: 'get-help-2026-09-29-v2'
  });
  delete payload.source_url;
  const { response, calls } = await invoke(payload, {
    headers: {
      origin: 'https://lakelandhealthinsurance.com',
      referer: 'https://lakelandhealthinsurance.com/get-help/?private=query',
      cookie: 'lhi_meta_audience_consent=granted'
    }
  });
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('consent_page'), '/medicare-2027-check/');
  assert.equal(form.get('consent_text_version'), 'get-help-2026-09-29-v2');
  assert.equal(form.get('consent_version_source'), 'client');
  assert.equal(form.get('consent_version_mismatch'), 'false');
  assert.equal(form.get('source_page_key'), 'medicare-2027-check');
  assert.equal(form.get('source_page_role'), 'campaign');
});

test('resolveConsentPagePath prefers payload consent_page over referer', () => {
  assert.equal(
    _test.resolveConsentPagePath(
      { consent_page: '/medicare-2027-check/', source_page: '/medicare-2027-check/' },
      { referer: 'https://lakelandhealthinsurance.com/get-help/' }
    ),
    '/medicare-2027-check/'
  );
  assert.equal(
    _test.defaultGetHelpConsentTextVersion('/medicare-2027-check/'),
    'get-help-2026-09-29-v2'
  );
});

test('missing sitelink consent_text_version falls back to the v1 label that form renders', async () => {
  const payload = getHelpPayload({
    normalized_intent: 'not-sure',
    inquiry_type: 'Carrier comparison',
    line_of_business: 'General',
    source_url: 'https://lakelandhealthinsurance.com/carriers/',
    source_page: '/carriers/',
    consent_page: '/carriers/'
  });
  delete payload.consent_text_version;
  const { response, calls } = await invoke(payload);
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('consent_text_version'), 'get-help-2026-07-30-v1');
  assert.equal(form.get('consent_version_source'), 'default');
  assert.equal(form.get('consent_version_mismatch'), 'false');
  assert.equal(form.get('consent_page'), '/carriers/');
});

test('resolveConsentPagePath ignores source_page without consent_page or referer match', () => {
  assert.equal(
    _test.resolveConsentPagePath(
      { source_page: '/medicare-2027-check/', consent_page: '' },
      { referer: 'https://lakelandhealthinsurance.com/carriers/' }
    ),
    '/carriers/'
  );
  assert.equal(
    _test.resolveConsentPagePath(
      { source_page: '/medicare-2027-check/', consent_page: '', source_page_key: 'site-medicare-lead' },
      { referer: 'https://lakelandhealthinsurance.com/' }
    ),
    '/'
  );
});

test('client-supplied consent_version_source is ignored and rewritten by the server', async () => {
  const { response, calls } = await invoke(getHelpPayload({
    consent_text_version: 'get-help-2026-09-29-v2',
    consent_version_source: 'client'
  }));
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('consent_text_version'), 'get-help-2026-09-29-v2');
  assert.equal(form.get('consent_version_source'), 'client');

  const unknown = await invoke(getHelpPayload({
    consent_text_version: 'not-a-real-version',
    consent_version_source: 'client'
  }));
  const unknownForm = new URLSearchParams(unknown.calls[0].init.body);
  assert.equal(unknownForm.get('consent_text_version'), 'get-help-2026-09-29-v2');
  assert.equal(unknownForm.get('consent_version_source'), 'default');
});

test('consent version resolver accepts only the explicit allowlist', () => {
  assert.deepEqual(
    _test.resolveConsentTextVersion('get-help-2026-09-29-v2', 'get-help', '/get-help/'),
    { version: 'get-help-2026-09-29-v2', source: 'client', mismatch: false }
  );
  assert.deepEqual(
    _test.resolveConsentTextVersion('get-help-2026-07-30-v1', 'get-help', '/get-help/'),
    { version: 'get-help-2026-07-30-v1', source: 'client', mismatch: true }
  );
  assert.deepEqual(
    _test.resolveConsentTextVersion('get-help-2026-09-29-v2', 'get-help', '/carriers/'),
    { version: 'get-help-2026-09-29-v2', source: 'client', mismatch: true }
  );
  assert.deepEqual(
    _test.resolveConsentTextVersion('attacker-version', 'get-help', '/get-help/'),
    { version: 'get-help-2026-09-29-v2', source: 'default', mismatch: false }
  );
  assert.deepEqual(
    _test.resolveConsentTextVersion('', 'get-help', '/get-help/'),
    { version: 'get-help-2026-09-29-v2', source: 'default', mismatch: false }
  );
  assert.deepEqual(
    _test.resolveConsentTextVersion(undefined, 'get-help', '/carriers/'),
    { version: 'get-help-2026-07-30-v1', source: 'default', mismatch: false }
  );
  assert.deepEqual(
    _test.resolveConsentTextVersion('lp-aca-2026-09-29-v2', 'lp-aca-lead', '/lp/aca/'),
    { version: 'lp-aca-2026-09-29-v2', source: 'client', mismatch: false }
  );
  assert.deepEqual(
    _test.resolveConsentTextVersion('lp-aca-2026-09-29-v1', 'lp-aca-lead', '/lp/aca/'),
    { version: 'lp-aca-2026-09-29-v1', source: 'client', mismatch: true }
  );
  assert.deepEqual(
    _test.resolveConsentTextVersion('get-help-2026-09-29-v2', 'tampa-health-insurance', '/tampa-health-insurance/'),
    { version: 'none', source: 'none', mismatch: false }
  );
  assert.deepEqual(_test.ALLOWED_CONSENT_TEXT_VERSIONS, [
    'get-help-2026-07-30-v1',
    'get-help-2026-09-29-v2',
    'lp-aca-2026-09-29-v1',
    'lp-aca-2026-09-29-v2',
    'lp-medicare-2026-09-29-v1',
    'lp-medicare-2026-09-29-v2',
    'lp-gap-2026-09-29-v1',
    'lp-gap-2026-09-29-v2',
    'site-medicare-2026-10-v1',
    'site-aca-2026-10-v1',
    'homepage-newsletter-2026-10-07-v1',
    'newsletter-signup-2026-10-07-v1'
  ]);
});

function cityPayload(overrides = {}) {
  return {
    'form-name': 'tampa-health-insurance',
    full_name: 'Jane Example',
    phone_number: '863-555-1212',
    zip_code: '33801',
    coverage_type: 'ACA / Marketplace',
    source_page: '/tampa-health-insurance/',
    source_url: 'https://lakelandhealthinsurance.com/tampa-health-insurance/',
    consent_text_version: 'get-help-2026-09-29-v2',
    consent_sms: 'yes',
    ...spamGuardFields(),
    ...overrides
  };
}

function lpPayload(formName, version, overrides = {}) {
  return {
    'form-name': formName,
    full_name: 'Jane Example',
    phone: '863-555-1212',
    zip_code: '33801',
    coverage_status: 'individual_marketplace',
    consent: 'on',
    source_page: formName === 'lp-aca-lead' ? '/lp/aca/' : formName === 'lp-medicare-lead' ? '/lp/medicare/' : '/lp/gap/',
    source_url: `https://lakelandhealthinsurance.com${formName === 'lp-aca-lead' ? '/lp/aca/' : formName === 'lp-medicare-lead' ? '/lp/medicare/' : '/lp/gap/'}`,
    consent_text_version: version,
    ...spamGuardFields(),
    ...overrides
  };
}

test('lp lead forms persist allowlisted consent_text_version and source', async () => {
  const { response, calls } = await invoke(lpPayload('lp-aca-lead', 'lp-aca-2026-09-29-v2'));
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('form-name'), 'lp-aca-lead');
  assert.equal(form.get('consent_text_version'), 'lp-aca-2026-09-29-v2');
  assert.equal(form.get('consent_version_source'), 'client');
  assert.equal(form.get('consent_version_mismatch'), 'false');
  assert.equal(form.get('consent_page'), '/lp/aca/');
});

test('legacy lp v1 client values are accepted with a mismatch flag', async () => {
  const { response, calls } = await invoke(lpPayload('lp-aca-lead', 'lp-aca-2026-09-29-v1'));
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('consent_text_version'), 'lp-aca-2026-09-29-v1');
  assert.equal(form.get('consent_version_source'), 'client');
  assert.equal(form.get('consent_version_mismatch'), 'true');
});

test('unknown lp consent_text_version falls back to the form default', async () => {
  const { response, calls } = await invoke(lpPayload('lp-medicare-lead', 'attacker-version'));
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('consent_text_version'), 'lp-medicare-2026-09-29-v2');
  assert.equal(form.get('consent_version_source'), 'default');
  assert.equal(form.get('consent_version_mismatch'), 'false');
});

const LP_CONSENT_CASES = [
  ['lp-aca-lead', 'lp-aca-2026-09-29-v2', '/lp/aca/', false],
  ['lp-medicare-lead', 'lp-medicare-2026-09-29-v2', '/lp/medicare/', false],
  ['lp-gap-lead', 'lp-gap-2026-09-29-v2', '/lp/gap/', true]
];

for (const [formName, version, page, includeEmail] of LP_CONSENT_CASES) {
  test(`${formName} checked consent records granted SMS and call fields`, async () => {
    const consentValue = formName === 'lp-medicare-lead' ? 'yes' : 'on';
    const { response, calls } = await invoke(lpPayload(formName, version, { consent: consentValue }));
    const result = JSON.parse(response.body);
    assert.equal(response.statusCode, 200);
    assert.equal(result.ok, true);
    assert.equal(calls[0].url, 'https://lakelandhealthinsurance.com/');
    const form = new URLSearchParams(calls[0].init.body);
    assert.equal(form.get('form-name'), formName);
    assert.equal(form.get('consent_sms'), 'yes');
    assert.equal(form.get('consent_call'), 'yes');
    assert.equal(form.get('consent_sms_state'), 'granted');
    assert.equal(form.get('consent_call_state'), 'granted');
    assert.equal(form.get('consent_recorded_at'), result.server_received_at);
    assert.equal(form.get('consent_text_version'), version);
    assert.equal(form.get('consent_version_source'), 'client');
    assert.equal(form.get('consent_page'), page);
    if (includeEmail) {
      assert.equal(form.get('consent_email'), 'yes');
      assert.equal(form.get('consent_email_state'), 'granted');
    } else {
      assert.equal(form.get('consent_email'), null);
      assert.equal(form.get('consent_email_state'), null);
    }
  });

  test(`${formName} unchecked consent stores the lead without granting SMS`, async () => {
    const payload = lpPayload(formName, version);
    delete payload.consent;
    payload.consent_sms = 'yes';
    const { response, calls } = await invoke(payload);
    const result = JSON.parse(response.body);
    assert.equal(response.statusCode, 200);
    assert.equal(result.ok, true);
    assert.equal(calls[0].url, 'https://lakelandhealthinsurance.com/');
    const form = new URLSearchParams(calls[0].init.body);
    assert.equal(form.get('form-name'), formName);
    assert.equal(form.get('consent_sms'), 'no');
    assert.equal(form.get('consent_call'), 'no');
    assert.equal(form.get('consent_sms_state'), 'not_granted');
    assert.equal(form.get('consent_call_state'), 'not_granted');
    assert.equal(form.get('consent_recorded_at'), result.server_received_at);
    assert.equal(form.get('consent_text_version'), version);
    assert.equal(form.get('consent_version_source'), 'server');
    assert.equal(form.get('consent_version_mismatch'), 'false');
    assert.equal(form.get('consent_page'), page);
    assert.notEqual(form.get('consent_sms'), 'yes');
    if (includeEmail) {
      assert.equal(form.get('consent_email'), 'no');
      assert.equal(form.get('consent_email_state'), 'not_granted');
    } else {
      assert.equal(form.get('consent_email'), null);
    }
  });
}

test('unchecked lp lead with a v1 client version still records the live v2 text', async () => {
  const payload = lpPayload('lp-aca-lead', 'lp-aca-2026-09-29-v1');
  delete payload.consent;
  const { response, calls } = await invoke(payload);
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('consent_sms'), 'no');
  assert.equal(form.get('consent_text_version'), 'lp-aca-2026-09-29-v2');
  assert.equal(form.get('consent_version_source'), 'server');
});

test('city health-insurance leads store no-SMS and none consent versions', async () => {
  const { response, calls } = await invoke(cityPayload());
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('form-name'), 'tampa-health-insurance');
  assert.equal(form.get('consent_sms'), 'no');
  assert.equal(form.get('consent_text_version'), 'none');
  assert.equal(form.get('consent_version_source'), 'none');
  assert.equal(form.get('consent_version_mismatch'), 'false');
  assert.equal(form.toString().includes('get-help-2026-09-29-v2'), false);
});

test('spam honeypot returns silent success without Forms or integrations', async () => {
  const payload = getHelpPayload({ 'bot-field': 'filled-by-bot' });
  const { response, calls, logs } = await invoke(payload);

  assert.equal(response.statusCode, 200);
  const body = JSON.parse(response.body);
  assert.equal(body.ok, true);
  assert.equal(body.silent_spam_drop, true);
  assert.equal(body.forms, false);
  assert.match(body.event_id, /^[0-9a-f-]{36}$/i);
  assert.equal(calls.length, 0);

  const dropLog = logs.map(([level, value]) => {
    if (level !== 'info') return null;
    try {
      return JSON.parse(value);
    } catch (_) {
      return null;
    }
  }).find((entry) => entry && entry.type === 'lead_spam_drop_v1');
  assert.equal(dropLog.reason, 'honeypot_filled');
  assert.equal(dropLog.form, 'get_help');
  assert.equal(typeof dropLog.email_hash, 'string');
  assert.equal(dropLog.email_hash.length, 16);
  assert.equal(String(dropLog.email_hash).includes('@'), false);
});

test('too-fast lp submissions return 422 so the client can retry', async () => {
  const startedAt = Date.now() - 100;
  const { response, calls } = await invoke(lpPayload('lp-aca-lead', 'lp-aca-2026-09-29-v2', {
    started_at: String(startedAt),
    human_check: Buffer.from(`${startedAt}:lakeland-human`).toString('base64')
  }));

  assert.equal(response.statusCode, 422);
  const body = JSON.parse(response.body);
  assert.equal(body.ok, false);
  assert.equal(body.error, 'submitted_too_quickly');
  assert.equal(calls.length, 0);
});

test('get-help rejects missing request consent before Forms or integrations', async () => {
  const payload = getHelpPayload();
  delete payload.consent_request;
  const { response, calls } = await invoke(payload);

  assert.equal(response.statusCode, 422);
  assert.equal(JSON.parse(response.body).error, 'request consent is required');
  assert.equal(calls.length, 0);
});

test('form schemas preserve declared live fields and discard arbitrary keys', () => {
  const newsletter = _test.filterPayloadForForm({
    first_name: 'Reader',
    email: 'reader@example.com',
    interest: 'Medicare',
    mystery: 'drop'
  }, 'newsletter-signup').payload;
  assert.equal(newsletter.first_name, 'Reader');
  assert.equal(newsletter.interest, 'Medicare');
  assert.equal('mystery' in newsletter, false);

  const local = _test.filterPayloadForForm({
    full_name: 'Local Lead',
    phone_number: '8635551212',
    zip_code: '33801',
    primary_provider: 'Clinic',
    mystery: 'drop'
  }, 'winter-haven-health-insurance').payload;
  assert.equal(local.primary_provider, 'Clinic');
  assert.equal('mystery' in local, false);

  const lp = _test.filterPayloadForForm({ utm_term: 'legacy-keyword', household_size: '3' }, 'lp-aca-lead').payload;
  assert.equal(lp.utm_term, 'legacy-keyword');
  assert.equal(lp.household_size, '3');

  const campaign = _test.sanitizeCampaignAttribution({
    utm_source: 'Google',
    utm_campaign: 'cid_24123358247',
    utm_term: 'Health Insurance Lakeland',
    utm_content: 'sitelink_aca'
  });
  assert.deepEqual(campaign, {
    utm_source: 'google',
    utm_campaign: 'cid_24123358247',
    utm_term: 'health insurance lakeland',
    utm_content: 'sitelink_aca'
  });
  assert.deepEqual(_test.sanitizeCampaignAttribution({
    utm_source: 'Facebook',
    utm_medium: 'social',
    utm_campaign: 'Retiree Spouse Tips!',
    utm_content: 'post_a 🎉'
  }), {
    utm_source: 'facebook',
    utm_medium: 'social',
    utm_campaign: 'retireespousetips',
    utm_content: 'post_a'
  });
  assert.deepEqual(_test.sanitizeCampaignAttribution({
    utm_term: 'jane@example.com',
    utm_content: '863-640-3102'
  }), {});

  const clicks = _test.sanitizeCampaignAttribution({
    gclid: 'CurrentGclid_CaseSensitive-001',
    gad_campaignid: '24123358247',
    first_gclid: 'FirstGclid_CaseSensitive-002',
    gbraid: 'CurrentGbraid_CaseSensitive-003'
  });
  assert.equal(clicks.gclid, 'CurrentGclid_CaseSensitive-001');
  assert.equal(clicks.gbraid, 'CurrentGbraid_CaseSensitive-003');
  assert.equal(clicks.gad_campaignid, '24123358247');
  assert.equal(clicks.first_gclid, 'FirstGclid_CaseSensitive-002');
});

test('sanitizeCampaignAttribution keeps valid click IDs and drops only bad values', () => {
  assert.deepEqual(_test.sanitizeCampaignAttribution({}), {});

  const none = _test.sanitizeCampaignAttribution({
    gad_campaignid: '24123358247',
    utm_source: 'google'
  });
  assert.equal('gclid' in none, false);
  assert.equal('gbraid' in none, false);
  assert.equal('wbraid' in none, false);
  assert.equal(none.gad_campaignid, '24123358247');
  assert.equal(_test.selectPreferredClickId(none), null);

  const one = _test.sanitizeCampaignAttribution({
    gclid: 'CurrentGclid_CaseSensitive-001'
  });
  assert.deepEqual(one, { gclid: 'CurrentGclid_CaseSensitive-001' });
  assert.deepEqual(_test.selectPreferredClickId(one), {
    field: 'gclid',
    value: 'CurrentGclid_CaseSensitive-001'
  });

  const several = _test.sanitizeCampaignAttribution({
    gclid: 'CurrentGclid_CaseSensitive-001',
    gbraid: 'CurrentGbraid_CaseSensitive-003',
    wbraid: 'CurrentWbraid_CaseSensitive-004',
    first_gbraid: 'FirstGbraid_CaseSensitive-005',
    first_wbraid: 'FirstWbraid_CaseSensitive-006'
  });
  assert.equal(several.gclid, 'CurrentGclid_CaseSensitive-001');
  assert.equal(several.gbraid, 'CurrentGbraid_CaseSensitive-003');
  assert.equal(several.wbraid, 'CurrentWbraid_CaseSensitive-004');
  assert.equal(several.first_gbraid, 'FirstGbraid_CaseSensitive-005');
  assert.equal(several.first_wbraid, 'FirstWbraid_CaseSensitive-006');
  assert.deepEqual(_test.selectPreferredClickId(several), {
    field: 'gclid',
    value: 'CurrentGclid_CaseSensitive-001'
  });
  assert.deepEqual(_test.selectPreferredClickId({
    gbraid: 'CurrentGbraid_CaseSensitive-003',
    wbraid: 'CurrentWbraid_CaseSensitive-004'
  }), {
    field: 'gbraid',
    value: 'CurrentGbraid_CaseSensitive-003'
  });

  const malformed = _test.sanitizeCampaignAttribution({
    gclid: 'CurrentGclid_CaseSensitive-001',
    gbraid: 'not a valid id!',
    wbraid: 'jane@example.com',
    first_gclid: '863 640 3102',
    gad_campaignid: 'not-a-campaign'
  });
  assert.equal(malformed.gclid, 'CurrentGclid_CaseSensitive-001');
  assert.equal('gbraid' in malformed, false);
  assert.equal('wbraid' in malformed, false);
  assert.equal('first_gclid' in malformed, false);
  assert.equal('gad_campaignid' in malformed, false);
});

test('Forms forward keeps every valid click ID on a multi-ID get-help submission', async () => {
  const { response, calls } = await invoke(getHelpPayload({
    gclid: 'CurrentGclid_CaseSensitive-001',
    gbraid: 'CurrentGbraid_CaseSensitive-003',
    wbraid: 'CurrentWbraid_CaseSensitive-004',
    gad_campaignid: '24123358247',
    first_gclid: 'FirstGclid_CaseSensitive-002',
    first_gbraid: 'not a valid id!'
  }));
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('gclid'), 'CurrentGclid_CaseSensitive-001');
  assert.equal(form.get('gbraid'), 'CurrentGbraid_CaseSensitive-003');
  assert.equal(form.get('wbraid'), 'CurrentWbraid_CaseSensitive-004');
  assert.equal(form.get('gad_campaignid'), '24123358247');
  assert.equal(form.get('first_gclid'), 'FirstGclid_CaseSensitive-002');
  assert.equal(form.get('first_gbraid'), null);
});

test('Medicare general intake strips known plan and health-detail fields without changing other intents', () => {
  const medicare = _test.minimizeGetHelpPayload({
    'form-name': 'get-help',
    normalized_intent: 'medicare',
    current_plan: 'Sensitive plan',
    providers: 'Sensitive provider',
    prescriptions: 'Sensitive prescription',
    primary_concern: 'Enrollment timing'
  });
  assert.equal('current_plan' in medicare, false);
  assert.equal('providers' in medicare, false);
  assert.equal('prescriptions' in medicare, false);
  assert.equal(medicare.primary_concern, 'Enrollment timing');

  const providerCheck = _test.minimizeGetHelpPayload({
    'form-name': 'get-help',
    normalized_intent: 'provider-check',
    providers: 'Provider needed for follow-up'
  });
  assert.equal(providerCheck.providers, 'Provider needed for follow-up');
});

test('provider-check intake drops provider and prescription detail fields at relay', async () => {
  const { response, calls } = await invoke(getHelpPayload({
    normalized_intent: 'provider-check',
    inquiry_type: 'Provider or prescription check',
    line_of_business: 'Medicare',
    source_page_key: '',
    source_cta_key: '',
    current_plan: 'Plan type only',
    provider_name: 'Must not relay',
    provider_location: 'Must not relay',
    prescription_name: 'Must not relay',
    providers: 'General follow-up note',
    notes: 'Callback timing'
  }));
  assert.equal(response.statusCode, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('provider_name'), null);
  assert.equal(form.get('provider_location'), null);
  assert.equal(form.get('prescription_name'), null);
  assert.equal(form.get('current_plan'), 'Plan type only');
  assert.equal(form.get('providers'), 'General follow-up note');
  assert.equal(form.get('notes'), 'Callback timing');
});

test('CORS, body shape, and body size fail closed', async () => {
  const denied = await invoke(getHelpPayload(), { headers: { origin: 'https://evil.example' } });
  assert.equal(denied.response.statusCode, 403);
  assert.equal(denied.response.headers['Access-Control-Allow-Origin'], undefined);
  assert.equal(denied.calls.length, 0);

  const preflight = await invoke({}, { method: 'OPTIONS' });
  assert.equal(preflight.response.statusCode, 204);
  assert.equal(preflight.response.headers['Access-Control-Allow-Origin'], 'https://lakelandhealthinsurance.com');
  assert.notEqual(preflight.response.headers['Access-Control-Allow-Origin'], '*');

  const arrayBody = await invoke({}, { body: '[]' });
  assert.equal(arrayBody.response.statusCode, 400);
  assert.equal(arrayBody.calls.length, 0);

  const oversized = await invoke({}, { body: JSON.stringify({ value: 'x'.repeat(70 * 1024) }) });
  assert.equal(oversized.response.statusCode, 413);
  assert.equal(oversized.calls.length, 0);
});

test('source URL sanitizer keeps only same-site paths', () => {
  assert.equal(_test.sanitizeSourcePath('/get-help/?email=jane@example.com#x'), '/get-help/');
  assert.equal(_test.sanitizeSourcePath('https://www.lakelandhealthinsurance.com/lp/medicare/?gclid=secret'), '/lp/medicare/');
  assert.equal(_test.sanitizeSourcePath('https://evil.example/get-help/?email=jane@example.com'), '/');
});

test('forms_forward_outcome_v1 records timing_ms and legacy_spam_guard without PII', async () => {
  const signed = await invoke(getHelpPayload());
  assert.equal(signed.response.statusCode, 200);
  const signedOutcome = signed.logs
    .filter(([level, msg]) => level === 'info' && typeof msg === 'string' && msg.includes('forms_forward_outcome_v1'))
    .map(([, msg]) => JSON.parse(msg))[0];
  assert.ok(signedOutcome, 'forms_forward_outcome_v1 logged');
  assert.equal(signedOutcome.legacy_spam_guard, false);
  assert.equal(typeof signedOutcome.timing_ms?.forms, 'number');
  assert.equal(typeof signedOutcome.timing_ms?.meta_capi, 'number');
  assert.equal(typeof signedOutcome.timing_ms?.ads_capi, 'number');
  assert.equal(typeof signedOutcome.timing_ms?.total, 'number');
  assert.equal(JSON.stringify(signedOutcome).includes('jane@example.com'), false);
  assert.equal(JSON.stringify(signedOutcome).includes('Jane Example'), false);

  const legacyPayload = getHelpPayload();
  delete legacyPayload.started_at;
  delete legacyPayload.human_check;
  const legacy = await invoke(legacyPayload);
  assert.equal(legacy.response.statusCode, 200);
  const legacyOutcome = legacy.logs
    .filter(([level, msg]) => level === 'info' && typeof msg === 'string' && msg.includes('forms_forward_outcome_v1'))
    .map(([, msg]) => JSON.parse(msg))[0];
  assert.equal(legacyOutcome.legacy_spam_guard, true);
});

test('startDoubleOptIn exception after Forms acceptance returns 200 with failed newsletter status', async () => {
  const prevResend = process.env.RESEND_API_KEY;
  const prevSecret = process.env.NEWSLETTER_CONFIRM_SECRET;
  const originalFetch = global.fetch;
  const originalError = console.error;
  const originalInfo = console.info;
  process.env.RESEND_API_KEY = 'test-resend-key';
  process.env.NEWSLETTER_CONFIRM_SECRET = 'test-confirm-secret-123';
  global.fetch = async (url) => {
    if (String(url).startsWith('https://api.resend.com/')) {
      throw new Error('Resend unreachable');
    }
    return { ok: true, status: 200 };
  };
  console.info = () => {};
  console.error = () => {};

  try {
    const response = await handler({
      httpMethod: 'POST',
      headers: {
        origin: 'https://lakelandhealthinsurance.com',
        referer: 'https://lakelandhealthinsurance.com/newsletter/',
        cookie: 'lhi_meta_audience_consent=granted'
      },
      body: JSON.stringify({
        'form-name': 'newsletter-signup',
        ...spamGuardFields(),
        first_name: 'Reader',
        email: 'reader@example.com',
        interest: 'Medicare',
        consent: 'on',
        consent_text_version: 'newsletter-signup-2026-10-07-v1',
        consent_page: '/newsletter/',
        source_page: '/newsletter/'
      })
    });
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers['Cache-Control'], 'no-store');
    const body = JSON.parse(response.body);
    assert.equal(body.ok, true);
    assert.equal(body.forms, true);
    assert.equal(body.newsletter_confirmation, 'failed');
    assert.equal(body.newsletter_confirmation_error, 'double_opt_in_exception');
  } finally {
    global.fetch = originalFetch;
    console.error = originalError;
    console.info = originalInfo;
    if (prevResend == null) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevResend;
    if (prevSecret == null) delete process.env.NEWSLETTER_CONFIRM_SECRET;
    else process.env.NEWSLETTER_CONFIRM_SECRET = prevSecret;
  }
});

test('Meta aid_/adid_/adset_ campaign tokens survive sanitizer while lead rate limit returns 429', async () => {
  const sanitized = _test.sanitizeCampaignAttribution({
    utm_source: 'aid_12021234567890',
    utm_campaign: 'adset_9988776655',
    utm_content: 'adid_1122334455',
    utm_medium: 'paid_social'
  });
  assert.equal(sanitized.utm_source, 'aid_12021234567890');
  assert.equal(sanitized.utm_campaign, 'adset_9988776655');
  assert.equal(sanitized.utm_content, 'adid_1122334455');

  const spamGuard = require('../netlify/functions/lib/form-spam-guard.js');
  spamGuard._test.rateLimitBuckets.clear();
  const burstHeaders = { 'x-nf-client-connection-ip': '198.51.100.222' };
  let limitedResponse = null;
  for (let i = 0; i < 10; i += 1) {
    const out = await invoke(getHelpPayload(), { headers: burstHeaders });
    if (out.response.statusCode === 429) {
      limitedResponse = out.response;
      break;
    }
  }
  assert.ok(limitedResponse, 'burst triggers HTTP 429 rather than silent_spam_drop');
  assert.equal(JSON.parse(limitedResponse.body).error, 'rate_limited');
  spamGuard._test.rateLimitBuckets.clear();
});

test('get-help lead with no reachable phone or email is rejected before Forms or CAPI', async () => {
  const cases = [
    { phone: '', email: '' },
    { phone: '   ', email: '   ', consent_call: 'yes', consent_sms: 'yes', consent_email: 'yes' },
    { phone: '555', email: 'not-an-email' },
    { phone: '863-555-1212', email: '', consent_call: '', consent_sms: '', consent_email: '' }
  ];
  for (const overrides of cases) {
    const { response, calls } = await invoke(getHelpPayload(overrides));
    assert.equal(response.statusCode, 422);
    assert.equal(JSON.parse(response.body).error, 'contact_required');
    assert.equal(calls.length, 0);
  }
});

test('get-help lead with one authorized, reachable channel is still accepted', async () => {
  const { response } = await invoke(getHelpPayload({
    phone: '',
    email: 'jane@example.com',
    consent_call: '',
    consent_sms: '',
    consent_email: 'yes',
    preferred_contact_method: 'Email'
  }));
  assert.equal(response.statusCode, 200);
  assert.equal(JSON.parse(response.body).forms, true);
});
