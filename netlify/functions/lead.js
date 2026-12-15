// Netlify Function: /api/lead
// 1. Mints server-side receipt metadata before any downstream action
// 2. Forwards the submission to Netlify Forms as the acceptance boundary
// 3. Fires conversion/audience integrations only after Forms accepts the request
// 4. Returns acceptance metadata and canonical, non-identifying attribution

const crypto = require('crypto');
const { sendAdsLead } = require('./lib/ads-capi');
const { checkNewsletterRateLimit } = require('./lib/newsletter-rate-limit');
const { normalizeEmail, startDoubleOptIn } = require('./lib/newsletter-resend');
const {
  buildSpamDropLog,
  checkPersistentLeadRateLimit,
  evaluateLeadSpam
} = require('./lib/form-spam-guard');
const {
  CLICK_ID_PRECEDENCE,
  LEAD_ATTRIBUTION_FIELDS,
  sanitizeAbVariant,
  sanitizeCampaignAttribution,
  sanitizeCampaignToken,
  sanitizeClickID,
  sanitizeClickTimestamp,
  sanitizeGoogleCampaignID,
  selectPreferredClickId
} = require('./lib/campaign-attribution');

const META_DATASET_ID = '1480756087079484';
const META_GRAPH_VERSION = 'v25.0';
const FORM_CUSTOM_EVENT = 'form_submit_complete';
const FORM_CUSTOM_SUFFIX = 'fcomp';
const CONFIGURED_META_DATASET_ID = String(process.env.META_PIXEL_ID || '').trim();
const ACCESS_TOKEN = process.env.META_CAPI_ACCESS_TOKEN;
const TEST_EVENT_CODE = process.env.META_CAPI_TEST_EVENT_CODE; // optional
function isProductionContext(env = process.env) {
  const siteEnv = String(env && env.LHI_SITE_ENV || '').trim();
  const buildContext = String(env && env.CONTEXT || '').trim();
  return siteEnv === 'production' && (!buildContext || buildContext === 'production');
}

// Netlify injects CONTEXT=production|deploy-preview|branch-deploy|dev at build
// time, while Lambda runtime invocations may omit CONTEXT and rely on LHI_SITE_ENV=production.
// Only fire CAPI on confirmed production context — previews/branches must stay quiet.
const NETLIFY_CONTEXT = process.env.CONTEXT || 'unknown';
const SITE_ENV = process.env.LHI_SITE_ENV || 'unknown';
const IS_PROD_CONTEXT = (NETLIFY_CONTEXT === 'production' && SITE_ENV === 'production')
  || isProductionContext(process.env);

const PRIMARY_SITE_ORIGIN = 'https://lakelandhealthinsurance.com';
const MAX_JSON_BODY_BYTES = 64 * 1024;
const MAX_FORM_FIELD_CHARS = 8 * 1024;
const DEFAULT_LEAD_ALLOWED_ORIGINS = [
  PRIMARY_SITE_ORIGIN,
  'https://www.lakelandhealthinsurance.com',
  process.env.URL,
  process.env.DEPLOY_URL,
  process.env.DEPLOY_PRIME_URL,
  process.env.LEAD_FORMS_ORIGIN
];
const LEAD_ALLOWED_ORIGINS = new Set(
  DEFAULT_LEAD_ALLOWED_ORIGINS
    .concat(String(process.env.LEAD_ALLOWED_ORIGINS || '').split(','))
    .map(normalizeOrigin)
    .filter(Boolean)
);
const FORMS_FORWARD_ORIGIN = normalizeOrigin(
  process.env.LEAD_FORMS_ORIGIN || process.env.DEPLOY_URL || process.env.DEPLOY_PRIME_URL || process.env.URL
) || PRIMARY_SITE_ORIGIN;

const MEDICARE_CONTENT_CLUSTER = 'lakeland_medicare_broker';
const MEDICARE_SOURCE_REGISTRY = Object.freeze({
  medicare: Object.freeze({
    page_role: 'hub',
    cta_keys: new Set([
      'start_review_hero',
      'request_review_process',
      'start_review_final',
      'csnp_section',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  coverage_center: Object.freeze({
    page_role: 'hub',
    cta_keys: new Set([
      'plan_review_medicare_lane'
    ])
  }),
  learning: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_medicare',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  aep_2026_polk_county_checklist: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_final',
      'star_ratings_faq',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_supplement_cost_lakeland: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  city_of_lakeland_retiree_medicare_spouse_premium: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_vs_aca_central_florida_age_65: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_nav',
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  turning_65_medicare_checklist_florida: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_nav',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  when_can_i_switch_medicare_plans_florida: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_east_polk: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_nav',
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  moving_florida_medicare: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_move_review',
      'request_related_review',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  working_past_65_medicare_lakeland_fl: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_mid',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  retiring_and_medicare_lakeland_fl: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_mid',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  best_medicare_broker_lakeland_fl: Object.freeze({
    page_role: 'selection',
    cta_keys: new Set([
      'request_review_hero',
      'start_review_criteria',
      'request_help_final',
      'broker_help_nav',
      'see_review_process',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_broker_lakeland_fl: Object.freeze({
    page_role: 'transaction',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_verification',
      'request_review_final',
      'selection_guide_nav',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  'medicare-2027-check': Object.freeze({
    page_role: 'campaign',
    cta_keys: new Set([
      'start_review_hero',
      'request_review_hero',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_2027_check: Object.freeze({
    page_role: 'campaign',
    cta_keys: new Set([
      'start_review_hero',
      'request_review_hero',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  orlando_health_watson_clinic_insurance_2026: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_mid',
      'request_review_final',
      'provider_check_alert',
      'provider_check_body',
      'provider_check_bottom',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  orlando_health_watson_clinic_2027_plan: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_mid',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  watson_clinic_humana_2027: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  baycare_medicare_advantage_plans_2027_polk: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  lakeland_regional_unitedhealthcare_2027: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  watson_clinic_insurance_network_help: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_mid',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_plan_help_lakeland: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_mid',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_advantage_lakeland_2026: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  orlando_health_polk_county_expansion_2026: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_part_b_giveback_polk_county: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_advantage_plan_ending_what_now: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_extra_help_savings_programs_polk_county: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_improvement_fund_90_rebate_florida: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_mid',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medigap_plan_g_vs_plan_n: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_part_d_lakeland_fl: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'exceptions_aep',
      'request_review_mid',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_supplement_lakeland_fl: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_mid',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  switch_to_medigap_plan_g_non_renewal: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  baycare_plus_medicare_2027: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  humana_medicare_2027: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  unitedhealthcare_medicare_2027: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_part_d_2400_cap_2027: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  snowbird_medicare_florida_multi_state_2027: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  }),
  medicare_part_d_2027_cap_drug_changes_polk_county: Object.freeze({
    page_role: 'education',
    cta_keys: new Set([
      'request_review_hero',
      'request_review_final',
      'menu_get_help',
      'header_talk_to_david',
      'footer_start_plan_review'
    ])
  })
});
const MEDICARE_ATTRIBUTION_FIELDS = [
  'source_page_key',
  'source_page_role',
  'source_cta_key',
  'content_cluster'
];
const MEDICARE_GENERAL_INTAKE_EXCLUDED_FIELDS = new Set([
  'current_plan',
  'providers',
  'prescriptions',
  'provider_name',
  'provider_location',
  'prescription_name',
  'upcoming_procedures'
]);

const NEWSLETTER_FORMS = new Set(['homepage-newsletter', 'newsletter-signup']);
// Website sales/service forms forwarded to the Vercel lead bridge.
const SITE_LEAD_FORMS = new Set(['site-medicare-lead', 'site-aca-lead']);
const META_ELIGIBLE_PATHS = new Set([
  '/',
  '/get-help/',
  '/quote/',
  '/medicare/',
  '/medicare-broker-lakeland-fl/',
  '/aca-health-insurance-lakeland-fl/',
  '/aca-health-insurance-agent-polk-county-fl/',
  '/medicare-2027-check/',
  '/aca-2027-check/',
  '/plans/',
  '/thanks.html',
  '/blog/orlando-health-watson-clinic-insurance-2026.html',
  '/blog/orlando-health-watson-clinic-2027-plan.html',
  '/blog/watson-clinic-humana-2027.html',
  '/blog/switch-to-medigap-plan-g-non-renewal.html',
  '/blog/medicare-advantage-plan-ending-what-now.html',
  '/blog/medicare-part-b-giveback-polk-county.html',
  '/blog/aca-subsidy-income-limits-florida-2027.html',
  '/local-health-insurance-answers/lakeland-regional-unitedhealthcare-2027/'
]);
const AD_SAFE_SOURCE_PATHS = new Set([
  ...META_ELIGIBLE_PATHS,
  '/carriers/'
]);

const WEBSITE_LEAD_RELAY_FORMS = new Set([
  'get-help',
  'site-medicare-lead',
  'site-aca-lead',
  'aca-lakeland-lead',
  'lp-aca-lead',
  'lp-medicare-lead',
  'lp-gap-lead',
  'subsidy-estimator-lead',
  'tampa-health-insurance',
  'winter-haven-health-insurance',
  'haines-city-health-insurance',
  'lake-alfred-health-insurance',
  'davenport-health-insurance',
  'brandon-health-insurance',
  'clearwater-health-insurance',
  'largo-health-insurance',
  'new-port-richey-health-insurance',
  'riverview-health-insurance',
  'st-petersburg-health-insurance',
  'wesley-chapel-health-insurance'
]);

const BOT_FIELDS = ['bot-field', 'website', 'company'];
const SPAM_GUARD_FIELDS = ['started_at', 'human_check'];
const GET_HELP_OPTIONAL_FIELDS = [
  'who',
  'coverage_end',
  'cobra_status',
  'cobra_premium',
  'providers',
  'prescriptions',
  'primary_concern',
  'household_size',
  'income',
  'medicare_timing',
  'referral',
  'current_plan',
  'employer_coverage',
  'student_status',
  'tax_dependency',
  'business_type',
  'coverage_type',
  'review_reason',
  'household_changes',
  'income_changes',
  'upcoming_procedures',
  'billing_issue',
  'keep_current',
  'plan_year',
  'organization',
  'contact_person',
  'affected_count',
  'coordination_method',
  'handoff_instructions',
  'service_reason',
  'effective_date',
  'notes',
  'ab_variant'
];

function formFields(...groups) {
  return new Set(groups.flat());
}

function leadFormFields(...groups) {
  return formFields(SPAM_GUARD_FIELDS, BOT_FIELDS, ...groups);
}

const FIRST_TOUCH_TRACKING_FIELDS = Object.freeze([
  'lead_medium',
  'lead_campaign',
  'landing_page',
  'referrer',
  'click_id_type',
  'lead_channel',
  'click_timestamp'
]);
const FIRST_TOUCH_WITH_SOURCE = Object.freeze(['lead_source'].concat(FIRST_TOUCH_TRACKING_FIELDS));

const LOCAL_FORM_FIELDS = [
  ...LEAD_ATTRIBUTION_FIELDS,
  ...FIRST_TOUCH_TRACKING_FIELDS,
  'full_name',
  'phone_number',
  'zip_code',
  'state',
  'coverage_state',
  'coverage_type',
  'lead_source',
  'primary_provider',
  'source_page',
  'ab_variant'
];
const LP_COMMON_FIELDS = [
  ...LEAD_ATTRIBUTION_FIELDS,
  ...FIRST_TOUCH_WITH_SOURCE,
  'full_name',
  'phone',
  'email',
  'zip_code',
  'state',
  'coverage_state',
  'best_time_to_reach',
  'coverage_status',
  'providers',
  'consent',
  'source_page',
  'consent_text_version',
  'ab_variant'
];
const FORM_FIELD_ALLOWLIST = Object.freeze({
  'homepage-newsletter': leadFormFields(['email', 'consent', 'consent_text_version', 'source_page', '_subject']),
  'newsletter-signup': leadFormFields(['first_name', 'last_name', 'email', 'phone', 'interest', 'consent', 'consent_text_version', 'source_page', '_subject']),
  'get-help': leadFormFields(LEAD_ATTRIBUTION_FIELDS, GET_HELP_OPTIONAL_FIELDS, [
    'full_name',
    'phone',
    'email',
    'zip_code',
    'state',
    'coverage_state',
    'coverage_choice',
    'inquiry_type',
    'normalized_intent',
    'line_of_business',
    'need_timing',
    'preferred_contact_method',
    'best_time_to_reach',
    'coverage_status',
    'product_interest',
    'plan_interest',
    'referral_page',
    'source_page',
    'consent_page',
    'content_name',
    'source_page_key',
    'source_cta_key',
    'started_at',
    'human_check',
    '_subject',
    'consent_request',
    'consent_call',
    'consent_sms',
    'consent_email',
    'consent_text_version',
    ...FIRST_TOUCH_WITH_SOURCE
  ]),
  'site-aca-lead': leadFormFields(LP_COMMON_FIELDS, ['source_template']),
  'site-medicare-lead': leadFormFields(LP_COMMON_FIELDS, ['source_template', 'medicare_stage', 'age_timeline']),
  'lp-aca-lead': leadFormFields(LP_COMMON_FIELDS, ['household_size']),
  'lp-medicare-lead': leadFormFields(LP_COMMON_FIELDS, ['medicare_stage', 'age_timeline']),
  'lp-gap-lead': leadFormFields(LP_COMMON_FIELDS, ['coverage_situation']),
  'aca-lakeland-lead': leadFormFields(LOCAL_FORM_FIELDS, ['income_range', 'employment_status']),
  'subsidy-estimator-lead': leadFormFields(LEAD_ATTRIBUTION_FIELDS, FIRST_TOUCH_WITH_SOURCE, [
    'first_name',
    'email',
    'phone',
    'zip_code',
    'age',
    'annual_income',
    'household_size',
    'tobacco_use',
    'benchmark_premium',
    'expected_contribution',
    'estimated_monthly_subsidy',
    'estimated_annual_savings',
    'source_page',
    '_subject',
    'ab_variant'
  ]),
  'tampa-health-insurance': leadFormFields(LOCAL_FORM_FIELDS),
  'winter-haven-health-insurance': leadFormFields(LOCAL_FORM_FIELDS),
  'haines-city-health-insurance': leadFormFields(LOCAL_FORM_FIELDS),
  'lake-alfred-health-insurance': leadFormFields(LOCAL_FORM_FIELDS),
  'davenport-health-insurance': leadFormFields(LOCAL_FORM_FIELDS),
  'brandon-health-insurance': leadFormFields(LOCAL_FORM_FIELDS),
  'clearwater-health-insurance': leadFormFields(LOCAL_FORM_FIELDS),
  'largo-health-insurance': leadFormFields(LOCAL_FORM_FIELDS),
  'new-port-richey-health-insurance': leadFormFields(LOCAL_FORM_FIELDS),
  'riverview-health-insurance': leadFormFields(LOCAL_FORM_FIELDS),
  'st-petersburg-health-insurance': leadFormFields(LOCAL_FORM_FIELDS),
  'wesley-chapel-health-insurance': leadFormFields(LOCAL_FORM_FIELDS)
});

function readCookieState(cookieHeader, name, maxValueLength = 128) {
  if (!cookieHeader) return { state: 'absent' };
  if (typeof cookieHeader !== 'string' || cookieHeader.length > 8192) return { state: 'invalid' };

  const prefix = `${name}=`;
  const matches = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(prefix))
    .map((part) => part.slice(prefix.length));

  if (!matches.length) return { state: 'absent' };
  if (matches.length !== 1 || !matches[0] || matches[0].length > maxValueLength) return { state: 'invalid' };
  try {
    const value = decodeURIComponent(matches[0]);
    if (!value || /[\u0000-\u001f\u007f]/.test(value)) return { state: 'invalid' };
    return { state: 'value', value };
  } catch (_) {
    return { state: 'invalid' };
  }
}

function metaBrowserIdentifier(cookieHeader, name) {
  const maxLength = name === '_fbc' ? 560 : 96;
  const state = readCookieState(cookieHeader, name, maxLength);
  if (state.state !== 'value') return null;

  if (name === '_fbp') {
    return /^fb\.[12]\.\d{10,16}\.\d{5,32}$/.test(state.value) ? state.value : null;
  }
  if (name === '_fbc') {
    return /^fb\.[12]\.\d{10,16}\.[A-Za-z0-9._~-]{20,512}$/.test(state.value) ? state.value : null;
  }
  return null;
}

function metaMeasurementBlocked(headers, cookieHeader) {
  const gpc = String(headerValue(headers, 'sec-gpc') || '').trim();
  const dnt = String(headerValue(headers, 'dnt') || '').trim().toLowerCase();
  if (gpc && gpc !== '0') return 'global-privacy-control';
  if (dnt && dnt !== '0' && dnt !== 'unspecified') return 'browser-opt-out-signal';

  const legacyOptOut = readCookieState(cookieHeader, 'lhi_meta_audience_opt_out');
  if (legacyOptOut.state === 'invalid' || legacyOptOut.state === 'value') return 'visitor-declined';

  const consent = readCookieState(cookieHeader, 'lhi_meta_audience_consent');
  if (consent.state === 'invalid') return 'preference-state-uncertain';
  if (consent.state === 'value' && consent.value === 'denied') return 'visitor-declined';
  return null;
}

function metaMeasurementAllowed(headers, cookieHeader) {
  return !metaMeasurementBlocked(headers, cookieHeader);
}

function clientIpFromHeaders(headers) {
  const forwarded = String(headerValue(headers, 'x-forwarded-for') || '').split(',')[0].trim();
  const direct = String(
    headerValue(headers, 'x-nf-client-connection-ip') || headerValue(headers, 'client-ip') || ''
  ).trim();
  const ip = direct || forwarded;
  if (!ip || ip.length > 45 || !/^[\da-f.:]+$/i.test(ip)) return null;
  return ip;
}

function headerValue(headers, name) {
  if (!headers) return '';
  return headers[name] || headers[name.toLowerCase()] || headers[name.toUpperCase()] || '';
}

function normalizeOrigin(value) {
  try {
    const url = new URL(String(value || ''));
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.origin.replace(/\/+$/, '');
  } catch (_) {
    return null;
  }
}

function corsPolicy(headers) {
  const responseHeaders = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin'
  };
  const rawOrigin = String(headerValue(headers, 'origin') || '').trim();
  if (!rawOrigin) return { allowed: true, headers: responseHeaders };

  const origin = normalizeOrigin(rawOrigin);
  if (!origin || !LEAD_ALLOWED_ORIGINS.has(origin)) {
    return { allowed: false, headers: responseHeaders };
  }
  responseHeaders['Access-Control-Allow-Origin'] = origin;
  return { allowed: true, headers: responseHeaders };
}

function sanitizeSourcePath(rawUrl) {
  try {
    const url = new URL(String(rawUrl || ''), FORMS_FORWARD_ORIGIN);
    const origin = normalizeOrigin(url.origin);
    if (origin && LEAD_ALLOWED_ORIGINS.has(origin)) {
      const pathname = url.pathname || '/';
      return pathname.startsWith('/') ? pathname : `/${pathname}`;
    }
  } catch (_) {}
  return '/';
}

function eventSourceUrl(sourcePath) {
  return `${FORMS_FORWARD_ORIGIN}${sanitizeSourcePath(sourcePath)}`;
}

function derivedCustomEventId(baseId, suffix) {
  const text = String(baseId || '').trim();
  const tag = String(suffix || '').toLowerCase();
  if (!/^[a-z0-9]{4,16}$/.test(tag)) return null;
  let compact;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(text)) {
    compact = text.replace(/-/g, '').slice(0, 16).toLowerCase();
  } else {
    const match = text.match(/^lhi_book_([a-z0-9]{6,24})_[a-z0-9]{4,16}$/i);
    if (!match) return null;
    compact = match[1].toLowerCase();
  }
  return `lhi_book_${compact}_${tag}`;
}

function decodeRequestBody(event) {
  const encoded = String(event.body || '');
  const body = event.isBase64Encoded ? Buffer.from(encoded, 'base64').toString('utf8') : encoded;
  if (Buffer.byteLength(body, 'utf8') > MAX_JSON_BODY_BYTES) {
    return { ok: false, statusCode: 413, error: 'Request body too large' };
  }
  return { ok: true, body };
}

function resolveFormName(rawPayload) {
  const dashName = rawPayload['form-name'];
  const underscoreName = rawPayload.form_name;
  if (dashName != null && typeof dashName !== 'string') return null;
  if (underscoreName != null && typeof underscoreName !== 'string') return null;

  const first = String(dashName || '').trim();
  const second = String(underscoreName || '').trim();
  if (first && second && first !== second) return null;
  const formName = first || second;
  return Object.prototype.hasOwnProperty.call(FORM_FIELD_ALLOWLIST, formName) ? formName : null;
}

function filterPayloadForForm(rawPayload, formName) {
  const allowedFields = FORM_FIELD_ALLOWLIST[formName];
  if (!allowedFields) return { ok: false, error: 'Unsupported form' };

  const filtered = { 'form-name': formName };
  for (const field of allowedFields) {
    if (!Object.prototype.hasOwnProperty.call(rawPayload, field)) continue;
    const value = rawPayload[field];
    if (value == null) continue;
    if (!['string', 'number', 'boolean'].includes(typeof value)) {
      return { ok: false, error: 'Invalid form field type' };
    }
    if (typeof value === 'number' && !Number.isFinite(value)) {
      return { ok: false, error: 'Invalid form field value' };
    }
    if (String(value).length > MAX_FORM_FIELD_CHARS) {
      return { ok: false, error: 'Form field too large' };
    }
    filtered[field] = value;
  }
  return { ok: true, payload: filtered };
}

/** Shared production boundary for the Netlify submission-created relay. */
function filterLeadPayloadForRelay(rawPayload, formName) {
  if (!WEBSITE_LEAD_RELAY_FORMS.has(formName)) return { ok: false, error: 'Unsupported relay form' };
  const filtered = filterPayloadForForm(rawPayload, formName);
  if (!filtered.ok) return filtered;
  sanitizeCampaignAttribution(filtered.payload);
  sanitizeFirstTouchFields(filtered.payload);
  sanitizeAbVariantField(filtered.payload);
  return filtered;
}

function sanitizeFirstTouchFields(payload) {
  if (!payload || typeof payload !== 'object') return;
  if (Object.prototype.hasOwnProperty.call(payload, 'click_timestamp')) {
    const sanitized = sanitizeClickTimestamp(payload.click_timestamp);
    if (sanitized) payload.click_timestamp = sanitized;
    else delete payload.click_timestamp;
  }
  const clickType = String(payload.click_id_type || '').trim().toLowerCase();
  const allowedClickTypes = new Set(['none', 'gclid', 'gbraid', 'wbraid', 'fbclid']);
  if (clickType && allowedClickTypes.has(clickType)) payload.click_id_type = clickType;
  else if (Object.prototype.hasOwnProperty.call(payload, 'click_id_type')) delete payload.click_id_type;
  const channel = String(payload.lead_channel || '').trim().toLowerCase();
  const allowedChannels = new Set([
    'google_ads',
    'facebook',
    'chatgpt',
    'google_organic',
    'direct',
    'other'
  ]);
  if (channel && allowedChannels.has(channel)) payload.lead_channel = channel;
  else if (Object.prototype.hasOwnProperty.call(payload, 'lead_channel')) delete payload.lead_channel;
}

function sanitizeAbVariantField(payload) {
  if (!payload || !Object.prototype.hasOwnProperty.call(payload, 'ab_variant')) return;
  const sanitized = sanitizeAbVariant(payload.ab_variant);
  if (sanitized) payload.ab_variant = sanitized;
  else delete payload.ab_variant;
}

function canonicalizeMedicareAttribution(payload) {
  const sourcePageKey = String(payload.source_page_key || '').trim();
  const sourceCtaKey = String(payload.source_cta_key || '').trim();
  MEDICARE_ATTRIBUTION_FIELDS.forEach((field) => delete payload[field]);

  if (payload['form-name'] !== 'get-help' || payload.normalized_intent !== 'medicare') return null;
  if (!Object.prototype.hasOwnProperty.call(MEDICARE_SOURCE_REGISTRY, sourcePageKey)) return null;
  const registered = MEDICARE_SOURCE_REGISTRY[sourcePageKey];
  if (!registered.cta_keys.has(sourceCtaKey)) return null;

  const canonical = {
    source_page_key: sourcePageKey,
    source_page_role: registered.page_role,
    source_cta_key: sourceCtaKey,
    content_cluster: MEDICARE_CONTENT_CLUSTER
  };
  Object.assign(payload, canonical);
  return canonical;
}

function minimizeGetHelpPayload(payload) {
  if (payload['form-name'] !== 'get-help' || payload.normalized_intent !== 'medicare') return payload;
  const preserveProviders =
    payload.source_page_key === 'medicare-2027-check' ||
    payload.source_page_key === 'medicare_2027_check';
  MEDICARE_GENERAL_INTAKE_EXCLUDED_FIELDS.forEach((field) => {
    if (preserveProviders && field === 'providers') return;
    delete payload[field];
  });
  return payload;
}

const GET_HELP_CONSENT_TEXT_VERSION_V1 = 'get-help-2026-07-30-v1';
const GET_HELP_CONSENT_TEXT_VERSION_V2 = 'get-help-2026-09-29-v2';
const LP_ACA_CONSENT_TEXT_VERSION_V1 = 'lp-aca-2026-09-29-v1';
const LP_ACA_CONSENT_TEXT_VERSION_V2 = 'lp-aca-2026-09-29-v2';
const LP_MEDICARE_CONSENT_TEXT_VERSION_V1 = 'lp-medicare-2026-09-29-v1';
const LP_MEDICARE_CONSENT_TEXT_VERSION_V2 = 'lp-medicare-2026-09-29-v2';
const LP_GAP_CONSENT_TEXT_VERSION_V1 = 'lp-gap-2026-09-29-v1';
const LP_GAP_CONSENT_TEXT_VERSION_V2 = 'lp-gap-2026-09-29-v2';
const SITE_MEDICARE_CONSENT_TEXT_VERSION = 'site-medicare-2026-10-v1';
const SITE_ACA_CONSENT_TEXT_VERSION = 'site-aca-2026-10-v1';
const HOMEPAGE_NEWSLETTER_CONSENT_TEXT_VERSION = 'homepage-newsletter-2026-10-07-v1';
const NEWSLETTER_SIGNUP_CONSENT_TEXT_VERSION = 'newsletter-signup-2026-10-07-v1';
const NEWSLETTER_CONSENT_TEXT_VERSIONS = Object.freeze({
  'homepage-newsletter': HOMEPAGE_NEWSLETTER_CONSENT_TEXT_VERSION,
  'newsletter-signup': NEWSLETTER_SIGNUP_CONSENT_TEXT_VERSION
});
const NEWSLETTER_CONSENT_COPY = Object.freeze({
  [HOMEPAGE_NEWSLETTER_CONSENT_TEXT_VERSION]:
    'I agree to receive email newsletters from Lakeland Health Insurance with general health insurance and Medicare education tips. This is not consent to sales calls, texts, or Medicare plan marketing contact. Unsubscribe anytime.',
  [NEWSLETTER_SIGNUP_CONSENT_TEXT_VERSION]:
    'I agree to receive email newsletters from Lakeland Health Insurance with general health insurance and Medicare education tips. Optional phone is for newsletter context only, not consent to sales calls or texts. Unsubscribe anytime.'
});
const CONSENT_TEXT_VERSION_NONE = 'none';
const LP_CONSENT_TEXT_VERSIONS = Object.freeze({
  'lp-aca-lead': LP_ACA_CONSENT_TEXT_VERSION_V2,
  'lp-medicare-lead': LP_MEDICARE_CONSENT_TEXT_VERSION_V2,
  'lp-gap-lead': LP_GAP_CONSENT_TEXT_VERSION_V2,
  'site-aca-lead': SITE_ACA_CONSENT_TEXT_VERSION,
  'site-medicare-lead': SITE_MEDICARE_CONSENT_TEXT_VERSION
});
const CITY_HEALTH_INSURANCE_FORMS = Object.freeze([
  'tampa-health-insurance',
  'winter-haven-health-insurance',
  'haines-city-health-insurance',
  'lake-alfred-health-insurance',
  'davenport-health-insurance',
  'brandon-health-insurance',
  'clearwater-health-insurance',
  'largo-health-insurance',
  'new-port-richey-health-insurance',
  'riverview-health-insurance',
  'st-petersburg-health-insurance',
  'wesley-chapel-health-insurance'
]);
const CITY_HEALTH_INSURANCE_FORM_SET = new Set(CITY_HEALTH_INSURANCE_FORMS);
const ALLOWED_CONSENT_TEXT_VERSIONS = Object.freeze([
  GET_HELP_CONSENT_TEXT_VERSION_V1,
  GET_HELP_CONSENT_TEXT_VERSION_V2,
  LP_ACA_CONSENT_TEXT_VERSION_V1,
  LP_ACA_CONSENT_TEXT_VERSION_V2,
  LP_MEDICARE_CONSENT_TEXT_VERSION_V1,
  LP_MEDICARE_CONSENT_TEXT_VERSION_V2,
  LP_GAP_CONSENT_TEXT_VERSION_V1,
  LP_GAP_CONSENT_TEXT_VERSION_V2,
  SITE_MEDICARE_CONSENT_TEXT_VERSION,
  SITE_ACA_CONSENT_TEXT_VERSION,
  HOMEPAGE_NEWSLETTER_CONSENT_TEXT_VERSION,
  NEWSLETTER_SIGNUP_CONSENT_TEXT_VERSION
]);
const ALLOWED_CONSENT_TEXT_VERSION_SET = new Set(ALLOWED_CONSENT_TEXT_VERSIONS);

function isGetHelpCanonicalPage(path) {
  return path === '/get-help/' || path === '/get-help';
}

const GET_HELP_V2_CONSENT_PAGES = new Set(['/get-help/', '/get-help', '/medicare-2027-check/', '/medicare-2027-check', '/aca-2027-check/', '/aca-2027-check', '/aca-subsidy-estimator/', '/aca-subsidy-estimator']);

function isGetHelpV2ConsentPage(path) {
  const normalized = sanitizeSourcePath(path);
  return GET_HELP_V2_CONSENT_PAGES.has(normalized);
}

function resolveConsentPagePath(payload, headers, rawPayload) {
  const raw = rawPayload && typeof rawPayload === 'object' ? rawPayload : payload;
  const rawConsent = raw.consent_page ?? payload.consent_page;
  if (rawConsent != null && String(rawConsent).trim() !== '') {
    return sanitizeSourcePath(rawConsent);
  }
  const inferredRaw =
    raw.source_url ||
    payload.source_url ||
    headerValue(headers, 'referer') ||
    headerValue(headers, 'referrer') ||
    '';
  const inferred = sanitizeSourcePath(inferredRaw);
  if (inferred && inferred !== '/') return inferred;
  if (inferred === '/' && String(inferredRaw || '').trim()) return '/';
  return '/get-help/';
}

function defaultGetHelpConsentTextVersion(consentPage) {
  return isGetHelpV2ConsentPage(consentPage)
    ? GET_HELP_CONSENT_TEXT_VERSION_V2
    : GET_HELP_CONSENT_TEXT_VERSION_V1;
}

function defaultConsentTextVersion(formName, consentPage) {
  if (CITY_HEALTH_INSURANCE_FORM_SET.has(formName)) return CONSENT_TEXT_VERSION_NONE;
  if (formName === 'get-help') return defaultGetHelpConsentTextVersion(consentPage);
  if (Object.prototype.hasOwnProperty.call(LP_CONSENT_TEXT_VERSIONS, formName)) {
    return LP_CONSENT_TEXT_VERSIONS[formName];
  }
  if (Object.prototype.hasOwnProperty.call(NEWSLETTER_CONSENT_TEXT_VERSIONS, formName)) {
    return NEWSLETTER_CONSENT_TEXT_VERSIONS[formName];
  }
  return null;
}

function resolveConsentTextVersion(submitted, formName, consentPage) {
  if (CITY_HEALTH_INSURANCE_FORM_SET.has(formName)) {
    return { version: CONSENT_TEXT_VERSION_NONE, source: CONSENT_TEXT_VERSION_NONE, mismatch: false };
  }

  const defaultVersion = defaultConsentTextVersion(formName, consentPage);
  if (!defaultVersion) {
    return { version: null, source: null, mismatch: false };
  }

  const version = typeof submitted === 'string' ? submitted.trim() : '';
  if (ALLOWED_CONSENT_TEXT_VERSION_SET.has(version)) {
    return {
      version,
      source: 'client',
      mismatch: version !== defaultVersion
    };
  }
  return {
    version: defaultVersion,
    source: 'default',
    mismatch: false
  };
}

function assignResolvedConsentVersion(payload, formName, consentPage) {
  const resolved = resolveConsentTextVersion(payload.consent_text_version, formName, consentPage);
  if (!resolved.version) return resolved;
  payload.consent_text_version = resolved.version;
  payload.consent_version_source = resolved.source;
  payload.consent_version_mismatch = resolved.mismatch ? 'true' : 'false';
  return resolved;
}

function isGrantedLpConsentValue(value) {
  const normalized = String(value || '').trim().toLowerCase();
  return normalized === 'yes' || normalized === 'on';
}

function applyLpMarketingConsentRecord(payload, formName, serverReceivedAt) {
  const granted = isGrantedLpConsentValue(payload.consent);
  const includeEmail = formName === 'lp-gap-lead';
  const channelValue = granted ? 'yes' : 'no';
  const state = granted ? 'granted' : 'not_granted';

  payload.consent_sms = channelValue;
  payload.consent_call = channelValue;
  payload.consent_sms_state = state;
  payload.consent_call_state = state;
  if (includeEmail) {
    payload.consent_email = channelValue;
    payload.consent_email_state = state;
  }
  if (serverReceivedAt) payload.consent_recorded_at = serverReceivedAt;

  if (!granted) {
    payload.consent_text_version = LP_CONSENT_TEXT_VERSIONS[formName];
    payload.consent_version_source = 'server';
    payload.consent_version_mismatch = 'false';
  }
}

function applyNewsletterConsentRecord(payload, formName, consentPage, serverReceivedAt) {
  const granted = isGrantedLpConsentValue(payload.consent);
  if (!granted) return;
  const recordedPage = sanitizeSourcePath(consentPage || payload.source_page || '/');
  assignResolvedConsentVersion(payload, formName, recordedPage);
  payload.consent_page = recordedPage;
  payload.consent_email = 'yes';
  payload.consent_email_state = 'granted';
  payload.consent_sms = 'no';
  payload.consent_call = 'no';
  payload.consent_sms_state = 'not_granted';
  payload.consent_call_state = 'not_granted';
  if (serverReceivedAt) payload.consent_recorded_at = serverReceivedAt;
}

function applyNonGetHelpConsentRecord(payload, formName, consentPage, serverReceivedAt) {
  if (formName === 'get-help') return;
  const recordedPage = sanitizeSourcePath(consentPage || payload.source_page || '/');
  const resolved = assignResolvedConsentVersion(payload, formName, recordedPage);
  if (!resolved.version) return;
  payload.consent_page = recordedPage;
  if (NEWSLETTER_FORMS.has(formName)) {
    applyNewsletterConsentRecord(payload, formName, consentPage, serverReceivedAt);
    return;
  }
  if (CITY_HEALTH_INSURANCE_FORM_SET.has(formName)) {
    payload.consent_sms = 'no';
    return;
  }
  if (Object.prototype.hasOwnProperty.call(LP_CONSENT_TEXT_VERSIONS, formName)) {
    applyLpMarketingConsentRecord(payload, formName, serverReceivedAt);
  }
}

function authorizeNewsletterConsent(payload, formName) {
  if (!NEWSLETTER_FORMS.has(formName)) return { ok: true };
  if (!isGrantedLpConsentValue(payload.consent)) {
    return { ok: false, error: 'newsletter consent is required' };
  }
  if (!normalizeEmail(payload.email)) {
    return { ok: false, error: 'valid email is required' };
  }
  return { ok: true };
}

function authorizeGetHelpConsent(payload, serverReceivedAt, consentPage) {
  if (payload['form-name'] !== 'get-help') return { ok: true };
  if (payload.consent_request !== 'yes') {
    return { ok: false, error: 'request consent is required' };
  }

  // A request David cannot answer is not a lead. Require at least one
  // authorized channel with a usable phone number or email address, so a
  // submission that skipped the browser checks never reaches Forms or CAPI.
  const hasPhone = String(payload.phone || '').replace(/\D/g, '').length >= 10;
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(payload.email || '').trim());
  const channelConsent = {
    call: payload.consent_call === 'yes' && hasPhone,
    sms: payload.consent_sms === 'yes' && hasPhone,
    email: payload.consent_email === 'yes' && hasEmail
  };
  if (!channelConsent.call && !channelConsent.sms && !channelConsent.email) {
    return { ok: false, error: 'contact_required' };
  }

  ['call', 'sms', 'email'].forEach((channel) => {
    const field = `consent_${channel}`;
    if (channelConsent[channel]) payload[field] = 'yes';
    else delete payload[field];
  });
  const recordedPage = sanitizeSourcePath(consentPage || '/get-help/');
  assignResolvedConsentVersion(payload, 'get-help', recordedPage);
  Object.assign(payload, {
    consent_recorded_at: serverReceivedAt,
    consent_page: recordedPage,
    consent_request_state: 'granted',
    consent_call_state: channelConsent.call ? 'granted' : 'not_granted',
    consent_sms_state: channelConsent.sms ? 'granted' : 'not_granted',
    consent_email_state: channelConsent.email ? 'granted' : 'not_granted',
    consent_withdrawal_state: 'not_withdrawn_at_submission'
  });
  return { ok: true };
}

exports.handler = async (event) => {
  const headers = event.headers || {};
  const cors = corsPolicy(headers);
  if (!cors.allowed) {
    return { statusCode: 403, headers: cors.headers, body: 'Origin Not Allowed' };
  }
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: cors.headers, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: cors.headers, body: 'Method Not Allowed' };
  }

  const decodedBody = decodeRequestBody(event);
  if (!decodedBody.ok) {
    return {
      statusCode: decodedBody.statusCode,
      headers: { ...cors.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: decodedBody.error })
    };
  }

  let rawPayload;
  try {
    rawPayload = JSON.parse(decodedBody.body || '{}');
  } catch (_) {
    return { statusCode: 400, headers: cors.headers, body: 'Invalid JSON' };
  }

  if (!rawPayload || typeof rawPayload !== 'object' || Array.isArray(rawPayload)) {
    return {
      statusCode: 400,
      headers: { ...cors.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: 'JSON body must be an object' })
    };
  }

  const formName = resolveFormName(rawPayload);
  if (!formName) {
    return {
      statusCode: 400,
      headers: { ...cors.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: 'Unsupported or ambiguous form' })
    };
  }

  const filteredPayload = filterPayloadForForm(rawPayload, formName);
  if (!filteredPayload.ok) {
    return {
      statusCode: 400,
      headers: { ...cors.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: filteredPayload.error })
    };
  }
  const payload = sanitizeCampaignAttribution(minimizeGetHelpPayload(filteredPayload.payload));
  sanitizeFirstTouchFields(payload);
  sanitizeAbVariantField(payload);

  const eventId = crypto.randomUUID();
  const serverReceivedAt = new Date().toISOString();

  const spamEvaluation = evaluateLeadSpam(payload, formName, headers);
  if (spamEvaluation.spam) {
    console.info(JSON.stringify(buildSpamDropLog(formName, eventId, spamEvaluation, {
      netlifyContext: NETLIFY_CONTEXT
    })));
    if (spamEvaluation.reason === 'honeypot_filled') {
      return buildSilentSpamResponse(cors.headers, eventId, serverReceivedAt);
    }
    if (spamEvaluation.reason === 'rate_limited') {
      return {
        statusCode: 429,
        headers: { ...cors.headers, 'Content-Type': 'application/json', 'Retry-After': '60' },
        body: JSON.stringify({ ok: false, error: 'rate_limited' })
      };
    }
    return {
      statusCode: 422,
      headers: { ...cors.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: spamEvaluation.reason })
    };
  }
  const persistentRate = await checkPersistentLeadRateLimit(event, headers);
  if (persistentRate.limited) {
    console.info(JSON.stringify(buildSpamDropLog(formName, eventId, {
      reason: 'rate_limited',
      ipHash: persistentRate.ipHash,
      emailHash: spamEvaluation.emailHash
    }, {
      netlifyContext: NETLIFY_CONTEXT
    })));
    return {
      statusCode: 429,
      headers: { ...cors.headers, 'Content-Type': 'application/json', 'Retry-After': '60' },
      body: JSON.stringify({ ok: false, error: 'rate_limited' })
    };
  }
  const eventTime = Math.floor(Date.parse(serverReceivedAt) / 1000);
  const sourcePath = sanitizeSourcePath(
    rawPayload.source_url || headerValue(headers, 'referer') || headerValue(headers, 'referrer') || ''
  );
  const consentPagePath = resolveConsentPagePath(payload, headers, rawPayload);

  const consentCheck = authorizeGetHelpConsent(payload, serverReceivedAt, consentPagePath);
  if (!consentCheck.ok) {
    return {
      statusCode: 422,
      headers: { ...cors.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: consentCheck.error })
    };
  }
  const newsletterConsentCheck = authorizeNewsletterConsent(payload, formName);
  if (!newsletterConsentCheck.ok) {
    return {
      statusCode: 422,
      headers: { ...cors.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: newsletterConsentCheck.error })
    };
  }
  if (NEWSLETTER_FORMS.has(formName)) {
    const rate = await checkNewsletterRateLimit(event, payload.email);
    if (!rate.ok) {
      return {
        statusCode: 429,
        headers: { ...cors.headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ok: false, error: rate.error || 'rate_limited' })
      };
    }
  }
  applyNonGetHelpConsentRecord(payload, formName, consentPagePath, serverReceivedAt);

  const sourceUrl = eventSourceUrl(sourcePath);
  payload.source_url = sourcePath;
  if (payload.source_page != null) payload.source_page = sanitizeSourcePath(payload.source_page);
  if (payload.consent_page != null) payload.consent_page = sanitizeSourcePath(payload.consent_page);
  if (!['direct', 'internal', 'external'].includes(String(payload.referral_page || ''))) {
    delete payload.referral_page;
  }
  payload.event_id = eventId;
  payload.server_received_at = serverReceivedAt;
  const medicareAttribution = canonicalizeMedicareAttribution(payload);
  const isNewsletter = NEWSLETTER_FORMS.has(formName);
  const isSiteLead = SITE_LEAD_FORMS.has(formName);
  const leadPriority = classifyLead(payload, formName);
  payload.lead_priority = leadPriority.level;
  payload.lead_priority_reason = leadPriority.reason;
  const cookieHeader = headers.cookie || '';
  const fbp = metaBrowserIdentifier(cookieHeader, '_fbp');
  const fbc = metaBrowserIdentifier(cookieHeader, '_fbc');

  // Netlify Forms is the acceptance boundary. No conversion or audience
  // integration runs until this forward succeeds.
  let formsOk = false;
  let formsError = null;
  let acceptedAt = null;
  const requestStartedAt = Date.now();
  let formsMs = 0;
  let metaCapiMs = 0;
  let adsCapiMs = 0;
  const formsStartedAt = Date.now();
  try {
    if (formName) {
      const params = new URLSearchParams();
      params.set('form-name', formName);
      Object.keys(payload).forEach((k) => {
        if (k === 'form-name' || k === 'form_name' || k === 'content_name') return;
        const v = payload[k];
        if (v == null || v === '') return;
        params.set(k, String(v));
      });
      const siteUrl = `${FORMS_FORWARD_ORIGIN}/`;
      const fetchOptions = {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString()
      };
      if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
        fetchOptions.signal = AbortSignal.timeout(8000);
      }
      const res = await fetch(siteUrl, fetchOptions);
      formsOk = res.ok;
      if (formsOk) acceptedAt = new Date().toISOString();
      if (!res.ok) {
        formsError = `Forms ${res.status}`;
        console.error(formsError);
      }
    } else {
      formsError = 'no form-name in payload';
    }
  } catch (e) {
    formsError = `Forms forward exception${e && e.name ? ` (${e.name})` : ''}`;
    console.error(formsError);
  } finally {
    formsMs = Date.now() - formsStartedAt;
  }

  // Fire Meta Conversions API only after Netlify Forms accepted the request.
  const runtimeNetlifyContext = process.env.CONTEXT || 'unknown';
  const runtimeSiteEnv = process.env.LHI_SITE_ENV || 'unknown';
  const isAdSafeSourcePath = AD_SAFE_SOURCE_PATHS.has(sanitizeSourcePath(sourcePath));
  const adSafeSourceUrl = isAdSafeSourcePath ? sourceUrl : `${FORMS_FORWARD_ORIGIN}/`;
  let capiOk = false;
  let capiError = null;
  if (!formsOk) {
    capiError = 'CAPI skipped: Forms forward failed';
  } else if (isNewsletter) {
    capiError = 'CAPI skipped: newsletter subscriber is not a sales lead';
  } else if (!isProductionContext(process.env)) {
    capiError = `CAPI skipped: production context not confirmed (${runtimeNetlifyContext}/${runtimeSiteEnv})`;
  } else if (CONFIGURED_META_DATASET_ID === META_DATASET_ID && ACCESS_TOKEN) {
    const measurementBlock = metaMeasurementBlocked(headers, cookieHeader);
    if (measurementBlock) {
      capiError = `CAPI skipped: ${measurementBlock}`;
    } else {
      try {
        const userData = {};
        if (fbp) userData.fbp = fbp;
        if (fbc) userData.fbc = fbc;
        const clientIp = clientIpFromHeaders(headers);
        const userAgent = String(headerValue(headers, 'user-agent') || '').trim().slice(0, 512);
        if (clientIp) userData.client_ip_address = clientIp;
        if (userAgent) userData.client_user_agent = userAgent;

        // Leads from non-reviewed pages (clinical, hospital, oncology,
        // Medicaid, subsidy/income calculators, behavioral-health guides) must
        // not disclose the page path to third-party ad platforms. Report only
        // the site origin for those events.
        const metaSourceUrl = adSafeSourceUrl;
        const sharedEvent = {
          event_time: eventTime,
          action_source: 'website',
          event_source_url: metaSourceUrl,
          user_data: userData
        };
        const body = { data: [] };
        body.data.push({
          ...sharedEvent,
          event_name: 'Lead',
          event_id: eventId,
          custom_data: {
            content_name: 'first_party_lead',
            currency: 'USD',
            value: 0
          }
        });
        const customEventId = derivedCustomEventId(eventId, FORM_CUSTOM_SUFFIX);
        if (customEventId) {
          body.data.push({
            ...sharedEvent,
            event_name: FORM_CUSTOM_EVENT,
            event_id: customEventId
          });
        }
        if (!body.data.length) {
          capiError = 'CAPI skipped: no Meta events configured';
        } else {
          if (TEST_EVENT_CODE) body.test_event_code = TEST_EVENT_CODE;

          const url = `https://graph.facebook.com/${META_GRAPH_VERSION}/${META_DATASET_ID}/events?access_token=${encodeURIComponent(ACCESS_TOKEN)}`;
          const metaStartedAt = Date.now();
          try {
            const res = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
              ...(typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
                ? { signal: AbortSignal.timeout(5000) }
                : {})
            });
            capiOk = res.ok;
            if (!res.ok) {
              capiError = `CAPI ${res.status}`;
              console.error(capiError);
            }
          } finally {
            metaCapiMs = Date.now() - metaStartedAt;
          }
        }
      } catch (e) {
        capiError = `CAPI exception${e && e.name ? ` (${e.name})` : ''}`;
        console.error(capiError);
      }
    }
  } else {
    capiError = 'Meta dataset configuration unavailable or mismatched';
    console.warn(capiError);
  }

  let adsCapiOk = false;
  let adsCapiError = null;
  if (!formsOk) {
    adsCapiError = 'Ads CAPI skipped: Forms forward failed';
  } else if (isNewsletter) {
    adsCapiError = 'Ads CAPI skipped: newsletter subscriber is not a sales lead';
  } else if (isSiteLead) {
    adsCapiError = 'Ads CAPI skipped: site lead forms do not send PII to ad platforms';
  } else {
    const adsStartedAt = Date.now();
    try {
      const result = await sendAdsLead({
        eventId,
        headers,
        cookieHeader,
        sourceUrl: adSafeSourceUrl
      });
      adsCapiOk = result.ok;
      if (result.error) {
        adsCapiError = safeAdsError(result.error, result.skipped);
        if (!result.skipped) console.error(adsCapiError);
      }
    } catch (e) {
      adsCapiError = `Ads CAPI exception${e && e.name ? ` (${e.name})` : ''}`;
      console.error(adsCapiError);
    } finally {
      adsCapiMs = Date.now() - adsStartedAt;
    }
  }

  const responseBody = {
    event_id: eventId,
    server_received_at: serverReceivedAt,
    lead_priority: leadPriority.level,
    lead_priority_reason: leadPriority.reason,
    capi: capiOk,
    ads_capi: adsCapiOk,
    forms: formsOk,
    ...(capiError ? { capi_error: capiError } : {}),
    ...(adsCapiError ? { ads_capi_error: adsCapiError } : {}),
    ...(formsError ? { forms_error: formsError } : {})
  };
  if (formsOk) {
    responseBody.accepted_at = acceptedAt;
    if (medicareAttribution) Object.assign(responseBody, medicareAttribution);
    if (!isNewsletter) {
      const formCompleteId = derivedCustomEventId(eventId, FORM_CUSTOM_SUFFIX);
      if (formCompleteId) responseBody.form_submit_complete_event_id = formCompleteId;
    }
  }

  // PHI-free Forms-forward evidence. Netlify supplies the precise log time;
  // this record intentionally contains no payload, identity, IP, user agent,
  // location, contact, health, policy, provider, prescription, or free text.
  console.info(JSON.stringify({
    type: 'forms_forward_outcome_v1',
    event_id: eventId,
    day: new Date().toISOString().slice(0, 10),
    context: NETLIFY_CONTEXT,
    form: cleanLeadToken(formName) || 'unknown',
    outcome: formsOk ? 'accepted' : 'failed',
    legacy_spam_guard: Boolean(spamEvaluation.legacy),
    timing_ms: {
      forms: formsMs,
      meta_capi: metaCapiMs,
      ads_capi: adsCapiMs,
      total: Date.now() - requestStartedAt
    },
    components: {
      forms: formsOk,
      meta_capi: capiOk,
      ads_capi: adsCapiOk
    }
  }));

  if (!formsOk) {
    return {
      statusCode: 502,
      headers: { ...cors.headers, 'Cache-Control': 'no-store', 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: 'forms forward failed', ...responseBody })
    };
  }

  if (isNewsletter) {
    const consentVersion = String(payload.consent_text_version || NEWSLETTER_CONSENT_TEXT_VERSIONS[formName] || '');
    let doi;
    try {
      doi = await startDoubleOptIn({
        email: payload.email,
        firstName: payload.first_name,
        lastName: payload.last_name,
        interest: payload.interest,
        sourceForm: formName,
        signupPage: sourcePath,
        signupAt: serverReceivedAt,
        consentVersion,
        consentText: NEWSLETTER_CONSENT_COPY[consentVersion] || ''
      });
    } catch (e) {
      console.error(`DOI exception${e && e.name ? ` (${e.name})` : ''}`);
      doi = { ok: false, error: 'double_opt_in_exception' };
    }
    if (doi.ok) {
      responseBody.newsletter_confirmation = 'sent';
    } else if (doi.suppressed) {
      responseBody.newsletter_confirmation = 'suppressed';
    } else if (doi.skipped) {
      responseBody.newsletter_confirmation = 'skipped';
      responseBody.newsletter_confirmation_error = doi.error;
    } else {
      responseBody.newsletter_confirmation = 'failed';
      responseBody.newsletter_confirmation_error = doi.error;
    }
  }

  return {
    statusCode: 200,
    headers: { ...cors.headers, 'Cache-Control': 'no-store', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ok: true, ...responseBody })
  };
};

function buildSilentSpamResponse(headers, eventId, serverReceivedAt) {
  return {
    statusCode: 200,
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ok: true,
      silent_spam_drop: true,
      event_id: eventId,
      server_received_at: serverReceivedAt,
      accepted_at: serverReceivedAt,
      forms: false
    })
  };
}

function cleanLeadToken(value) {
  return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function hasContactPath(payload) {
  return Boolean(String(payload.phone || payload.phone_number || '').trim() && String(payload.zip || payload.zip_code || payload.postal_code || '').trim());
}

function classifyLead(payload, formName) {
  if (NEWSLETTER_FORMS.has(formName)) {
    return { level: 'subscriber', reason: 'newsletter_or_subscriber_form' };
  }

  const intent = cleanLeadToken(payload.normalized_intent || payload.inquiry_type || formName);
  const timing = cleanLeadToken(payload.need_timing || payload.coverage_situation || payload.medicare_timing || payload.age_timeline);
  const coverage = cleanLeadToken(payload.coverage_status || payload.current_plan || payload.coverage_type);
  const hasContact = hasContactPath(payload);

  if (intent === 'current_client_review' || intent === 'post_enrollment_review') {
    return { level: 'service', reason: intent };
  }

  const urgentSignals = new Set([
    'as_soon_as_possible',
    'within_30_days',
    'losing_coverage_soon',
    'currently_uninsured',
    'between_jobs',
    'already_65',
    'already_65_',
    'within_3_months'
  ]);

  const coverageSignals = new Set(['uninsured', 'cobra']);
  const intentSignals = new Set(['lost_coverage', 'coverage_gap', 'medicare']);

  if (hasContact && (urgentSignals.has(timing) || coverageSignals.has(coverage) || intentSignals.has(intent))) {
    return { level: 'high', reason: 'urgent_or_high_intent_with_contact_path' };
  }

  if (timing === 'just_researching' || timing === 'just_exploring') {
    return { level: 'research', reason: 'research_or_exploring_timing' };
  }

  if (hasContact && (intent || coverage)) {
    return { level: 'qualified', reason: 'complete_contact_with_routing_context' };
  }

  return { level: 'standard', reason: 'basic_lead_submission' };
}

function safeAdsError(error, skipped) {
  const text = String(error || '');
  if (skipped) {
    if (text.includes('non-production Netlify context')) return text;
    if (text.includes('OPENAI_ADS_PIXEL_ID or OPENAI_ADS_CAPI_KEY not set')) return text;
    return 'Ads CAPI skipped';
  }
  const status = text.match(/OpenAI Ads CAPI\s+(\d{3})/);
  return status ? `Ads CAPI ${status[1]}` : 'Ads CAPI delivery exception';
}

exports._test = {
  ALLOWED_CONSENT_TEXT_VERSIONS,
  CITY_HEALTH_INSURANCE_FORMS,
  CONSENT_TEXT_VERSION_NONE,
  GET_HELP_CONSENT_TEXT_VERSION_V1,
  GET_HELP_CONSENT_TEXT_VERSION_V2,
  LP_ACA_CONSENT_TEXT_VERSION_V1,
  LP_ACA_CONSENT_TEXT_VERSION_V2,
  LP_GAP_CONSENT_TEXT_VERSION_V1,
  LP_GAP_CONSENT_TEXT_VERSION_V2,
  LP_MEDICARE_CONSENT_TEXT_VERSION_V1,
  LP_MEDICARE_CONSENT_TEXT_VERSION_V2,
  applyNonGetHelpConsentRecord,
  authorizeGetHelpConsent,
  canonicalizeMedicareAttribution,
  corsPolicy,
  decodeRequestBody,
  derivedCustomEventId,
  defaultConsentTextVersion,
  defaultGetHelpConsentTextVersion,
  isGetHelpV2ConsentPage,
  isProductionContext,
  resolveConsentPagePath,
  filterPayloadForForm,
  metaBrowserIdentifier,
  metaMeasurementAllowed,
  metaMeasurementBlocked,
  clientIpFromHeaders,
  readCookieState,
  minimizeGetHelpPayload,
  resolveConsentTextVersion,
  resolveFormName,
  sanitizeCampaignAttribution,
  sanitizeCampaignToken,
  sanitizeClickID,
  sanitizeGoogleCampaignID,
  sanitizeSourcePath,
  selectPreferredClickId,
  CLICK_ID_PRECEDENCE,
  buildSilentSpamResponse,
  evaluateLeadSpam
};

exports.relaySchema = Object.freeze({
  allFormNames: Object.freeze(Object.keys(FORM_FIELD_ALLOWLIST)),
  formNames: Object.freeze(Array.from(WEBSITE_LEAD_RELAY_FORMS)),
  newsletterFormNames: Object.freeze(Array.from(NEWSLETTER_FORMS)),
  filterLeadPayloadForRelay
});
