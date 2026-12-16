/* Google Ads website-call replacement starts eagerly; general GTM/GA4
   analytics remain deferred until after page interactive. */
/* Google tags only fire on production host. Netlify deploy previews, branch
   deploys, and localhost are explicitly excluded to keep reporting clean. */
(function(){
  var leadFirstTouchWaiters = [];
  function flushLeadFirstTouchWaiters() {
    var waiters = leadFirstTouchWaiters.splice(0, leadFirstTouchWaiters.length);
    waiters.forEach(function (cb) {
      try { cb(); } catch (e) {}
    });
  }
  function whenLeadFirstTouchReady(cb) {
    if (typeof cb !== 'function') return;
    if (window.LHILeadFirstTouch) {
      cb();
      return;
    }
    leadFirstTouchWaiters.push(cb);
  }
  window.__LHI_whenLeadFirstTouchReady = whenLeadFirstTouchReady;

  if (!window.__LHI_TEST && !window.LHILeadFirstTouch && typeof document !== 'undefined' && document.createElement) {
    var firstTouchScript = document.createElement('script');
    firstTouchScript.src = '/js/lead-first-touch.js?v=20261030-step1-cache-bust-v1';
    firstTouchScript.async = false;
    firstTouchScript.onload = flushLeadFirstTouchWaiters;
    firstTouchScript.onerror = flushLeadFirstTouchWaiters;
    document.head.appendChild(firstTouchScript);
  } else {
    flushLeadFirstTouchWaiters();
  }
  var loaded=false;
  var funnelRequested=false;
  var websiteCallTrackingInitialized=false;
  var googleTagScriptRequested=false;
  var googleConsentDefaultSet=false;
  var cachedGoogleForwardingNumber=null;
  var lastPhoneCanonicalAt = 0;
  var BUSINESS_PHONE_E164 = '+18636403102';
  var BUSINESS_PHONE_HREF = 'tel:' + BUSINESS_PHONE_E164;
  var WEBSITE_CALL_TRACKING_E164 = BUSINESS_PHONE_E164;
  var WEBSITE_CALL_TRACKING_HREF = BUSINESS_PHONE_HREF;
  var MEDICARE_ATTRIBUTION_SCHEMA_VERSION = 'medicare-attribution.v1';
  var MEDICARE_CONTENT_CLUSTER = 'lakeland_medicare_broker';
  var MEDICARE_PAGE_REGISTRY = {
    '/medicare/': {
      page_key: 'medicare',
      page_role: 'hub',
      cta_keys: {
        start_review_hero: true,
        request_review_process: true,
        start_review_final: true,
        csnp_section: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/coverage-center/': {
      page_key: 'coverage_center',
      page_role: 'hub',
      cta_keys: {
        plan_review_medicare_lane: true
      }
    },
    '/learning/': {
      page_key: 'learning',
      page_role: 'education',
      cta_keys: {
        request_review_medicare: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/aep-2026-polk-county-checklist.html/': {
      page_key: 'aep_2026_polk_county_checklist',
      page_role: 'education',
      cta_keys: {
        request_review_final: true,
        star_ratings_faq: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/medicare-supplement-cost-lakeland.html/': {
      page_key: 'medicare_supplement_cost_lakeland',
      page_role: 'education',
      cta_keys: {
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/city-of-lakeland-retiree-medicare-spouse-premium.html/': {
      page_key: 'city_of_lakeland_retiree_medicare_spouse_premium',
      page_role: 'education',
      cta_keys: {
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/medicare-vs-aca-central-florida-age-65.html/': {
      page_key: 'medicare_vs_aca_central_florida_age_65',
      page_role: 'education',
      cta_keys: {
        request_review_nav: true,
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/turning-65-medicare-checklist-florida.html/': {
      page_key: 'turning_65_medicare_checklist_florida',
      page_role: 'education',
      cta_keys: {
        request_review_nav: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/when-can-i-switch-medicare-plans-florida.html/': {
      page_key: 'when_can_i_switch_medicare_plans_florida',
      page_role: 'education',
      cta_keys: {
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/medicare/east-polk/': {
      page_key: 'medicare_east_polk',
      page_role: 'education',
      cta_keys: {
        request_review_nav: true,
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/moving-florida-medicare/': {
      page_key: 'moving_florida_medicare',
      page_role: 'education',
      cta_keys: {
        request_move_review: true,
        request_related_review: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/working-past-65-medicare-lakeland-fl/': {
      page_key: 'working_past_65_medicare_lakeland_fl',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/retiring-and-medicare-lakeland-fl/': {
      page_key: 'retiring_and_medicare_lakeland_fl',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    /* Historical selection URL. The public path 301s to /medicare-broker-lakeland-fl/.
       Keep the page_key so inbound Get Help links still attribute. */
    '/best-medicare-broker-lakeland-fl/': {
      page_key: 'best_medicare_broker_lakeland_fl',
      page_role: 'selection',
      cta_keys: {
        request_review_hero: true,
        start_review_criteria: true,
        request_help_final: true,
        broker_help_nav: true,
        see_review_process: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/medicare-broker-lakeland-fl/': {
      page_key: 'medicare_broker_lakeland_fl',
      page_role: 'transaction',
      cta_keys: {
        request_review_hero: true,
        request_review_verification: true,
        request_review_final: true,
        selection_guide_nav: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/medicare-2027-check/': {
      page_key: 'medicare-2027-check',
      page_role: 'campaign',
      cta_keys: {
        start_review_hero: true,
        request_review_hero: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/orlando-health-watson-clinic-insurance-2026.html/': {
      page_key: 'orlando_health_watson_clinic_insurance_2026',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        provider_check_alert: true,
        provider_check_body: true,
        provider_check_bottom: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/orlando-health-watson-clinic-2027-plan.html/': {
      page_key: 'orlando_health_watson_clinic_2027_plan',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/watson-clinic-humana-2027.html/': {
      page_key: 'watson_clinic_humana_2027',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/switch-to-medigap-plan-g-non-renewal.html/': {
      page_key: 'switch_to_medigap_plan_g_non_renewal',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/baycare-medicare-advantage-plans-2027-polk-county.html/': {
      page_key: 'baycare_medicare_advantage_plans_2027_polk',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/local-health-insurance-answers/lakeland-regional-unitedhealthcare-2027/': {
      page_key: 'lakeland_regional_unitedhealthcare_2027',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/local-health-insurance-answers/watson-clinic-insurance-network-help/': {
      page_key: 'watson_clinic_insurance_network_help',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/local-health-insurance-answers/medicare-plan-help-lakeland/': {
      page_key: 'medicare_plan_help_lakeland',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/medicare-advantage-lakeland-2026.html/': {
      page_key: 'medicare_advantage_lakeland_2026',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/orlando-health-polk-county-expansion-2026.html/': {
      page_key: 'orlando_health_polk_county_expansion_2026',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/medicare-part-b-giveback-polk-county.html/': {
      page_key: 'medicare_part_b_giveback_polk_county',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/medicare-advantage-plan-ending-what-now.html/': {
      page_key: 'medicare_advantage_plan_ending_what_now',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/medicare-extra-help-savings-programs-polk-county.html/': {
      page_key: 'medicare_extra_help_savings_programs_polk_county',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/medicare-improvement-fund-90-rebate-florida.html/': {
      page_key: 'medicare_improvement_fund_90_rebate_florida',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/medigap-plan-g-vs-plan-n.html/': {
      page_key: 'medigap_plan_g_vs_plan_n',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/medicare-part-d-lakeland-fl/': {
      page_key: 'medicare_part_d_lakeland_fl',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        exceptions_aep: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/medicare-supplement-lakeland-fl/': {
      page_key: 'medicare_supplement_lakeland_fl',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/carriers/baycare-plus-medicare-2027/': {
      page_key: 'baycare_plus_medicare_2027',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/carriers/humana-medicare-2027/': {
      page_key: 'humana_medicare_2027',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/carriers/unitedhealthcare-medicare-2027/': {
      page_key: 'unitedhealthcare_medicare_2027',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/local-health-insurance-answers/medicare-part-d-2400-cap-2027/': {
      page_key: 'medicare_part_d_2400_cap_2027',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/local-health-insurance-answers/snowbird-medicare-florida-multi-state-2027/': {
      page_key: 'snowbird_medicare_florida_multi_state_2027',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    '/blog/medicare-part-d-2027-cap-drug-changes-polk-county.html/': {
      page_key: 'medicare_part_d_2027_cap_drug_changes_polk_county',
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    }
  };

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };

  var THIRD_PARTY_DEFER_TIMEOUT_MS = 3500;

  /* Shared deferral for GTM/GA4, Meta audience, chat widget, and other
     third-party scripts: first interaction OR idle, with a hard timeout. */
  function scheduleAfterInteractive(fn) {
    if (typeof fn !== 'function') return;
    var fired = false;
    function fire() {
      if (fired) return;
      fired = true;
      cleanup();
      fn();
    }
    var events = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    function cleanup() {
      events.forEach(function (ev) {
        window.removeEventListener(ev, fire, { passive: true, capture: true });
      });
    }
    events.forEach(function (ev) {
      window.addEventListener(ev, fire, { passive: true, capture: true, once: true });
    });
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(fire, { timeout: THIRD_PARTY_DEFER_TIMEOUT_MS });
    } else {
      window.setTimeout(fire, THIRD_PARTY_DEFER_TIMEOUT_MS);
    }
  }
  window.LHI_scheduleAfterInteractive = scheduleAfterInteractive;

  /* ---- Production-host gate -------------------------------------------- */
  var host = (typeof location !== 'undefined' && location.hostname || '').toLowerCase();
  var PROD_HOSTS = ['lakelandhealthinsurance.com', 'www.lakelandhealthinsurance.com'];
  var IS_PROD = PROD_HOSTS.indexOf(host) !== -1;

  /* Session-bounded QA override. ?analytics_test=1 enables Google tags for the
     current tab only; ?analytics_test=0 clears the override. Never persist the
     override across browser sessions, because that contaminates reporting. */
  var IS_ANALYTICS_DEBUG = false;
  try {
    var qsForce = /[?&]analytics_test=1\b/.test(location.search);
    var qsClear = /[?&]analytics_test=0\b/.test(location.search);
    if (qsClear) sessionStorage.removeItem('lhi_analytics_test');
    if (qsForce) sessionStorage.setItem('lhi_analytics_test', '1');
    IS_ANALYTICS_DEBUG = !qsClear && (qsForce || sessionStorage.getItem('lhi_analytics_test') === '1');
    if (IS_ANALYTICS_DEBUG) IS_PROD = true;
  } catch (e) {}
  snapshotLandingQueryEarly();

  if (window.console && console.info) {
    console.info('[LHI analytics] Google analytics gate:', IS_PROD ? 'ENABLED' : 'SKIPPED (non-prod host)');
  }

  /* Expose for other scripts (funnel.js) */
  window.__LHI_IS_PROD = IS_PROD;
  window.__LHI_ANALYTICS_DEBUG = IS_ANALYTICS_DEBUG;

  function pushDataLayerEvent(name, params) {
    window.dataLayer.push(Object.assign({ event: name }, params || {}));
  }

  function normalizePath(pathname) {
    var path = String(pathname || '/').toLowerCase().split(/[?#]/, 1)[0];
    path = path.replace(/\/index\.html$/, '/');
    if (path.charAt(0) !== '/') path = '/' + path;
    if (path !== '/' && path.charAt(path.length - 1) !== '/') path += '/';
    return path;
  }

  function hasOwn(object, key) {
    return Boolean(object) && Object.prototype.hasOwnProperty.call(object, key);
  }

  function medicarePageContext(pathname) {
    var normalized = normalizePath(pathname);
    if (!hasOwn(MEDICARE_PAGE_REGISTRY, normalized)) return null;
    var registered = MEDICARE_PAGE_REGISTRY[normalized];
    return {
      schema_version: MEDICARE_ATTRIBUTION_SCHEMA_VERSION,
      page_key: registered.page_key,
      page_role: registered.page_role,
      content_cluster: MEDICARE_CONTENT_CLUSTER,
      intent: 'medicare'
    };
  }

  function registryForPageKey(pageKey) {
    var normalizedKey = pageKey === 'medicare_2027_check' ? 'medicare-2027-check' : pageKey;
    var paths = Object.keys(MEDICARE_PAGE_REGISTRY);
    for (var i = 0; i < paths.length; i += 1) {
      var registered = MEDICARE_PAGE_REGISTRY[paths[i]];
      if (registered.page_key === normalizedKey) return registered;
    }
    return null;
  }

  var UTM_VALUE_MAX_LENGTH = 64;

  function approvedCampaignValue(value) {
    var text = String(value || '').trim().toLowerCase();
    if (!text) return null;
    // Google Ads and Meta Ads suffixes prefix platform IDs so they remain
    // distinguishable from untrusted phone-like numeric values.
    if (/^(?:cid|aid|adid|adset)_\d{8,20}$/.test(text)) {
      return text.length <= UTM_VALUE_MAX_LENGTH ? text : text.slice(0, UTM_VALUE_MAX_LENGTH);
    }
    if (/@|(?:\d[\s().-]*){7,}/.test(text)) return null;
    text = text.replace(/[^a-z0-9_-]/g, '').slice(0, UTM_VALUE_MAX_LENGTH);
    return text || null;
  }

  function approvedCampaignTerm(value) {
    var text = String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!text || text.length > 80) return null;
    if (/@|(?:\d[\s().-]*){7,}/.test(text)) return null;
    return /^[a-z0-9][a-z0-9 ._~+\-]*$/.test(text) ? text : null;
  }

  function medicareSourceContext(search) {
    var qs = new URLSearchParams(String(search || ''));
    if (String(qs.get('intent') || '').toLowerCase() !== 'medicare') return null;
    var pageKey = String(qs.get('source_page_key') || '');
    var ctaKey = String(qs.get('source_cta_key') || '');
    var registered = registryForPageKey(pageKey);
    if (!registered || !hasOwn(registered.cta_keys, ctaKey)) return null;
    return {
      schema_version: MEDICARE_ATTRIBUTION_SCHEMA_VERSION,
      source_page_key: registered.page_key,
      source_page_role: registered.page_role,
      source_cta_key: ctaKey,
      content_cluster: MEDICARE_CONTENT_CLUSTER,
      intent: 'medicare'
    };
  }

  function makeMeasurementEventId() {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        return 'lhi_measurement_' + window.crypto.randomUUID();
      }
    } catch (e) {}
    return 'lhi_measurement_' + Date.now() + '_' + Math.random().toString(36).slice(2, 12);
  }

  function ctaKeyForLink(link, context) {
    if (!link || !context) return null;
    var registered = registryForPageKey(context.page_key);
    if (!registered) return null;
    var url = safeLinkUrl(link);
    if (!url || url.origin !== window.location.origin) return null;
    var targetPath = normalizePath(url.pathname);
    var explicit = String(link.getAttribute('data-medicare-cta') || '');
    if (explicit) {
      if (!hasOwn(registered.cta_keys, explicit)) return null;
      if (targetPath === '/get-help/' || targetPath === '/best-medicare-broker-lakeland-fl/' || targetPath === '/medicare-broker-lakeland-fl/') {
        return explicit;
      }
      return null;
    }
    if (targetPath !== '/get-help/') return null;
    var implicit = null;
    if (link.closest && link.closest('.cta-group')) implicit = 'header_talk_to_david';
    else if (link.closest && link.closest('.dropdown-menu')) implicit = 'menu_get_help';
    else if (link.closest && link.closest('footer')) implicit = 'footer_start_plan_review';
    if (!implicit || !hasOwn(registered.cta_keys, implicit)) return null;
    return implicit;
  }

  function safeLinkUrl(link) {
    if (!link || !link.getAttribute) return null;
    try {
      return new URL(link.getAttribute('href') || '', window.location.href);
    } catch (e) {
      return null;
    }
  }

  function storePendingMedicareSource(context, ctaKey) {
    try {
      sessionStorage.setItem('lhi_medicare_source', JSON.stringify({
        source_page_key: context.page_key,
        source_page_role: context.page_role,
        source_cta_key: ctaKey,
        content_cluster: MEDICARE_CONTENT_CLUSTER,
        target_path: '/get-help/',
        recorded_at: Date.now()
      }));
    } catch (e) {}
  }

  function normalizeGa4UtmSource(rawSource, rawMedium) {
    var src = approvedCampaignValue(rawSource);
    var med = approvedCampaignValue(rawMedium);
    if (!src) return null;
    if (src === 'fb_ig' || src === 'fbig' || src === 'meta' || src === 'facebook_instagram') {
      return 'fb';
    }
    if ((src === 'an' || src === 'msg') && (med === 'paid_social' || med === 'paid_msg' || med === 'paid' || med === 'cpc' || med === 'ppc')) {
      return 'fb';
    }
    return src;
  }

  function normalizeGa4UtmMedium(rawMedium, rawSource) {
    var med = approvedCampaignValue(rawMedium);
    var src = approvedCampaignValue(rawSource);
    if (!med) return null;
    if (med === 'paid_msg' && (!src || src === 'fb' || src === 'facebook' || src === 'fb_ig' || src === 'fbig' || src === 'ig' || src === 'instagram' || src === 'meta' || src === 'msg' || src === 'an')) {
      return 'paid_social';
    }
    return med;
  }

  function hasMetaPaidAdClickSignal(qs) {
    if (!qs || typeof qs.get !== 'function') return false;
    var fbclid = approvedGa4ClickId(qs.get('fbclid'));
    var hasAdIdParam = Boolean(
      approvedGa4CampaignId(qs.get('hsa_ad')) ||
      approvedGa4CampaignId(qs.get('hsa_cam')) ||
      approvedGa4CampaignId(qs.get('hsa_grp')) ||
      approvedGa4CampaignId(qs.get('ad_id')) ||
      approvedGa4CampaignId(qs.get('adset_id')) ||
      approvedGa4CampaignId(qs.get('campaign_id')) ||
      approvedGa4CampaignId(qs.get('utm_id'))
    );
    if (fbclid && hasAdIdParam) return true;
    if (fbclid && /(?:PAZXh0bgNhZW0|IwZXh0bgNhZW0BMABhZGlk|BhZGlkA|YWRpZA)/.test(fbclid)) {
      return true;
    }
    return false;
  }

  function prepareMedicareGetHelpLink(link, context, ctaKey) {
    var url = safeLinkUrl(link);
    if (!url || url.origin !== window.location.origin || normalizePath(url.pathname) !== '/get-help/') return url;
    url.searchParams.set('intent', 'medicare');
    url.searchParams.set('source_page_key', context.page_key);
    url.searchParams.set('source_cta_key', ctaKey);
    var current = new URLSearchParams(landingSearch());
    var normSource = normalizeGa4UtmSource(current.get('utm_source'), current.get('utm_medium'));
    var normMedium = normalizeGa4UtmMedium(current.get('utm_medium'), current.get('utm_source'));
    if (normSource) url.searchParams.set('utm_source', normSource);
    if (normMedium) url.searchParams.set('utm_medium', normMedium);
    ['utm_campaign', 'utm_term', 'utm_content'].forEach(function (key) {
      var approved = key === 'utm_term'
        ? approvedCampaignTerm(current.get(key))
        : approvedCampaignValue(current.get(key));
      if (approved) url.searchParams.set(key, approved);
    });
    link.setAttribute('href', url.pathname + '?' + url.searchParams.toString());
    storePendingMedicareSource(context, ctaKey);
    return url;
  }

  function emitMedicareEvent(eventName, params) {
    ensureGuardedGtag();
    var payload = Object.assign({ event_id: makeMeasurementEventId() }, params || {});
    pushDataLayerEvent(eventName, payload);
    var ga4Name = eventName === 'MedicareContentView' ? 'medicare_content_view' : 'medicare_cta_click';
    try {
      window.gtag('event', ga4Name, Object.assign({
        send_to: 'G-W45RMKHXV0',
        page_location: ga4PageLocation(),
        transport_type: 'beacon'
      }, payload));
    } catch (e) {}
  }

  var POLK_PLAN_REVIEW_LANDERS = {
    '/winter-haven-health-insurance/': { page_key: 'winter_haven_health_insurance', page_role: 'city_lander' },
    '/haines-city-health-insurance/': { page_key: 'haines_city_health_insurance', page_role: 'city_lander' },
    '/lake-alfred-health-insurance/': { page_key: 'lake_alfred_health_insurance', page_role: 'city_lander' },
    '/davenport-health-insurance/': { page_key: 'davenport_health_insurance', page_role: 'city_lander' },
    '/aca-health-insurance-lakeland-fl/': { page_key: 'aca_health_insurance_lakeland_fl', page_role: 'city_lander' },
    '/aca-health-insurance-agent-polk-county-fl/': { page_key: 'aca_health_insurance_agent_polk_county_fl', page_role: 'city_lander' },
    '/aca-2027-check/': { page_key: 'aca_2027_check', page_role: 'lander' },
    '/local-health-insurance-answers/self-employed-health-insurance-polk-county/': { page_key: 'self_employed_health_insurance_polk_county', page_role: 'city_lander' },
    '/local-health-insurance-answers/health-insurance-broker-lakeland-fl/': { page_key: 'health_insurance_broker_lakeland_fl', page_role: 'city_lander' },
    '/local-health-insurance-answers/employee-losing-group-coverage/': { page_key: 'employee_losing_group_coverage', page_role: 'city_lander' },
    '/local-health-insurance-answers/lakeland-regional-unitedhealthcare-2027/': { page_key: 'lakeland_regional_unitedhealthcare_2027', page_role: 'education' }
  };

  function inferPlanReviewCtaKey(link) {
    if (!link) return 'plan_review_cta';
    if (link.closest && link.closest('.cta-group, header')) return 'header_talk_to_david';
    if (link.closest && link.closest('.dropdown-menu')) return 'menu_get_help';
    if (link.closest && link.closest('footer')) return 'footer_start_plan_review';
    if (link.closest && link.closest('.lhi-hero-shell, .hero, .answer-hero, .article-hero')) return 'request_review_hero';
    return 'request_review_body';
  }

  function emitFallbackPlanReviewCtaClick(link, medicareCtx) {
    if (!link) return false;
    var explicit = String(link.getAttribute('data-medicare-cta') || '');
    /* Never override explicit data-medicare-cta validation (invalid explicit keys must stay rejected). */
    if (explicit) return false;
    var normalizedCurrent = normalizePath(window.location.pathname);
    /* Coverage Center keeps strict lane-only Medicare CTA attribution. */
    if (normalizedCurrent === '/coverage-center/') return false;
    var url = safeLinkUrl(link);
    if (!url || url.origin !== window.location.origin) return false;
    if (normalizePath(url.pathname) !== '/get-help/') return false;

    var polkEntry = hasOwn(POLK_PLAN_REVIEW_LANDERS, normalizedCurrent)
      ? POLK_PLAN_REVIEW_LANDERS[normalizedCurrent]
      : null;
    if (!medicareCtx && !polkEntry) return false;

    ensureInitializedForEvent();
    ensureGuardedGtag();
    var ctaKey = inferPlanReviewCtaKey(link);
    var payload = {
      send_to: 'G-W45RMKHXV0',
      event_id: makeMeasurementEventId(),
      page_key: medicareCtx ? medicareCtx.page_key : polkEntry.page_key,
      page_role: medicareCtx ? medicareCtx.page_role : polkEntry.page_role,
      cta_key: ctaKey,
      page_location: ga4PageLocation(),
      transport_type: 'beacon'
    };
    try { window.gtag('event', 'medicare_cta_click', payload); } catch (e) {}
    return true;
  }

  window.lhiTrackPlanReviewCtaClick = function (ctaKey, pageKeyOverride) {
    ensureInitializedForEvent();
    ensureGuardedGtag();
    var normalizedCurrent = normalizePath(window.location.pathname);
    var medicareCtx = medicarePageContext(window.location.pathname);
    var polkEntry = hasOwn(POLK_PLAN_REVIEW_LANDERS, normalizedCurrent)
      ? POLK_PLAN_REVIEW_LANDERS[normalizedCurrent]
      : null;
    var resolvedKey = String(pageKeyOverride || (medicareCtx && medicareCtx.page_key) || (polkEntry && polkEntry.page_key) || normalizedCurrent.replace(/^\/+|\/+$/g, '').replace(/[^a-z0-9]+/gi, '_') || 'home');
    var payload = {
      send_to: 'G-W45RMKHXV0',
      event_id: makeMeasurementEventId(),
      page_key: resolvedKey,
      cta_key: String(ctaKey || 'step1_continue_get_help'),
      page_location: ga4PageLocation(),
      transport_type: 'beacon'
    };
    try { window.gtag('event', 'medicare_cta_click', payload); } catch (e) {}
  };

  function handleMedicarePointer(event, shouldTrack) {
    if (!event.target || !event.target.closest) return;
    var link = event.target.closest('a');
    if (!link) return;
    var context = medicarePageContext(window.location.pathname);
    if (context) {
      var ctaKey = ctaKeyForLink(link, context);
      if (ctaKey) {
        prepareMedicareGetHelpLink(link, context, ctaKey);
        if (!shouldTrack) return;
        ensureInitializedForEvent();
        emitMedicareEvent('MedicareCtaClick', Object.assign({}, context, { cta_key: ctaKey }));
        return;
      }
    }
    if (shouldTrack) {
      emitFallbackPlanReviewCtaClick(link, context);
    }
  }

  function loadAbVariant() {
    if (abVariantRequested || window.LHIAbVariant) return;
    if (typeof document.querySelector === 'function'
        && document.querySelector('script[src^="/js/ab-variant.js"]')) {
      abVariantRequested = true;
      return;
    }
    abVariantRequested = true;
    var ab = document.createElement('script');
    ab.async = true;
    ab.src = '/js/ab-variant.js?v=20261112-audit-release-v1';
    document.head.appendChild(ab);
  }

  var abVariantRequested = false;

  function loadFunnelBusNow() {
    loadAbVariant();
    if (funnelRequested || window.LHI) return;
    if (typeof document.querySelector === 'function'
        && document.querySelector('script[src^="/js/funnel.js"]')) {
      funnelRequested = true;
      return;
    }
    funnelRequested = true;
    var funnel = document.createElement('script');
    funnel.async = true;
    funnel.src = '/js/funnel.js?v=20261112-audit-release-v1';
    document.head.appendChild(funnel);
  }

  function loadFunnelBus() {
    whenLeadFirstTouchReady(loadFunnelBusNow);
  }

  window.LHIMedicareAttribution = {
    pageContext: medicarePageContext,
    sourceContext: medicareSourceContext,
    approvedCampaignValue: approvedCampaignValue,
    approvedCampaignTerm: approvedCampaignTerm
  };

  /* Medicare content view waits for deferred init so it cannot become the
     first GA4 hit ahead of page_view. Still request the funnel bus immediately
     on registered Medicare pages so a fast CTA click cannot outrun wiring. */
  var initialMedicareContext = medicarePageContext(window.location.pathname);

  /* Target pages and every parsed tracked form need the first-party event bus
     immediately so a fast first interaction cannot outrun delivery wiring.
     All other pages keep the existing deferred loading behavior. */
  var initialPath = normalizePath(window.location.pathname);
  var hasTrackedForm = typeof document.querySelector === 'function'
    && document.querySelector('form[data-funnel-track], form[data-funnel-step]');
  if (hasTrackedForm || initialMedicareContext || initialPath === '/' || initialPath === '/get-help/' || initialPath === '/book/' || initialPath === '/thanks.html/' || initialPath === '/thanks/' || initialPath.indexOf('/lp/') === 0) {
    loadFunnelBus();
  }

  function approvedFormattedForwardingNumber(value) {
    var text = String(value || '').trim().replace(/\s+/g, ' ');
    if (!text || text.length > 32 || !/^[+()\d .-]+$/.test(text)) return null;
    var digits = text.replace(/\D/g, '');
    return /^\d{10}$/.test(digits) || /^1\d{10}$/.test(digits) ? text : null;
  }

  function approvedMobileForwardingNumber(value) {
    var compact = String(value || '').trim().replace(/[\s().-]/g, '');
    if (/^\+1\d{10}$/.test(compact)) return compact;
    if (/^1\d{10}$/.test(compact)) return '+' + compact;
    if (/^\d{10}$/.test(compact)) return '+1' + compact;
    return null;
  }

  function escapedPattern(value) {
    return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function businessPhonePattern() {
    return /(?:\+?1[\s.-]*)?\(?863\)?[\s.-]*640[\s.-]*3102/g;
  }

  function websiteCallDisplayPattern() {
    return /(?:\+?1[\s.-]*)?\(?863\)?[\s.-]*(?:474[\s.-]*2500|640[\s.-]*3102)/g;
  }

  function replacePhoneTextNodes(root, formattedNumber, previousNumber) {
    var pattern = previousNumber
      ? new RegExp(escapedPattern(previousNumber), 'g')
      : websiteCallDisplayPattern();
    var replaced = false;

    function visit(node) {
      if (!node) return;
      if (node.nodeType === 3) {
        var current = String(node.nodeValue || '');
        var next = current.replace(pattern, formattedNumber);
        if (next !== current) {
          node.nodeValue = next;
          replaced = true;
        }
        return;
      }
      var children = node.childNodes || [];
      for (var i = 0; i < children.length; i += 1) visit(children[i]);
    }

    visit(root);
    return replaced;
  }

  function updateWebsiteCallLink(link, formattedNumber, mobileNumber) {
    if (!link || typeof link.setAttribute !== 'function') return false;

    if (!hasOwn(link, '__lhiPhoneAnalyticsLabel')) {
      link.__lhiPhoneAnalyticsLabel = link.getAttribute('data-analytics-label') ||
        link.getAttribute('aria-label') ||
        String(link.textContent || '').trim() ||
        'phone_link';
    }
    if (!hasOwn(link, '__lhiOriginalPhoneAriaLabel')) {
      link.__lhiOriginalPhoneAriaLabel = link.getAttribute('aria-label') || '';
    }

    if (link.__lhiForwardingFormattedNumber === formattedNumber &&
        link.getAttribute('href') === 'tel:' + mobileNumber) {
      return false;
    }

    var previousNumber = String(link.__lhiForwardingFormattedNumber || '');
    var replaced = replacePhoneTextNodes(link, formattedNumber, previousNumber);
    if (!replaced && document.createElement && typeof link.appendChild === 'function') {
      var suffix = link.querySelector && link.querySelector('[data-lhi-forwarding-number]');
      if (!suffix) {
        suffix = document.createElement('span');
        suffix.setAttribute('data-lhi-forwarding-number', '');
        suffix.className = 'lhi-forwarding-number';
        link.appendChild(suffix);
      }
      var visibleText = String(link.textContent || '').trim();
      suffix.textContent = (!visibleText || /[:\u2013\u2014-]\s*$/.test(visibleText) ? '' : ': ') + formattedNumber;
    }

    var originalAriaLabel = String(link.__lhiOriginalPhoneAriaLabel || '');
    if (originalAriaLabel) {
      var updatedAriaLabel = originalAriaLabel.replace(businessPhonePattern(), formattedNumber);
      if (updatedAriaLabel === originalAriaLabel) updatedAriaLabel += ', ' + formattedNumber;
      link.setAttribute('aria-label', updatedAriaLabel);
    }

    link.setAttribute('data-lhi-business-phone', BUSINESS_PHONE_E164);
    link.setAttribute('href', 'tel:' + mobileNumber);
    link.__lhiForwardingFormattedNumber = formattedNumber;
    return true;
  }

  function applyGoogleForwardingNumber(formattedNumber, mobileNumber) {
    var approvedFormatted = approvedFormattedForwardingNumber(formattedNumber);
    var approvedMobile = approvedMobileForwardingNumber(mobileNumber);
    if (!approvedFormatted || !approvedMobile || !document.querySelectorAll) return 0;

    cachedGoogleForwardingNumber = {
      formatted: approvedFormatted,
      mobile: approvedMobile
    };

    var updated = 0;
    document.querySelectorAll(websiteCallLinkSelector()).forEach(function (link) {
      if (updateWebsiteCallLink(link, approvedFormatted, approvedMobile)) updated += 1;
    });
    return updated;
  }

  function websiteCallLinkSelector() {
    return 'a[href="' + WEBSITE_CALL_TRACKING_HREF + '"], a[data-lhi-business-phone="' + BUSINESS_PHONE_E164 + '"]';
  }

  var QUARANTINED_GA_EVENTS = {
    ads_conversion_Blog_Views_1: true,
    ads_conversion_Form_1: true
  };
  var VERIFIED_ONLY_GA_EVENTS = {
    generate_lead: true,
    ads_conversion_Request_quote_1: true
  };
  var FORM_START_SESSION_KEY = 'lhi_form_start_sent';
  var FORM_START_COLLECT_SESSION_KEY = 'lhi_form_start_collect_sent';
  var formStartSentMemory = false;
  var formStartCollectSentMemory = false;
  var verifiedLeadEventIds = {};
  var gtagDispatchedByEventId = {
    generate_lead: {},
    ads_conversion_Request_quote_1: {}
  };
  var gtagVerifiedAllowance = {
    generate_lead: 0,
    ads_conversion_Request_quote_1: 0
  };
  var collectVerifiedAllowance = {
    generate_lead: 0,
    ads_conversion_Request_quote_1: 0
  };
  var ga4PageViewCollectPath = '';

  function approvedLeadEventId(value) {
    var text = String(value || '').trim();
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(text)) {
      return text.toLowerCase();
    }
    if (/^lhi_book_[a-z0-9]{6,24}_[a-z0-9]{4,16}$/i.test(text)) {
      return text.toLowerCase();
    }
    return '';
  }

  function isFormStartSent() {
    if (formStartSentMemory) return true;
    try {
      if (window.sessionStorage && window.sessionStorage.getItem(FORM_START_SESSION_KEY) === '1') {
        formStartSentMemory = true;
        return true;
      }
    } catch (e) {}
    return false;
  }

  function markFormStartSent() {
    formStartSentMemory = true;
    try {
      if (window.sessionStorage && typeof window.sessionStorage.setItem === 'function') {
        window.sessionStorage.setItem(FORM_START_SESSION_KEY, '1');
      }
    } catch (e) {}
  }

  function isFormStartCollectSent() {
    if (formStartCollectSentMemory) return true;
    try {
      if (window.sessionStorage && window.sessionStorage.getItem(FORM_START_COLLECT_SESSION_KEY) === '1') {
        formStartCollectSentMemory = true;
        return true;
      }
    } catch (e) {}
    return false;
  }

  function markFormStartCollectSent() {
    formStartCollectSentMemory = true;
    try {
      if (window.sessionStorage && typeof window.sessionStorage.setItem === 'function') {
        window.sessionStorage.setItem(FORM_START_COLLECT_SESSION_KEY, '1');
      }
    } catch (e) {}
  }

  function isGaCollectUrl(rawUrl) {
    var text = String(rawUrl || '');
    if (!text) return false;
    return /(?:^|\/\/)(?:[a-z0-9-]+\.)*google-analytics\.com\/g\/collect(?:\?|$)|(?:^|\/\/)analytics\.google\.com\/g\/collect(?:\?|$)|(?:^|\/\/)(?:www\.)?google\.com\/g\/collect(?:\?|$)/i.test(text);
  }

  function extractParamFromQueryText(queryText, key) {
    if (!queryText) return '';
    try {
      var qs = new URLSearchParams(String(queryText).replace(/^\?/, ''));
      return String(qs.get(key) || '');
    } catch (e) {
      return '';
    }
  }

  function strippedCurrentPageLocation() {
    return String((window.location && window.location.origin) || '') +
      String((window.location && window.location.pathname) || '/');
  }

  function rewriteCollectQueryDl(queryText) {
    if (!queryText) return queryText;
    var strippedLoc = strippedCurrentPageLocation();
    var canonicalLoc = ga4PageLocation();
    if (!canonicalLoc) return queryText;
    return String(queryText).replace(/(^|&)dl=([^&]*)/g, function (full, prefix, encodedDl) {
      var decoded = '';
      try {
        decoded = decodeURIComponent(encodedDl);
      } catch (e) {
        return full;
      }
      if (
        decoded !== canonicalLoc &&
        (decoded === strippedLoc ||
          decoded.indexOf(strippedLoc + '?') === 0 ||
          decoded.indexOf(strippedLoc + '#') === 0)
      ) {
        return prefix + 'dl=' + encodeURIComponent(canonicalLoc);
      }
      return full;
    });
  }

  function rewriteCollectUrlDl(rawUrl) {
    var urlStr = String(rawUrl || '');
    var qIndex = urlStr.indexOf('?');
    if (qIndex < 0) return urlStr;
    var base = urlStr.slice(0, qIndex);
    var query = urlStr.slice(qIndex + 1);
    var nextQuery = rewriteCollectQueryDl(query);
    return nextQuery === query ? urlStr : base + '?' + nextQuery;
  }

  function shouldAllowGaCollectEventName(eventName, targetId) {
    if (!eventName) return true;
    if (hasOwn(QUARANTINED_GA_EVENTS, eventName)) return false;
    if (hasOwn(VERIFIED_ONLY_GA_EVENTS, eventName)) {
      if (collectVerifiedAllowance[eventName] > 0) {
        collectVerifiedAllowance[eventName] -= 1;
        return true;
      }
      return false;
    }
    if (eventName === 'form_start') {
      if (isFormStartCollectSent()) return false;
      markFormStartCollectSent();
      return true;
    }
    if (eventName === 'page_view' && (!targetId || targetId === 'G-W45RMKHXV0')) {
      var currentPath = normalizePath(window.location && window.location.pathname || '/');
      if (ga4PageViewCollectPath === currentPath) return false;
      ga4PageViewCollectPath = currentPath;
      return true;
    }
    return true;
  }

  function filterGaCollectRequest(rawUrl, rawBody) {
    var nextUrl = rewriteCollectUrlDl(rawUrl);
    var qIndex = nextUrl.indexOf('?');
    var urlQuery = qIndex >= 0 ? nextUrl.slice(qIndex + 1) : '';
    var urlEventName = extractParamFromQueryText(urlQuery, 'en');
    var urlTid = extractParamFromQueryText(urlQuery, 'tid');

    if (typeof rawBody === 'string' && rawBody.trim()) {
      var lines = rawBody.split(/\r?\n/);
      var keptLines = [];
      for (var i = 0; i < lines.length; i += 1) {
        var line = lines[i];
        if (!line.trim()) continue;
        var lineEvent = extractParamFromQueryText(line, 'en') || urlEventName;
        var lineTid = extractParamFromQueryText(line, 'tid') || urlTid;
        if (shouldAllowGaCollectEventName(lineEvent, lineTid)) {
          keptLines.push(rewriteCollectQueryDl(line));
        }
      }
      if (!keptLines.length) return { allow: false, url: nextUrl, body: '' };
      return { allow: true, url: nextUrl, body: keptLines.join('\n') };
    }

    if (!shouldAllowGaCollectEventName(urlEventName, urlTid)) {
      return { allow: false, url: nextUrl, body: rawBody };
    }
    return { allow: true, url: nextUrl, body: rawBody };
  }

  function installGaCollectTransportGuard() {
    if (window.__LHI_GA_TRANSPORT_GUARD__) return;
    window.__LHI_GA_TRANSPORT_GUARD__ = true;

    try {
      if (window.navigator && typeof window.navigator.sendBeacon === 'function' && !window.navigator.sendBeacon.__lhiGuarded) {
        var origBeacon = window.navigator.sendBeacon.bind(window.navigator);
        var guardedBeacon = function (url, data) {
          if (isGaCollectUrl(url)) {
            if (typeof data === 'string' || data == null) {
              var decision = filterGaCollectRequest(url, typeof data === 'string' ? data : '');
              if (!decision.allow) return true;
              return origBeacon(decision.url || url, typeof data === 'string' ? decision.body : data);
            }
            var beaconCheck = filterGaCollectRequest(url, '');
            if (!beaconCheck.allow) return true;
            return origBeacon(beaconCheck.url || url, data);
          }
          return origBeacon(url, data);
        };
        guardedBeacon.__lhiGuarded = true;
        window.navigator.sendBeacon = guardedBeacon;
      }
    } catch (e) {}

    try {
      if (typeof window.fetch === 'function' && !window.fetch.__lhiGuarded) {
        var origFetch = window.fetch;
        var guardedFetch = function (input, init) {
          var reqUrl = typeof input === 'string' ? input : (input && input.url ? input.url : '');
          if (isGaCollectUrl(reqUrl)) {
            var bodyStr = init && typeof init.body === 'string' ? init.body : '';
            var decision = filterGaCollectRequest(reqUrl, bodyStr);
            if (!decision.allow) {
              if (typeof window.Response === 'function') {
                return Promise.resolve(new window.Response('', { status: 204 }));
              }
              return Promise.resolve({ ok: true, status: 204, text: function () { return Promise.resolve(''); } });
            }
            var nextInput = typeof input === 'string' ? (decision.url || input) : input;
            var nextInit = (bodyStr && decision.body !== bodyStr)
              ? Object.assign({}, init, { body: decision.body })
              : init;
            if (nextInput !== input || nextInit !== init) {
              return origFetch.call(window, nextInput, nextInit);
            }
          }
          return origFetch.apply(window, arguments);
        };
        guardedFetch.__lhiGuarded = true;
        window.fetch = guardedFetch;
      }
    } catch (e) {}

    try {
      if (typeof window.XMLHttpRequest === 'function' && window.XMLHttpRequest.prototype && !window.XMLHttpRequest.prototype.__lhiGuarded) {
        var origOpen = window.XMLHttpRequest.prototype.open;
        var origSend = window.XMLHttpRequest.prototype.send;
        window.XMLHttpRequest.prototype.open = function (method, url) {
          var raw = String(url || '');
          if (isGaCollectUrl(raw)) {
            var rewritten = rewriteCollectUrlDl(raw);
            this.__lhiGaUrl = rewritten;
            var openArgs = Array.prototype.slice.call(arguments);
            openArgs[1] = rewritten;
            return origOpen.apply(this, openArgs);
          }
          this.__lhiGaUrl = raw;
          return origOpen.apply(this, arguments);
        };
        window.XMLHttpRequest.prototype.send = function (body) {
          if (this.__lhiGaUrl && isGaCollectUrl(this.__lhiGaUrl)) {
            var bodyStr = typeof body === 'string' ? body : '';
            var decision = filterGaCollectRequest(this.__lhiGaUrl, bodyStr);
            if (!decision.allow) return;
            if (bodyStr && decision.body !== bodyStr) {
              return origSend.call(this, decision.body);
            }
          }
          return origSend.apply(this, arguments);
        };
        window.XMLHttpRequest.prototype.__lhiGuarded = true;
      }
    } catch (e) {}
  }

  function shouldAllowGtagArguments(args) {
    if (!args || args[0] !== 'event') return true;
    var eventName = String(args[1] || '');
    if (hasOwn(QUARANTINED_GA_EVENTS, eventName)) return false;
    if (hasOwn(VERIFIED_ONLY_GA_EVENTS, eventName)) {
      if (gtagVerifiedAllowance[eventName] > 0) {
        gtagVerifiedAllowance[eventName] -= 1;
        return true;
      }
      return false;
    }
    return true;
  }

  function ensureGuardedGtag() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag === 'function' && window.gtag.__lhiGuardedGtag) {
      return window.gtag;
    }
    var previous = typeof window.gtag === 'function' ? window.gtag : null;
    var guarded = function () {
      if (!shouldAllowGtagArguments(arguments)) return;
      if (previous) {
        return previous.apply(this, arguments);
      }
      window.dataLayer.push(arguments);
    };
    guarded.__lhiGuardedGtag = true;
    window.gtag = guarded;
    return guarded;
  }

  installGaCollectTransportGuard();
  if (typeof window.gtag === 'function') {
    ensureGuardedGtag();
  }

  function resolveFormIdForTelemetry(target) {
    if (typeof target === 'string' && target.trim()) {
      return target.trim().slice(0, 80);
    }
    if (target && typeof target === 'object') {
      var explicit = (target.getAttribute && (target.getAttribute('data-form-id') || target.getAttribute('id') || target.getAttribute('name') || target.getAttribute('data-form-name'))) || target.id || target.name || '';
      if (explicit && String(explicit).trim()) return String(explicit).trim().slice(0, 80);
    }
    return 'get-help';
  }

  window.lhiTrackFormStart = function (formOrId) {
    if (isFormStartSent()) return false;
    markFormStartSent();
    ensureInitializedForEvent();
    ensureGuardedGtag();
    var formId = resolveFormIdForTelemetry(formOrId);
    var payload = {
      form_id: formId,
      page_location: ga4PageLocation()
    };
    pushDataLayerEvent('form_start', payload);
    try {
      window.gtag('event', 'form_start', Object.assign({
        send_to: 'G-W45RMKHXV0'
      }, payload));
    } catch (e) {}
    return true;
  };

  window.lhiEmitVerifiedLeadConversions = function (rawEventId, meta) {
    var eventId = approvedLeadEventId(rawEventId);
    var onFlushed = meta && typeof meta.onFlushed === 'function' ? meta.onFlushed : null;
    if (!eventId) {
      if (onFlushed) {
        try { onFlushed(); } catch (e) {}
      }
      return false;
    }
    verifiedLeadEventIds[eventId] = true;
    ensureInitializedForEvent();
    ensureGuardedGtag();
    var formId = resolveFormIdForTelemetry(meta && meta.form_id ? meta.form_id : 'get-help');
    var pageLoc = ga4PageLocation();
    var pendingCallbacks = 0;
    var flushedCalled = false;
    var flushTimer = 0;

    function finishFlush() {
      if (flushedCalled) return;
      flushedCalled = true;
      if (flushTimer && typeof window.clearTimeout === 'function') {
        try { window.clearTimeout(flushTimer); } catch (e) {}
        flushTimer = 0;
      }
      if (onFlushed) {
        try { onFlushed(); } catch (e) {}
      }
    }

    function markOneFlushed() {
      pendingCallbacks -= 1;
      if (pendingCallbacks <= 0) finishFlush();
    }

    if (!gtagDispatchedByEventId.generate_lead[eventId]) {
      gtagDispatchedByEventId.generate_lead[eventId] = true;
      gtagVerifiedAllowance.generate_lead += 1;
      collectVerifiedAllowance.generate_lead += 1;
      var genLeadParams = {
        send_to: 'G-W45RMKHXV0',
        event_id: eventId,
        form_id: formId,
        page_location: pageLoc,
        transport_type: 'beacon'
      };
      if (onFlushed) {
        pendingCallbacks += 1;
        genLeadParams.event_callback = markOneFlushed;
        genLeadParams.event_timeout = 450;
      }
      try {
        window.gtag('event', 'generate_lead', genLeadParams);
      } catch (e) {
        if (onFlushed) markOneFlushed();
      }
    }

    if (!gtagDispatchedByEventId.ads_conversion_Request_quote_1[eventId]) {
      gtagDispatchedByEventId.ads_conversion_Request_quote_1[eventId] = true;
      gtagVerifiedAllowance.ads_conversion_Request_quote_1 += 1;
      collectVerifiedAllowance.ads_conversion_Request_quote_1 += 1;
      var adsQuoteParams = {
        send_to: 'G-W45RMKHXV0',
        event_id: eventId,
        form_id: formId,
        page_location: pageLoc,
        transport_type: 'beacon'
      };
      if (onFlushed) {
        pendingCallbacks += 1;
        adsQuoteParams.event_callback = markOneFlushed;
        adsQuoteParams.event_timeout = 450;
      }
      try {
        window.gtag('event', 'ads_conversion_Request_quote_1', adsQuoteParams);
      } catch (e) {
        if (onFlushed) markOneFlushed();
      }
    }

    if (typeof window.lhiTrackMetaLead === 'function') {
      try { window.lhiTrackMetaLead(eventId); } catch (e) {}
    }

    if (onFlushed) {
      if (pendingCallbacks <= 0) {
        finishFlush();
      } else if (typeof window.setTimeout === 'function') {
        flushTimer = window.setTimeout(finishFlush, 500);
      } else {
        finishFlush();
      }
    }
    return true;
  };

  function isIgnoredFormStartField(el) {
    if (!el || !el.getAttribute) return true;
    var tag = String(el.tagName || '').toLowerCase();
    var type = String(el.getAttribute('type') || '').toLowerCase();
    var name = String(el.getAttribute('name') || '').toLowerCase();
    if (type === 'hidden') return true;
    if (name === 'bot-field' || name === 'website' || name === 'company') return true;
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return false;
    return true;
  }

  function findEligibleLeadFormContainer(target) {
    if (!target || typeof target.closest !== 'function') return null;
    var step1 = target.closest('[data-lhi-step1-intake]');
    if (step1) return step1;
    var form = target.closest('form#leadForm, form[data-funnel-track], form[data-sitelink-lead-form], form[data-lhi-site-lead-form], form.hero-zip-form');
    if (!form) return null;
    var funnelEvent = String((form.getAttribute && form.getAttribute('data-funnel-event')) || '');
    if (funnelEvent === 'Subscriber') return null;
    return form;
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    ['focusin', 'input', 'change'].forEach(function (evtName) {
      document.addEventListener(evtName, function (event) {
        if (isFormStartSent()) return;
        var el = event && event.target;
        if (isIgnoredFormStartField(el)) return;
        var container = findEligibleLeadFormContainer(el);
        if (!container) return;
        window.lhiTrackFormStart(container);
      }, { capture: true });
    });

    document.addEventListener('click', function (event) {
      if (isFormStartSent()) return;
      var target = event && event.target;
      if (!target || typeof target.closest !== 'function') return;
      var btn = target.closest('[data-step1-continue], [data-lhi-step1-intake] button, form#leadForm [data-next], form#leadForm [data-choice-group] button');
      if (!btn) return;
      var container = findEligibleLeadFormContainer(btn);
      if (!container) return;
      window.lhiTrackFormStart(container);
    }, { capture: true });
  }

  function ensureGoogleConsentDefault() {
    if (googleConsentDefaultSet) return;
    googleConsentDefaultSet = true;
    window.dataLayer = window.dataLayer || [];
    ensureGuardedGtag();
    /* Match the live GTM consent-initialization defaults so the first hit is
       not held behind an unset consent state. Default must precede every
       gtag config, including the eager Ads website-call tag. */
    window.gtag('consent', 'default', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted',
      functionality_storage: 'granted',
      personalization_storage: 'granted',
      security_storage: 'granted',
      wait_for_update: 500
    });
  }

  function ensureGoogleTagScript(destinationId) {
    window.dataLayer = window.dataLayer || [];
    ensureGuardedGtag();
    ensureGoogleConsentDefault();
    if (googleTagScriptRequested) return false;

    googleTagScriptRequested = true;
    var googleTag = document.createElement('script');
    googleTag.async = true;
    googleTag.src = 'https://www.googletagmanager.com/gtag/js?id=' + destinationId;
    document.head.appendChild(googleTag);
    window.gtag('js', new Date());
    return true;
  }

  function approvedGa4ClickId(value) {
    var text = String(value || '').trim();
    if (!text || text.length > 512) return null;
    return /^[a-z0-9._~-]+$/i.test(text) ? text : null;
  }

  function approvedGa4CampaignId(value) {
    var text = String(value || '').trim();
    return /^\d{1,20}$/.test(text) ? text : null;
  }

  function landingSearch() {
    try {
      if (window.LHILandingQuery && window.LHILandingQuery.search != null) {
        return String(window.LHILandingQuery.search || '');
      }
    } catch (e) {}
    try {
      if (window.sessionStorage && typeof window.sessionStorage.getItem === 'function') {
        var stored = JSON.parse(window.sessionStorage.getItem('lhi_landing_query') || 'null');
        if (stored && stored.search != null && stored.pathname === String(window.location.pathname || '/')) {
          return String(stored.search || '');
        }
      }
    } catch (e) {}
    return String(window.location.search || '');
  }

  function snapshotLandingQueryEarly() {
    if (window.LHILandingQuery && window.LHILandingQuery.search != null) return window.LHILandingQuery;
    var snapshot = {
      search: String(window.location.search || ''),
      pathname: String(window.location.pathname || '/')
    };
    window.LHILandingQuery = snapshot;
    try {
      if (window.sessionStorage && typeof window.sessionStorage.setItem === 'function') {
        window.sessionStorage.setItem('lhi_landing_query', JSON.stringify(snapshot));
      }
    } catch (e) {}
    return snapshot;
  }

  function ga4PageLocation() {
    var origin = String(window.location.origin || '');
    var pathname = String(window.location.pathname || '/');
    var qs = new URLSearchParams(landingSearch());
    var kept = [];
    var rawSource = qs.get('utm_source');
    var rawMedium = qs.get('utm_medium');
    var source = normalizeGa4UtmSource(rawSource, rawMedium);
    var medium = normalizeGa4UtmMedium(rawMedium, rawSource);
    if (!source && medium === 'paid_social' && (qs.get('fbclid') || qs.get('utm_id'))) {
      source = 'fb';
    } else if (!source && !medium && hasMetaPaidAdClickSignal(qs)) {
      source = 'fb';
      medium = 'paid_social';
    }
    if (source) kept.push('utm_source=' + encodeURIComponent(source));
    if (medium) kept.push('utm_medium=' + encodeURIComponent(medium));
    ['utm_campaign', 'utm_content'].forEach(function (key) {
      var approved = approvedCampaignValue(qs.get(key));
      if (approved) kept.push(encodeURIComponent(key) + '=' + encodeURIComponent(approved));
    });
    var term = approvedCampaignTerm(qs.get('utm_term'));
    if (term) kept.push('utm_term=' + encodeURIComponent(term));
    ['gclid', 'gbraid', 'wbraid'].forEach(function (key) {
      var approved = approvedGa4ClickId(qs.get(key));
      if (approved) kept.push(encodeURIComponent(key) + '=' + encodeURIComponent(approved));
    });
    var campaignId = approvedGa4CampaignId(qs.get('gad_campaignid'));
    if (campaignId) kept.push('gad_campaignid=' + encodeURIComponent(campaignId));
    return origin + pathname + (kept.length ? '?' + kept.join('&') : '');
  }

  var ga4PageViewSent = false;
  var pendingAnalyticsDiagnostics = [];
  var jsRuntimeErrorCount = 0;
  var sentJsRuntimeErrors = {};

  function sanitizeDiagnosticText(value, maxLen) {
    var text = String(value || '')
      .replace(/https?:\/\/([^\s/?#]+)\/[^\s?#]*\?[^\s]*/gi, 'https://$1/[path]')
      .replace(/\?[^\s"'`]+/g, '')
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
      .replace(/\b(?:\+?1[-.\s]*)?\(?\d{3}\)?[-.\s]*\d{3}[-.\s]*\d{4}\b/g, '[phone]')
      .replace(/\b\d{5,}\b/g, '[num]')
      .replace(/\s+/g, ' ')
      .trim();
    return text.slice(0, maxLen || 100);
  }

  function diagnosticsDeviceClass() {
    var width = 0;
    try {
      width = Number(window.innerWidth || (document && document.documentElement && document.documentElement.clientWidth) || 0);
    } catch (e) {}
    if (width > 0 && width < 768) return 'mobile';
    if (width >= 768 && width < 1024) return 'tablet';
    if (width >= 1024) return 'desktop';
    return 'unknown';
  }

  function diagnosticsPageType() {
    var path = normalizePath(window.location && window.location.pathname || '/');
    if (path === '/') return 'home';
    if (path === '/get-help/') return 'get_help';
    if (path.indexOf('/thanks') === 0) return 'conversion';
    if (path.indexOf('/lp/') === 0) return 'lp';
    if (path.indexOf('/blog/') === 0) return 'blog';
    if (path.indexOf('/book') === 0) return 'booking';
    if (path.indexOf('/carriers/') === 0) return 'carrier_lp';
    if (path.indexOf('/aca-subsidy-estimator') === 0) return 'estimator';
    if (path.indexOf('medicare') !== -1) return 'medicare';
    if (path.indexOf('aca') !== -1) return 'aca';
    return 'site';
  }

  function flushAnalyticsDiagnostics() {
    if (!ga4PageViewSent || !IS_PROD || !pendingAnalyticsDiagnostics.length) return;
    ensureGuardedGtag();
    var items = pendingAnalyticsDiagnostics.splice(0, pendingAnalyticsDiagnostics.length);
    for (var i = 0; i < items.length; i += 1) {
      try {
        window.gtag('event', items[i].name, items[i].params);
      } catch (e) {}
    }
  }

  function emitAnalyticsDiagnostic(name, params) {
    if (!IS_PROD || !name) return false;
    var cleanParams = {
      send_to: 'G-W45RMKHXV0',
      page_location: ga4PageLocation(),
      page_type: diagnosticsPageType(),
      device_class: diagnosticsDeviceClass(),
      non_interaction: true,
      transport_type: 'beacon'
    };
    if (params && typeof params === 'object') {
      var keys = Object.keys(params);
      for (var i = 0; i < keys.length; i += 1) {
        var key = keys[i];
        var val = params[key];
        if (val == null || typeof val === 'function' || typeof val === 'object') continue;
        cleanParams[key] = typeof val === 'string' ? sanitizeDiagnosticText(val, 120) : val;
      }
    }
    if (!ga4PageViewSent) {
      if (pendingAnalyticsDiagnostics.length < 25) {
        pendingAnalyticsDiagnostics.push({ name: String(name), params: cleanParams });
      }
      return true;
    }
    ensureGuardedGtag();
    try {
      window.gtag('event', String(name), cleanParams);
      return true;
    } catch (e) {
      return false;
    }
  }
  window.lhiEmitAnalyticsDiagnostic = emitAnalyticsDiagnostic;

  function sendGa4PageView() {
    window.gtag('event', 'page_view', {
      send_to: 'G-W45RMKHXV0',
      page_location: ga4PageLocation(),
      page_title: document.title
    });
    ga4PageViewSent = true;
    window.__LHI_GA4_PAGE_VIEW_SENT__ = true;
    if (typeof window.dispatchEvent === 'function' && typeof window.Event === 'function') {
      window.dispatchEvent(new window.Event('lhi:ga4-page-view'));
    }
    flushAnalyticsDiagnostics();
  }

  function emitInitialMedicareContentView() {
    var context = medicarePageContext(window.location.pathname);
    if (!context) return;
    emitMedicareEvent('MedicareContentView', context);
  }

  function initializeWebsiteCallTracking(matchingLinks) {
    /* Phone conversion swaps are disabled so visible tel links stay on the
       canonical business number (863) 640-3102. Click telemetry is unchanged. */
    if (websiteCallTrackingInitialized || !IS_PROD) return;
    if (!matchingLinks || !matchingLinks.length) return;
    websiteCallTrackingInitialized = true;
  }

  function refreshWebsiteCallTracking() {
    if (!IS_PROD || !document.querySelectorAll) return false;
    var matchingLinks = document.querySelectorAll(websiteCallLinkSelector());
    if (!matchingLinks.length) return false;

    initializeWebsiteCallTracking(matchingLinks);
    if (cachedGoogleForwardingNumber) {
      applyGoogleForwardingNumber(
        cachedGoogleForwardingNumber.formatted,
        cachedGoogleForwardingNumber.mobile
      );
    }
    return true;
  }

  if (window.__LHI_TEST === true) {
    window.LHIWebsiteCallTracking = {
      applyGoogleForwardingNumber: applyGoogleForwardingNumber,
      approvedFormattedForwardingNumber: approvedFormattedForwardingNumber,
      approvedMobileForwardingNumber: approvedMobileForwardingNumber
    };
  }

  /* Preserve the eager path for static phone links. A zero-delay retry after
     DOMContentLoaded runs after every listener in that dispatch, including the
     shared template listener that inserts the canonical header/footer links. */
  refreshWebsiteCallTracking();
  if (IS_PROD && document.readyState !== 'complete' && document.addEventListener) {
    document.addEventListener('DOMContentLoaded', function () {
      setTimeout(refreshWebsiteCallTracking, 0);
    }, { once: true });
  }

  function trackPhoneClick(label, legacyName) {
    ensureInitializedForEvent();
    var params = {
      event_category: 'engagement',
      event_label: label || 'phone_link',
      transport_type: 'beacon'
    };
    var now = Date.now();

    if (now - lastPhoneCanonicalAt > 500) {
      pushDataLayerEvent('PhoneCallClick', params);
      pushDataLayerEvent('phone_call_click', params);
      lastPhoneCanonicalAt = now;
      if (typeof window.lhiTrackMetaPhoneClick === 'function') {
        try { window.lhiTrackMetaPhoneClick(); } catch (e) {}
      }
    }

    if (legacyName) {
      pushDataLayerEvent(legacyName, params);
    }
  }

  window.lhiTrackPhoneClick = trackPhoneClick;
  window.trackPhoneCall = window.trackPhoneCall || function (label) {
    trackPhoneClick(label || 'click_to_call_button', 'phone_call');
  };

  function trackSmsCtaClick(label) {
    if (!IS_PROD) return;
    ensureInitializedForEvent();
    var params = {
      send_to: 'G-W45RMKHXV0',
      event_category: 'engagement',
      event_label: label || 'sms_cta',
      page_location: ga4PageLocation(),
      transport_type: 'beacon'
    };
    pushDataLayerEvent('sms_cta_click', params);
    try { window.gtag('event', 'sms_cta_click', params); } catch (e) {}
    if (typeof window.lhiTrackMetaSmsCtaClick === 'function') {
      try { window.lhiTrackMetaSmsCtaClick(); } catch (e) {}
    }
  }

  document.addEventListener('click', function (event) {
    handleMedicarePointer(event, true);
    var smsLink = event.target && event.target.closest ? event.target.closest('[data-lhi-sms-cta], a[href^="sms:"]') : null;
    if (smsLink) {
      var smsLabel = smsLink.getAttribute('data-lhi-sms-cta') ||
        smsLink.getAttribute('data-analytics-label') ||
        (smsLink.textContent || '').trim().slice(0, 60) ||
        'sms_cta';
      trackSmsCtaClick(smsLabel);
      return;
    }
    var link = event.target && event.target.closest ? event.target.closest('a[href^="tel:"]') : null;
    if (!link) return;
    var label = link.__lhiPhoneAnalyticsLabel ||
      link.getAttribute('data-analytics-label') ||
      link.getAttribute('aria-label') ||
      (link.textContent || '').trim() ||
      'phone_link';
    trackPhoneClick(label);
  }, { capture: true });

  document.addEventListener('pointerdown', function (event) {
    handleMedicarePointer(event, false);
  }, { capture: true });

  function persistGoogleAdsLinkerCookies() {
    try {
      if (typeof document === 'undefined' || typeof URLSearchParams !== 'function') return;
      var qs = new URLSearchParams(landingSearch());
      var gclid = approvedGa4ClickId(qs.get('gclid'));
      var gbraid = approvedGa4ClickId(qs.get('gbraid'));
      var wbraid = approvedGa4ClickId(qs.get('wbraid'));
      if (!gclid && !gbraid && !wbraid) return;
      var nowSec = Math.floor(Date.now() / 1000);
      var dt = new Date();
      dt.setTime(dt.getTime() + 90 * 86400000);
      var expires = '; expires=' + dt.toUTCString();
      var secure = (typeof location !== 'undefined' && location.protocol === 'https:') ? '; Secure' : '';
      var suffix = expires + '; path=/; SameSite=Lax' + secure;
      if (gclid) {
        document.cookie = '_gcl_aw=GCL.' + nowSec + '.' + gclid + suffix;
      }
      if (gbraid) {
        document.cookie = '_gcl_gb=GCL.' + nowSec + '.' + gbraid + suffix;
      }
      if (wbraid) {
        document.cookie = '_gcl_ag=GCL.' + nowSec + '.' + wbraid + suffix;
      }
    } catch (e) {}
  }

  function ensureInitializedForEvent() {
    if (IS_PROD && !loaded) {
      init();
    }
  }

  function init(){
    if(loaded)return;loaded=true;

    loadFunnelBus();

    if (IS_PROD) {
      /* Preserve Google Ads Conversion Linker cookies (_gcl_aw / _gcl_gb / _gcl_ag)
         from the snapshotted landing query before or after stripLocationForPixel()
         removes query params from window.location.search. */
      persistGoogleAdsLinkerCookies();

      /* Consent default must precede GTM and every gtag config so the first
         GA4 hit can be page_view rather than a later custom event. */
      ensureGoogleConsentDefault();

      /* No-phone pages request gtag.js here; website-call pages reuse the eager
         AW request. Initialize GA4 with canonical ga4PageLocation() before GTM
         so stripLocationForPixel() never causes Combined Google Tag GT-K4LKHVFH
         to start the session with a stripped URL and social referrer. */
      var initialPageLocation = ga4PageLocation();
      ensureGoogleTagScript('G-W45RMKHXV0');
      window.gtag('set', {
        page_location: initialPageLocation,
        page_title: document.title
      });
      window.gtag('config', 'G-W45RMKHXV0', {
        send_page_view: false,
        debug_mode: IS_ANALYTICS_DEBUG,
        page_location: initialPageLocation,
        page_title: document.title
      });
      /* On-page owns the first GA4 hit. Keep config auto page_view off so this
         manual event is not doubled with the config command. send_to pins it
         to GA4, not the Ads website-call tag. */
      sendGa4PageView();

      /* Google Tag Manager */
      window.dataLayer=window.dataLayer||[];
      window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});
      var g=document.createElement('script');
      g.async=true;
      g.src='https://www.googletagmanager.com/gtm.js?id=GTM-W6MZ7XT6';
      document.head.appendChild(g);
    }

    emitInitialMedicareContentView();
  }

  function hasPaidLandingSignal() {
    var search = landingSearch();
    if (!search) return false;
    return /[?&](?:fbclid|gclid|gbraid|wbraid|msclkid)=|[?&]utm_medium=(?:paid(?:_social)?|cpc|ppc)(?:&|$)/i.test(search);
  }

  /* Defer general GTM/GA4 initialization until after LCP/FCP on organic loads
     (see scheduleAfterInteractive). Paid ad clicks initialize promptly after
     DOM parse so fast mobile bounces are not missed by GA4. */
  function scheduleInit() {
    if (hasPaidLandingSignal()) {
      window.setTimeout(init, 0);
      return;
    }
    scheduleAfterInteractive(init);
  }

  if (document.readyState === 'complete') {
    scheduleInit();
  } else if (hasPaidLandingSignal() && typeof document.addEventListener === 'function') {
    if (document.readyState === 'interactive') {
      window.setTimeout(init, 0);
    } else {
      document.addEventListener('DOMContentLoaded', function () {
        window.setTimeout(init, 0);
      }, { once: true });
      window.addEventListener('load', scheduleInit, { once: true });
    }
  } else {
    window.addEventListener('load', scheduleInit, { once: true });
  }

  function classifyCwvRating(metricName, value) {
    if (metricName === 'LCP') return value <= 2500 ? 'good' : (value <= 4000 ? 'needs_improvement' : 'poor');
    if (metricName === 'INP') return value <= 200 ? 'good' : (value <= 500 ? 'needs_improvement' : 'poor');
    if (metricName === 'CLS') return value <= 0.1 ? 'good' : (value <= 0.25 ? 'needs_improvement' : 'poor');
    if (metricName === 'FCP') return value <= 1800 ? 'good' : (value <= 3000 ? 'needs_improvement' : 'poor');
    if (metricName === 'TTFB') return value <= 800 ? 'good' : (value <= 1800 ? 'needs_improvement' : 'poor');
    return 'unknown';
  }

  function hasPaidLandingMarker() {
    var search = '';
    try { search = String(landingSearch() || (window.location && window.location.search) || ''); } catch (e) {}
    return /(?:^|[?&])(?:gclid|gbraid|wbraid|fbclid|msclkid)=/i.test(search);
  }

  function extractStackSourceUrl(stack) {
    if (!stack) return '';
    var match = String(stack).match(/(?:https?:\/\/|(?:chrome|moz|safari-web)-extension:\/\/)[^\s)'"]+/i);
    if (!match) return '';
    return match[0].replace(/:\d+(?::\d+)?$/, '');
  }

  function isThirdPartyOrBenignRuntimeNoise(errorType, rawMessage, rawSource, lineNo) {
    var msg = String(rawMessage || '').trim();
    var src = String(rawSource || '').trim();
    if (!msg && !src) return true;
    if (/^ResizeObserver loop\b/i.test(msg)) return true;
    if (errorType === 'error' && /^Script error\.?$/i.test(msg) && (!src || Number(lineNo) === 0)) return true;
    if (/^(?:chrome-extension|moz-extension|safari-web-extension):/i.test(src)) return true;
    if (src && /^https?:\/\//i.test(src)) {
      try {
        var host = new URL(src).hostname.toLowerCase();
        if (host && host !== 'lakelandhealthinsurance.com' && host !== 'www.lakelandhealthinsurance.com') {
          return true;
        }
      } catch (e) {}
    }
    if (
      errorType === 'unhandledrejection' &&
      (!src || src === 'promise') &&
      /^(?:AbortError|TypeError:\s*(?:Failed to fetch|Load failed|cancelled|canceled|NetworkError\b)|Failed to fetch|Load failed|NetworkError\b|The user aborted a request|The operation was aborted)/i.test(msg)
    ) {
      return true;
    }
    return false;
  }

  function reportRuntimeError(errorType, rawMessage, rawSource, lineNo) {
    if (!IS_PROD || jsRuntimeErrorCount >= 3) return false;
    if (isThirdPartyOrBenignRuntimeNoise(errorType, rawMessage, rawSource, lineNo)) return false;
    var cleanMsg = sanitizeDiagnosticText(rawMessage || 'runtime_error', 120) || 'runtime_error';
    var cleanSource = sanitizeDiagnosticText(rawSource || '', 80);
    var dedupeKey = String(errorType || 'error') + '|' + cleanMsg + '|' + cleanSource;
    if (hasOwn(sentJsRuntimeErrors, dedupeKey)) return false;
    sentJsRuntimeErrors[dedupeKey] = true;
    jsRuntimeErrorCount += 1;
    return emitAnalyticsDiagnostic('js_runtime_error', {
      error_type: String(errorType || 'error').slice(0, 32),
      error_message: cleanMsg,
      script_source: cleanSource || 'inline',
      line_number: Number(lineNo) || 0
    });
  }

  function installCwvAndErrorTelemetry() {
    if (!IS_PROD || window.__LHI_TEST) return;
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('error', function (evt) {
        if (!evt) return;
        var msg = evt.message || (evt.error && evt.error.message) || '';
        var src = evt.filename || extractStackSourceUrl(evt.error && evt.error.stack) || '';
        if (!msg && !src) return;
        reportRuntimeError('error', msg, src, evt.lineno || 0);
      });
      window.addEventListener('unhandledrejection', function (evt) {
        var reason = evt && evt.reason;
        var msg = (reason && typeof reason === 'object' && reason.message) ? reason.message : String(reason || 'unhandled_rejection');
        var stackSrc = (reason && typeof reason === 'object' && reason.stack) ? extractStackSourceUrl(reason.stack) : '';
        reportRuntimeError('unhandledrejection', msg, stackSrc || 'promise', 0);
      });
    }
    if (typeof PerformanceObserver !== 'function') return;
    var cwvValues = {};
    var cwvFlushed = {};
    var clsTotal = 0;
    var maxInp = 0;
    var paidFlag = hasPaidLandingMarker() ? '1' : '0';

    function recordMetric(name, val) {
      if (typeof val !== 'number' || !isFinite(val) || val < 0) return;
      cwvValues[name] = name === 'CLS' ? Math.round(val * 1000) / 1000 : Math.round(val);
    }

    function observeType(type, opts, handler) {
      try {
        var obs = new PerformanceObserver(function (list) {
          var entries = list && list.getEntries ? list.getEntries() : [];
          for (var i = 0; i < entries.length; i += 1) handler(entries[i]);
        });
        obs.observe(Object.assign({ type: type, buffered: true }, opts || {}));
      } catch (e) {}
    }

    observeType('largest-contentful-paint', null, function (entry) {
      recordMetric('LCP', entry.startTime);
    });
    observeType('layout-shift', null, function (entry) {
      if (!entry.hadRecentInput) {
        clsTotal += Number(entry.value || 0);
        recordMetric('CLS', clsTotal);
      }
    });
    observeType('event', { durationThreshold: 40 }, function (entry) {
      if (entry.interactionId && entry.duration > maxInp) {
        maxInp = entry.duration;
        recordMetric('INP', maxInp);
      }
    });
    observeType('paint', null, function (entry) {
      if (entry.name === 'first-contentful-paint') recordMetric('FCP', entry.startTime);
    });
    observeType('navigation', null, function (entry) {
      if (typeof entry.responseStart === 'number' && typeof entry.requestStart === 'number' && entry.responseStart >= entry.requestStart) {
        recordMetric('TTFB', entry.responseStart - entry.requestStart);
      }
    });

    function flushCwv() {
      var names = ['LCP', 'INP', 'CLS', 'FCP', 'TTFB'];
      for (var i = 0; i < names.length; i += 1) {
        var metric = names[i];
        if (!hasOwn(cwvValues, metric) || cwvFlushed[metric]) continue;
        cwvFlushed[metric] = true;
        emitAnalyticsDiagnostic('cwv_metric', {
          metric_name: metric,
          metric_value: cwvValues[metric],
          metric_rating: classifyCwvRating(metric, cwvValues[metric]),
          paid_landing: paidFlag
        });
      }
    }

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') flushCwv();
      });
    }
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('pagehide', flushCwv, { once: true });
    }
  }
  installCwvAndErrorTelemetry();

  if (window.__LHI_TEST === true) {
    window.LHIAnalyticsDiagnostics = {
      sanitizeDiagnosticText: sanitizeDiagnosticText,
      classifyCwvRating: classifyCwvRating,
      reportRuntimeError: reportRuntimeError,
      flushAnalyticsDiagnostics: flushAnalyticsDiagnostics
    };
  }

  /* Google Ads "Insurance reality check" conversion wrapper. Defined globally
     so any reality-check CTA can use onclick="gtag_report_conversion(this.href)"
     for tel: / external links, or gtag_report_conversion() (no arg) inside JS
     event handlers. No-ops gracefully on non-prod (gtag is undefined there). */
  window.gtag_report_conversion = function (url) {
    var callback = function () {
      if (typeof url !== 'undefined') {
        window.location = url;
      }
    };
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'conversion', {
        'send_to': 'AW-300112445/a0DbCJLr--EaEL20jY8B',
        'event_callback': callback
      });
    } else if (typeof url !== 'undefined') {
      window.location = url;
    }
    return false;
  };

  function mountMobileSmsStickyDock() {
    if (window.__LHI_TEST || typeof document === 'undefined' || !document.body || !document.querySelector) return;
    if (document.getElementById('lhiMobileSmsDock') || document.getElementById('thanksTitle')) return;
    if (document.querySelector('.lhi-lead-hero') || document.getElementById('lhi-lead-sticky-bar')) return;
    var existingSmsLink = document.querySelector('a[href^="sms:+18636403102"]');
    if (!existingSmsLink) return;
    var smsHref = existingSmsLink.getAttribute('href') || 'sms:+18636403102?body=Hi%20David%2C%20can%20you%20help%20me%20check%20my%20doctors%20and%202027%20health%20plan%20options%3F';

    var style = document.createElement('style');
    style.id = 'lhiMobileSmsDockStyle';
    style.textContent =
      '#lhiMobileSmsDock{display:none}' +
      '@media(max-width:768px){' +
      'body{padding-bottom:74px!important}' +
      '#lhiMobileSmsDock{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:9990;background:#102033;border-top:2px solid #f5b301;padding:8px 10px calc(8px + env(safe-area-inset-bottom,0px));gap:8px;box-shadow:0 -4px 16px rgba(16,32,51,0.28);align-items:center;justify-content:space-between}' +
      '#lhiMobileSmsDock a{flex:1;display:inline-flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;font-family:inherit;font-weight:800;font-size:13.5px;line-height:1.2;padding:11px 8px;border-radius:8px}' +
      '#lhiMobileSmsDock .lhi-dock-sms{background:#f5b301;color:#102033;flex:1.45}' +
      '#lhiMobileSmsDock .lhi-dock-call{background:#1c3554;color:#ffffff;border:1px solid rgba(255,255,255,0.28);flex:1}' +
      '}';
    document.head.appendChild(style);

    var dock = document.createElement('div');
    dock.id = 'lhiMobileSmsDock';
    dock.setAttribute('role', 'region');
    dock.setAttribute('aria-label', 'Quick text or call David Huff');
    dock.innerHTML =
      '<a class="lhi-dock-sms" href="' + smsHref.replace(/"/g, '&quot;') + '" data-lhi-sms-cta="mobile_sticky_sms_dock" data-analytics-label="mobile_sticky_sms_dock">&#x1F4AC; Text David</a>' +
      '<a class="lhi-dock-call" href="tel:+18636403102" data-analytics-label="mobile_sticky_call_dock">&#x1F4DE; (863) 640-3102</a>';
    document.body.appendChild(dock);
  }

  if (!window.__LHI_TEST && typeof document !== 'undefined') {
    if (document.readyState === 'loading' && document.addEventListener) {
      document.addEventListener('DOMContentLoaded', mountMobileSmsStickyDock, { once: true });
    } else {
      mountMobileSmsStickyDock();
    }
  }

  if (window.__LHI_TEST) {
    flushLeadFirstTouchWaiters();
  }
})();

/* LHI_META_AUDIENCE_START */
/*
 * Lakeland Health Insurance — Meta audience PageView loader
 *
 * Default: on for website-audience PageView unless the visitor saves an opt-out
 * or a supported browser privacy signal blocks measurement. The loader queues one
 * standard PageView only when the current production page is in the reviewed path
 * allowlist and carries the exact meta-audience-eligible marker and the
 * URL/referrer pass the remaining gates. First-party
 * attribution is captured first. The reported PageView URL is then origin +
 * pathname only (no query, no hash). Raw utm_campaign, utm_term, and
 * utm_content values still fail closed when they look health-sensitive.
 * Unknown non-UTM query keys, consent, path, and referrer gates stay in
 * place. It never reads form fields or builds custom event data.
 */
(function (w, d) {
  'use strict';

  var PIXEL_ID = '1480756087079484';
  var PIXEL_SCRIPT_SRC = 'https://connect.facebook.net/en_US/fbevents.js';
  var CONSENT_KEY = 'lhi_meta_audience_consent';
  var NOTICE_DISMISSED_KEY = 'lhi_meta_audience_notice_dismissed';
  var LEGACY_OPT_OUT_KEY = 'lhi_meta_audience_opt_out';
  var INITIALIZED_KEY = '__LHI_META_AUDIENCE_INITIALIZED__';
  var PROD_HOSTS = {
    'lakelandhealthinsurance.com': true,
    'www.lakelandhealthinsurance.com': true
  };
  var ELIGIBLE_PATHS = {
    '/': true,
    '/get-help/': true,
    '/quote/': true,
    '/medicare/': true,
    '/medicare-broker-lakeland-fl/': true,
    '/aca-health-insurance-lakeland-fl/': true,
    '/aca-health-insurance-agent-polk-county-fl/': true,
    '/medicare-2027-check/': true,
    '/aca-2027-check/': true,
    '/plans/': true,
    '/thanks.html': true,
    '/blog/orlando-health-watson-clinic-insurance-2026.html': true,
    '/blog/orlando-health-watson-clinic-2027-plan.html': true,
    '/blog/watson-clinic-humana-2027.html': true,
    '/blog/switch-to-medigap-plan-g-non-renewal.html': true,
    '/blog/medicare-advantage-plan-ending-what-now.html': true,
    '/blog/medicare-part-b-giveback-polk-county.html': true,
    '/blog/aca-subsidy-income-limits-florida-2027.html': true,
    '/local-health-insurance-answers/lakeland-regional-unitedhealthcare-2027/': true
  };
  var UTM_QUERY_KEYS = {
    utm_source: true,
    utm_medium: true,
    utm_campaign: true,
    utm_term: true,
    utm_content: true,
    utm_id: true
  };
  var TRACKING_CLICK_QUERY_KEYS = {
    fbclid: true,
    gclid: true,
    gbraid: true,
    wbraid: true,
    msclkid: true
  };
  var UTM_VALUE_MAX_LENGTH = 64;
  var TRUSTED_EXTERNAL_REFERRERS = {
    'facebook.com': true,
    'www.facebook.com': true,
    'm.facebook.com': true,
    'l.facebook.com': true,
    'lm.facebook.com': true,
    'instagram.com': true,
    'www.instagram.com': true,
    'l.instagram.com': true,
    'google.com': true,
    'www.google.com': true,
    'bing.com': true,
    'www.bing.com': true
  };
  var META_SHIM_REFERRERS = {
    'facebook.com': true,
    'www.facebook.com': true,
    'm.facebook.com': true,
    'l.facebook.com': true,
    'lm.facebook.com': true,
    'instagram.com': true,
    'www.instagram.com': true,
    'l.instagram.com': true
  };

  function hasOwn(object, key) {
    return Boolean(object) && Object.prototype.hasOwnProperty.call(object, key);
  }

  function setStatus(state, reason) {
    w.__LHI_META_AUDIENCE_STATUS__ = {
      state: state,
      reason: reason
    };
    if (typeof w.lhiEmitAnalyticsDiagnostic === 'function' &&
        (state === 'skipped' || state === 'blocked') &&
        reason && reason !== 'non-production-host' && reason !== 'already-initialized') {
      try {
        w.lhiEmitAnalyticsDiagnostic('lhi_meta_skip_reason', {
          skip_state: state,
          skip_reason: reason,
          path: normalizePath(w.location && w.location.pathname) || '/'
        });
      } catch (_) {}
    }
  }

  function normalizePath(pathname) {
    var path = String(pathname || '/').split(/[?#]/, 1)[0].toLowerCase();
    if (path.charAt(0) !== '/') return '';
    path = path.replace(/\/index\.html$/i, '/');
    if (path !== '/' && path.charAt(path.length - 1) !== '/' && !/\.[a-z0-9]+$/i.test(path)) {
      path += '/';
    }
    return path;
  }

  function hasEligibilityMarker() {
    if (!d.querySelector) return false;
    return Boolean(d.querySelector('meta[name="meta-audience-eligible"][content="pageview"]'));
  }

  function looksSensitive(value) {
    var text = String(value || '');
    if (!text || /[\u0000-\u001f\u007f@]/.test(text)) return true;
    if (/(?:\d[\s().-]*){7,}/.test(text)) return true;
    if (/(?:^|\D)\d{5}(?:-\d{4})?(?:\D|$)/.test(text)) return true;
    return /(?:cancer|oncolog|diabet|diagnos|condition|mental|medicaid|medicare|subsid|income|provider|prescription|pharmacy|pregnan|tobacco|eligib|enroll|application|policy|plan[_ -]?id|member|hiv|insulin|anxiety|depress|glp-?1|ozempic|wegovy|mounjaro|dialysis|opioid|chemo|alzheimer|dementia|copd|stroke|(?:^|[^a-z])heart(?:[-_](?:disease|attack|failure)|(?![a-z-]))|(?:^|[^a-z])disab(?:ilit|led))/i.test(text);
  }

  function sanitizeUtmValue(value) {
    var text = String(value || '').trim().toLowerCase();
    if (!text) return null;
    if (/^(?:cid|aid|adid|adset)_\d{8,20}$/.test(text)) {
      return text.length <= UTM_VALUE_MAX_LENGTH ? text : text.slice(0, UTM_VALUE_MAX_LENGTH);
    }
    if (/@|(?:\d[\s().-]*){7,}/.test(text)) return null;
    text = text.replace(/[^a-z0-9_-]/g, '').slice(0, UTM_VALUE_MAX_LENGTH);
    return text || null;
  }

  function approvedCampaignSlug(value) {
    var text = String(value || '').trim().toLowerCase();
    if (!text || text.length > 80) return null;
    if (/^(?:cid|aid|adid|adset)_\d{8,20}$/.test(text)) return text;
    if (/@|(?:\d[\s().-]*){7,}/.test(text)) return null;
    return /^[a-z0-9][a-z0-9._~-]*$/.test(text) ? text : null;
  }

  function approvedCampaignTermValue(value) {
    var text = String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!text || text.length > 80) return null;
    if (/@|(?:\d[\s().-]*){7,}/.test(text)) return null;
    return /^[a-z0-9][a-z0-9 ._~+\-]*$/.test(text) ? text : null;
  }

  function approvedTrackingClickId(value, minLength) {
    var text = String(value || '').trim();
    if (!text || text.length > 512 || /@|(?:\d[\s().-]*){7,}/.test(text)) return false;
    if (text.length < minLength) return false;
    return /^[A-Za-z0-9._~-]+$/.test(text);
  }

  function approvedQueryValue(key, value) {
    var text = String(value || '');
    if (hasOwn(TRACKING_CLICK_QUERY_KEYS, key)) {
      if (key === 'fbclid') return approvedTrackingClickId(text, 20);
      if (key === 'gclid') return approvedTrackingClickId(text, 10);
      return approvedTrackingClickId(text, 8);
    }
    if (key === 'gad_campaignid') {
      return /^\d{1,20}$/.test(String(text || '').trim());
    }
    if (key === 'gad_source') {
      return /^\d{1,5}$/.test(String(text || '').trim());
    }
    if (key === 'hsa_acc' || key === 'hsa_cam' || key === 'hsa_grp' || key === 'hsa_ad' || key === 'hsa_ver' || key === 'hsa_la' || key === 'hsa_ol' || key === 'campaign_id' || key === 'adset_id' || key === 'ad_id') {
      return /^\d{1,24}$/.test(String(text || '').trim());
    }
    if (key === 'hsa_src' || key === 'hsa_net' || key === 'hsa_mt' || key === 'hsa_tgt' || key === 'hsa_kw' || key === 'placement' || key === 'site_source_name' || key === 'fb_source') {
      if (looksSensitive(text)) return false;
      return /^(?:\[site_source_name\]|[a-z0-9][a-z0-9._~:\[\]-]{0,63})$/i.test(String(text || '').trim());
    }
    if (key === 'brid') {
      return approvedTrackingClickId(text, 6);
    }
    if (key === 'zip_code') {
      return /^\d{5}$/.test(text);
    }
    if (key === 'lang') {
      return normalizePath(w.location.pathname) === '/get-help/' && text === 'es';
    }
    if (key === 'state' || key === 'coverage_state') {
      return /^[A-Za-z]{2}$/.test(String(text || '').trim());
    }
    if (key === 'intent' || key === 'source_page_key' || key === 'source_cta_key') {
      return Boolean(approvedCampaignSlug(text));
    }
    if (key === 'ref') {
      if (looksSensitive(text)) return false;
      return Boolean(approvedCampaignSlug(text));
    }
    if (hasOwn(UTM_QUERY_KEYS, key)) {
      if (key === 'utm_id') {
        return /^\d{1,20}$/.test(String(text || '').trim());
      }
      if ((key === 'utm_campaign' || key === 'utm_content') && /^(?:cid|aid|adid|adset)_\d{8,20}$/i.test(String(text || '').trim())) {
        return Boolean(sanitizeUtmValue(text));
      }
      if (looksSensitive(text)) return false;
      if (key === 'utm_term') return Boolean(approvedCampaignTermValue(text));
      return Boolean(sanitizeUtmValue(text));
    }
    if (looksSensitive(text)) return false;
    return false;
  }

  function hasApprovedQuery(search) {
    var raw = String(search || '');
    if (!raw) return true;
    if (raw === '?' || raw.charAt(0) !== '?' || raw.length > 2048 || typeof w.URLSearchParams !== 'function') {
      return false;
    }

    try {
      decodeURIComponent(raw.replace(/\+/g, '%20'));
    } catch (_) {
      return false;
    }

    var approved = true;
    var count = 0;
    var seen = {};
    var params = new w.URLSearchParams(raw);
    params.forEach(function (value, key) {
      count += 1;
      if (hasOwn(seen, key) || !approvedQueryValue(key, value)) {
        approved = false;
      }
      seen[key] = true;
    });
    return approved && count > 0;
  }

  function hasApprovedReferrer(rawReferrer) {
    var raw = String(rawReferrer || '');
    if (!raw) return true;
    if (/^android-app:\/\/(?:com\.facebook\.katana|com\.instagram\.android|com\.google\.android\.googlequicksearchbox)\/?$/i.test(raw)) {
      return true;
    }
    if (typeof w.URL !== 'function' || !w.location) return false;

    try {
      var referrer = new w.URL(raw, w.location.origin);
      if (referrer.username || referrer.password || referrer.hash) return false;
      var referrerHost = String(referrer.hostname || '').toLowerCase();
      var currentHost = String((w.location && w.location.hostname) || '').toLowerCase();
      var currentProto = (w.location && w.location.protocol) || 'https:';
      var sameSiteOrigin = referrer.origin === w.location.origin ||
        (referrer.protocol === currentProto &&
         !referrer.port &&
         hasOwn(PROD_HOSTS, referrerHost) &&
         hasOwn(PROD_HOSTS, currentHost));
      if (sameSiteOrigin) {
        if (referrer.search) return false;
        var path = normalizePath(referrer.pathname);
        return hasOwn(ELIGIBLE_PATHS, path);
      }
      if ((referrer.protocol !== 'https:' && referrer.protocol !== 'http:') || referrer.port) {
        return false;
      }
      var host = referrer.hostname.toLowerCase();
      if (!hasOwn(TRUSTED_EXTERNAL_REFERRERS, host)) return false;
      if (hasOwn(META_SHIM_REFERRERS, host)) {
        return referrer.pathname === '/' || referrer.pathname === '/l.php';
      }
      return !referrer.search && referrer.pathname === '/';
    } catch (_) {
      return false;
    }
  }

  function readCookieState(name) {
    var cookieText;
    try {
      cookieText = String(d.cookie || '');
    } catch (_) {
      return { state: 'unavailable' };
    }

    var prefix = name + '=';
    var parts = cookieText.split(';');
    var matches = [];
    for (var i = 0; i < parts.length; i += 1) {
      var part = parts[i].trim();
      if (part.indexOf(prefix) !== 0) continue;
      matches.push(part.slice(prefix.length));
    }
    if (!matches.length) return { state: 'absent' };
    if (matches.length !== 1 || !matches[0] || matches[0].length > 128) return { state: 'invalid' };

    try {
      return { state: 'value', value: decodeURIComponent(matches[0]) };
    } catch (_) {
      return { state: 'invalid' };
    }
  }

  function readStorageState(name) {
    try {
      if (!w.localStorage || typeof w.localStorage.getItem !== 'function') {
        return { state: 'unavailable' };
      }
      var value = w.localStorage.getItem(name);
      return value == null ? { state: 'absent' } : { state: 'value', value: String(value) };
    } catch (_) {
      return { state: 'unavailable' };
    }
  }

  function privacySignalDecision() {
    var nav = w.navigator;
    if (!nav) return { allowed: false, reason: 'privacy-state-unavailable' };
    if (nav.globalPrivacyControl === true) return { allowed: false, reason: 'global-privacy-control' };
    if (nav.globalPrivacyControl !== undefined && nav.globalPrivacyControl !== false) {
      return { allowed: false, reason: 'privacy-state-uncertain' };
    }

    var signals = [nav.doNotTrack, w.doNotTrack, nav.msDoNotTrack];
    for (var i = 0; i < signals.length; i += 1) {
      var signal = signals[i];
      if (signal == null || signal === '' || signal === 'unspecified' || signal === '0' || signal === 0 || signal === false) {
        continue;
      }
      if (signal === '1' || signal === 1 || signal === true || String(signal).toLowerCase() === 'yes') {
        return { allowed: false, reason: 'browser-opt-out-signal' };
      }
      return { allowed: false, reason: 'privacy-state-uncertain' };
    }
    return { allowed: true, reason: 'no-browser-opt-out' };
  }

  function privacyDecision() {
    var signalDecision = privacySignalDecision();
    if (!signalDecision.allowed) return signalDecision;

    var stored = readStorageState(CONSENT_KEY);
    var cookie = readCookieState(CONSENT_KEY);
    var legacyStored = readStorageState(LEGACY_OPT_OUT_KEY);
    var legacyCookie = readCookieState(LEGACY_OPT_OUT_KEY);
    var states = [stored, cookie, legacyStored, legacyCookie];
    for (var i = 0; i < states.length; i += 1) {
      if (states[i].state === 'unavailable') return { allowed: false, reason: 'privacy-storage-unavailable' };
      if (states[i].state === 'invalid') return { allowed: false, reason: 'preference-state-uncertain' };
    }

    if (legacyStored.state === 'value' || legacyCookie.state === 'value') {
      if ((legacyStored.state === 'value' && legacyStored.value !== '1') ||
          (legacyCookie.state === 'value' && legacyCookie.value !== '1')) {
        return { allowed: false, reason: 'preference-state-uncertain' };
      }
      return { allowed: false, reason: 'visitor-declined' };
    }

    if (stored.state === 'value' && stored.value === 'denied') {
      return { allowed: false, reason: 'visitor-declined' };
    }
    if (cookie.state === 'value' && cookie.value === 'denied') {
      return { allowed: false, reason: 'visitor-declined' };
    }
    if (stored.state === 'value' && cookie.state === 'value' && stored.value !== cookie.value) {
      return { allowed: false, reason: 'preference-state-uncertain' };
    }
    if (stored.state === 'value' && cookie.state === 'absent') {
      return { allowed: false, reason: 'preference-state-uncertain' };
    }
    if (cookie.state === 'value' && stored.state === 'absent') {
      return { allowed: false, reason: 'preference-state-uncertain' };
    }
    if (stored.state === 'value' && stored.value === 'granted') {
      return { allowed: true, reason: 'explicit-site-consent' };
    }
    if (cookie.state === 'value' && cookie.value === 'granted') {
      return { allowed: true, reason: 'explicit-site-consent' };
    }
    if (stored.state === 'absent' && cookie.state === 'absent') {
      return { allowed: true, reason: 'default-allow' };
    }
    return { allowed: false, reason: 'preference-state-uncertain' };
  }

  function setConsentPreference(value) {
    if (value !== 'granted' && value !== 'denied') return false;
    try {
      if (!w.localStorage) return false;
      w.localStorage.setItem(CONSENT_KEY, value);
      w.localStorage.removeItem(LEGACY_OPT_OUT_KEY);

      var secure = w.location && w.location.protocol === 'https:' ? '; Secure' : '';
      d.cookie = CONSENT_KEY + '=' + value + '; Max-Age=31536000; Path=/; SameSite=Lax' + secure;
      d.cookie = LEGACY_OPT_OUT_KEY + '=; Max-Age=0; Path=/; SameSite=Lax' + secure;
      var decision = privacyDecision();
      return value === 'granted' ? decision.allowed : decision.reason === 'visitor-declined';
    } catch (_) {
      return false;
    }
  }

  function preferenceMessage(decision) {
    if (decision.allowed) {
      if (decision.reason === 'default-allow') {
        return 'Meta PageView measurement is on by default on reviewed eligible pages until you opt out.';
      }
      return 'Meta PageView is allowed on reviewed eligible pages in this browser.';
    }
    if (decision.reason === 'visitor-declined') return 'Meta website-audience measurement is off for this browser.';
    if (decision.reason === 'global-privacy-control' || decision.reason === 'browser-opt-out-signal') {
      return 'A browser privacy signal keeps Meta measurement off.';
    }
    return 'Meta measurement remains off because the preference state cannot be confirmed.';
  }

  function readNoticeDismissed() {
    var stored = readStorageState(NOTICE_DISMISSED_KEY);
    return stored.state === 'value' && stored.value === '1';
  }

  function setNoticeDismissed() {
    try {
      if (!w.localStorage || typeof w.localStorage.setItem !== 'function') return false;
      w.localStorage.setItem(NOTICE_DISMISSED_KEY, '1');
      return true;
    } catch (_) {
      return false;
    }
  }

  function isReviewedEligiblePath() {
    if (!w.location) return false;
    var path = normalizePath(w.location.pathname);
    return hasOwn(ELIGIBLE_PATHS, path) && hasEligibilityMarker();
  }

  function isReviewedEligibleSurface() {
    if (!w.location || !hasOwn(PROD_HOSTS, String(w.location.hostname || '').toLowerCase())) return false;
    return isReviewedEligiblePath();
  }

  function shouldShowMetaNotice() {
    var decision = privacyDecision();
    if (!decision.allowed || decision.reason !== 'default-allow') return false;
    if (readNoticeDismissed()) return false;
    if (isReviewedEligiblePath()) return true;
    var existing = d.getElementById('metaAudienceConsentPrompt');
    return Boolean(existing && String(existing.className || '').indexOf('meta-audience-notice') >= 0);
  }

  function ensureMetaNoticeShell() {
    if (!d.body || !d.createElement) return null;
    var prompt = d.getElementById('metaAudienceConsentPrompt');
    if (prompt) return prompt;
    if (!shouldShowMetaNotice()) return null;

    prompt = d.createElement('div');
    prompt.id = 'metaAudienceConsentPrompt';
    prompt.className = 'meta-audience-notice';
    prompt.setAttribute('role', 'region');
    prompt.setAttribute('aria-label', 'Ad measurement notice');

    var copy = d.createElement('p');
    copy.textContent = 'We use cookies and the Meta pixel to measure our ads.';
    prompt.appendChild(copy);

    var actions = d.createElement('div');
    actions.className = 'meta-audience-notice-actions';

    var optOutButton = d.createElement('button');
    optOutButton.type = 'button';
    optOutButton.id = 'metaAudienceOptOut';
    optOutButton.textContent = 'Opt out';
    actions.appendChild(optOutButton);

    var okButton = d.createElement('button');
    okButton.type = 'button';
    okButton.id = 'metaAudienceNoticeOk';
    okButton.className = 'secondary';
    okButton.textContent = 'OK';
    actions.appendChild(okButton);

    prompt.appendChild(actions);
    d.body.appendChild(prompt);
    return prompt;
  }

  function configurePrivacyControls() {
    if (!d.getElementById) return;
    ensureMetaNoticeShell();
    var optOutButton = d.getElementById('metaAudienceOptOut');
    var okButton = d.getElementById('metaAudienceNoticeOk');
    var optInButton = d.getElementById('metaAudienceOptIn');
    var status = d.getElementById('metaAudiencePreferenceStatus');
    var prompt = d.getElementById('metaAudienceConsentPrompt');

    function renderPreference(decision) {
      if (status) status.textContent = preferenceMessage(decision);
      var showNotice = shouldShowMetaNotice();
      if (prompt) {
        prompt.hidden = !showNotice;
      }
      if (d.body) {
        if (d.body.classList && typeof d.body.classList.toggle === 'function') {
          d.body.classList.toggle('lhi-meta-notice-visible', showNotice);
        } else if (showNotice) {
          var bodyClass = String(d.body.className || '');
          if (bodyClass.indexOf('lhi-meta-notice-visible') < 0) {
            d.body.className = (bodyClass + ' lhi-meta-notice-visible').trim();
          }
        } else {
          d.body.className = String(d.body.className || '')
            .replace(/\blhi-meta-notice-visible\b/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        }
      }
    }

    if (optOutButton && !optOutButton.__lhiMetaBound) {
      optOutButton.__lhiMetaBound = true;
      optOutButton.addEventListener('click', function () {
        setConsentPreference('denied');
        setNoticeDismissed();
        renderPreference(privacyDecision());
      });
    }
    if (okButton && !okButton.__lhiMetaBound) {
      okButton.__lhiMetaBound = true;
      okButton.addEventListener('click', function () {
        setNoticeDismissed();
        renderPreference(privacyDecision());
      });
    }
    if (optInButton && !optInButton.__lhiMetaBound) {
      optInButton.__lhiMetaBound = true;
      optInButton.addEventListener('click', function () {
        setConsentPreference('granted');
        setNoticeDismissed();
        renderPreference(privacyDecision());
      });
    }

    renderPreference(privacyDecision());
  }

  function approvedClickID(value) {
    var text = String(value || '').trim();
    if (!text || text.length > 512) return '';
    return /^[a-z0-9._~-]+$/i.test(text) ? text : '';
  }

  function approvedGoogleCampaignID(value) {
    var text = String(value || '').trim();
    return /^\d{1,20}$/.test(text) ? text : '';
  }

  function persistAttributionCookieFromLocation() {
    if (!w.location || typeof w.URLSearchParams !== 'function' || typeof JSON === 'undefined') return;
    var qs = new w.URLSearchParams(String(w.location.search || ''));
    var stored = {};
    try {
      stored = JSON.parse((function () {
        var cookieText;
        try { cookieText = String(d.cookie || ''); } catch (_) { return '{}'; }
        var prefix = 'lhi_attr=';
        var parts = cookieText.split(';');
        for (var i = 0; i < parts.length; i += 1) {
          var part = parts[i].trim();
          if (part.indexOf(prefix) === 0) {
            try { return decodeURIComponent(part.slice(prefix.length)); } catch (_) { return '{}'; }
          }
        }
        return '{}';
      })() || '{}');
    } catch (_) {
      stored = {};
    }
    if (!stored || typeof stored !== 'object') stored = {};

    var next = {};
    var changed = false;
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (key) {
      var previous = key === 'utm_term' ? approvedCampaignTermValue(stored[key]) : sanitizeUtmValue(stored[key]);
      var incoming = key === 'utm_term' ? approvedCampaignTermValue(qs.get(key)) : sanitizeUtmValue(qs.get(key));
      if (previous) next[key] = previous;
      if (incoming) {
        next[key] = incoming;
        changed = true;
      }
    });
    ['gclid', 'gbraid', 'wbraid', 'gad_campaignid'].forEach(function (key) {
      var approve = key === 'gad_campaignid' ? approvedGoogleCampaignID : approvedClickID;
      var previous = approve(stored[key]);
      var incoming = approve(qs.get(key));
      var previousFirst = approve(stored['first_' + key]);
      if (previous) next[key] = previous;
      if (previousFirst) next['first_' + key] = previousFirst;
      if (incoming) {
        next[key] = incoming;
        if (!next['first_' + key]) next['first_' + key] = incoming;
        changed = true;
      } else if (next[key] && !next['first_' + key]) {
        next['first_' + key] = next[key];
        changed = true;
      }
    });
    if (!changed && JSON.stringify(stored) === JSON.stringify(next)) return;

    var days = next.gclid || next.gbraid || next.wbraid || next.gad_campaignid ? 90 : 30;
    var secure = w.location.protocol === 'https:' ? '; Secure' : '';
    var expires = '';
    try {
      var dt = new Date();
      dt.setTime(dt.getTime() + days * 86400000);
      expires = '; expires=' + dt.toUTCString();
    } catch (_) {}
    try {
      d.cookie = 'lhi_attr=' + encodeURIComponent(JSON.stringify(next)) + expires + '; path=/; SameSite=Lax' + secure;
    } catch (_) {}
  }

  function snapshotLandingQuery() {
    var search = String(w.location && w.location.search || '');
    var pathname = String(w.location && w.location.pathname || '/');
    if (w.LHILandingQuery && w.LHILandingQuery.search != null && w.LHILandingQuery.pathname === pathname) {
      return w.LHILandingQuery;
    }
    var snapshot = { search: search, pathname: pathname };
    w.LHILandingQuery = snapshot;
    try {
      if (w.sessionStorage && typeof w.sessionStorage.setItem === 'function') {
        w.sessionStorage.setItem('lhi_landing_query', JSON.stringify(snapshot));
      }
    } catch (_) {}
    return snapshot;
  }

  function persistMetaBrowserCookiesFromLocation() {
    if (!w.location || typeof w.URLSearchParams !== 'function') return;
    try {
      var qs = new w.URLSearchParams(String(w.location.search || ''));
      var rawFbclid = String(qs.get('fbclid') || '').trim();
      var nowMs = Date.now();
      var secure = w.location.protocol === 'https:' ? '; Secure' : '';
      var expires = '';
      try {
        var dt = new Date();
        dt.setTime(nowMs + 90 * 86400000);
        expires = '; expires=' + dt.toUTCString();
      } catch (_) {}
      var suffix = expires + '; path=/; SameSite=Lax' + secure;

      if (rawFbclid && approvedTrackingClickId(rawFbclid, 20) && /^[A-Za-z0-9._~-]+$/.test(rawFbclid)) {
        d.cookie = '_fbc=fb.1.' + nowMs + '.' + rawFbclid + suffix;
      }
      var existingFbp = readCookieState('_fbp');
      if (existingFbp.state === 'absent') {
        var rand = String(Math.floor(1000000000 + Math.random() * 9000000000));
        d.cookie = '_fbp=fb.1.' + nowMs + '.' + rand + suffix;
      }
    } catch (_) {}
  }

  function captureFirstPartyAttribution() {
    snapshotLandingQuery();
    persistMetaBrowserCookiesFromLocation();
    if (w.LHI && typeof w.LHI.getAttribution === 'function') {
      try { w.LHI.getAttribution(); } catch (_) {}
    } else {
      persistAttributionCookieFromLocation();
    }
    if (w.LHIGetHelpIntake && typeof w.LHIGetHelpIntake.initAttribution === 'function') {
      try { w.LHIGetHelpIntake.initAttribution(); } catch (_) {}
    }
  }

  function reportedPageUrl() {
    return String(w.location && w.location.origin || '') + String(w.location && w.location.pathname || '/');
  }

  function stripLocationForPixel() {
    var clean = reportedPageUrl();
    try {
      if (w.history && typeof w.history.replaceState === 'function') {
        w.history.replaceState(w.history.state || null, '', clean);
      }
    } catch (_) {}
    return !String(w.location && w.location.search || '') && !String(w.location && w.location.hash || '');
  }

  var metaPhoneClickSent = false;
  var metaMessageStartSent = false;

  function metaLoaderActive() {
    return Boolean(w[INITIALIZED_KEY] && typeof w.fbq === 'function');
  }

  function mintMetaClickEventId(prefix) {
    var random = '';
    try {
      if (w.crypto && typeof w.crypto.getRandomValues === 'function') {
        var bytes = new Uint8Array(8);
        w.crypto.getRandomValues(bytes);
        random = Array.prototype.map.call(bytes, function (byte) {
          return ('0' + byte.toString(16)).slice(-2);
        }).join('');
      }
    } catch (_) {}
    if (!random) random = String(Date.now()) + String(Math.floor(Math.random() * 1e9));
    return prefix + random.replace(/[^a-z0-9]/gi, '').slice(0, 32).toLowerCase();
  }

  function sendMetaEventBeacon(payload) {
    if (!w.navigator || typeof w.navigator.sendBeacon !== 'function') return;
    try {
      var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      w.navigator.sendBeacon('/api/meta-event', blob);
    } catch (_) {}
  }

  function trackMetaCustomEvent(eventName, eventID) {
    if (
      eventName !== 'form_submit_complete' &&
      eventName !== 'phone_click' &&
      eventName !== 'message_start' &&
      eventName !== 'sms_cta_click'
    ) {
      return false;
    }
    if (!metaLoaderActive() || !eventID) return false;
    w.fbq('trackSingleCustom', PIXEL_ID, eventName, {}, { eventID: eventID });
    return true;
  }

  w.lhiTrackMetaFormSubmitComplete = function (eventID) {
    return trackMetaCustomEvent('form_submit_complete', String(eventID || '').trim());
  };

  w.lhiTrackMetaPhoneClick = function () {
    if (metaPhoneClickSent) return false;
    var eventID = mintMetaClickEventId('lhi_ph_');
    if (!trackMetaCustomEvent('phone_click', eventID)) return false;
    metaPhoneClickSent = true;
    sendMetaEventBeacon({
      name: 'phone_click',
      event_id: eventID,
      path: normalizePath(w.location && w.location.pathname)
    });
    return true;
  };

  w.lhiTrackMetaMessageStart = function () {
    if (metaMessageStartSent) return false;
    var eventID = mintMetaClickEventId('lhi_ms_');
    if (!trackMetaCustomEvent('message_start', eventID)) return false;
    metaMessageStartSent = true;
    sendMetaEventBeacon({
      name: 'message_start',
      event_id: eventID,
      path: normalizePath(w.location && w.location.pathname)
    });
    return true;
  };

  var metaSmsCtaClickSent = false;

  w.lhiTrackMetaSmsCtaClick = function () {
    if (metaSmsCtaClickSent) return false;
    var eventID = mintMetaClickEventId('lhi_smc_');
    if (!trackMetaCustomEvent('sms_cta_click', eventID)) return false;
    metaSmsCtaClickSent = true;
    sendMetaEventBeacon({
      name: 'sms_cta_click',
      event_id: eventID,
      path: normalizePath(w.location && w.location.pathname)
    });
    return true;
  };

  function installFbq() {
    var queue = function () {
      if (queue.callMethod) queue.callMethod.apply(queue, arguments);
      else queue.queue.push(arguments);
    };
    w._fbq = queue;
    queue.push = queue;
    queue.loaded = true;
    queue.version = '2.0';
    queue.queue = [];
    w.fbq = queue;

    w.fbq.disablePushState = true;
    w.fbq('consent', 'grant');
    w.fbq('set', 'autoConfig', false, PIXEL_ID);
    w.fbq('init', PIXEL_ID);
    w.fbq('trackSingle', PIXEL_ID, 'PageView');

    var script = d.createElement('script');
    script.async = true;
    script.src = PIXEL_SCRIPT_SRC;
    script.onload = function () { setStatus('active', 'pageview-sent'); };
    script.onerror = function () { setStatus('blocked', 'meta-script-unavailable'); };
    d.head.appendChild(script);
  }

  function preparePrivacyControls() {
    configurePrivacyControls();
  }

  function initialize() {
    if (w[INITIALIZED_KEY]) {
      setStatus('skipped', 'already-initialized');
      return false;
    }
    if (!w.location || !hasOwn(PROD_HOSTS, String(w.location.hostname || '').toLowerCase())) {
      setStatus('skipped', 'non-production-host');
      return false;
    }
    if (PIXEL_ID !== '1480756087079484') {
      setStatus('skipped', 'invalid-configuration');
      return false;
    }

    var privacy = privacyDecision();
    var capturedFirstParty = false;
    if (privacy.allowed && !w.fbq && !w._fbq) {
      captureFirstPartyAttribution();
      capturedFirstParty = true;
    }

    var path = normalizePath(w.location.pathname);
    if (!hasOwn(ELIGIBLE_PATHS, path) || !hasEligibilityMarker()) {
      setStatus('skipped', 'page-not-eligible');
      return false;
    }
    if (String(w.location.hash || '')) {
      setStatus('skipped', 'fragment-rejected');
      return false;
    }
    if (!hasApprovedReferrer(d.referrer)) {
      setStatus('skipped', 'referrer-rejected');
      return false;
    }
    if (!hasApprovedQuery(w.location.search)) {
      setStatus('skipped', 'query-rejected');
      return false;
    }

    if (!privacy.allowed) {
      setStatus('skipped', privacy.reason);
      return false;
    }
    if (w.fbq || w._fbq) {
      setStatus('skipped', 'preexisting-meta-runtime');
      return false;
    }

    if (!capturedFirstParty) {
      captureFirstPartyAttribution();
    }
    if (!stripLocationForPixel()) {
      setStatus('skipped', 'query-not-stripped');
      return false;
    }

    w[INITIALIZED_KEY] = true;
    w.__LHI_META_AUDIENCE_STATUS__ = {
      state: 'queued',
      reason: 'standard-pageview-only',
      page_url: reportedPageUrl()
    };
    installFbq();
    return true;
  }

  function hasPaidAdClickSignal() {
    var search = String(w.location && w.location.search || '');
    if (!search) return false;
    return /[?&](?:fbclid|gclid|gbraid|wbraid|msclkid)=|[?&]utm_medium=paid(?:_social)?(?:&|$)/i.test(search);
  }

  preparePrivacyControls();
  if (!hasPaidAdClickSignal() && typeof w.LHI_scheduleAfterInteractive === 'function') {
    w.LHI_scheduleAfterInteractive(initialize);
  } else {
    initialize();
  }

  if (w.__LHI_TEST === true) {
    w.__LHI_META_AUDIENCE_TEST__ = {
      trackMetaCustomEvent: trackMetaCustomEvent,
      privacyDecision: privacyDecision,
      normalizePath: normalizePath,
      ELIGIBLE_PATHS: ELIGIBLE_PATHS
    };
  }
})(window, document);
/* LHI_META_AUDIENCE_END */

(function (w) {
  'use strict';
  var ACTIVE_META_DATASET_ID = '1480756087079484';
  var sentMetaLeadIds = {};

  function validVerifiedEventId(value) {
    var text = String(value || '').trim();
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(text)) {
      return text.toLowerCase();
    }
    if (/^lhi_book_[a-z0-9]{6,24}_[a-z0-9]{4,16}$/i.test(text)) {
      return text.toLowerCase();
    }
    return '';
  }

  /* Fires Meta Pixel standard Lead ONLY after a verified 200 OK submission response
     from /api/lead on dataset 1480756087079484 — never on initial page load. */
  w.lhiTrackMetaLead = function (eventID) {
    var cleanId = validVerifiedEventId(eventID);
    if (!cleanId || sentMetaLeadIds[cleanId]) return false;
    if (w.__LHI_META_AUDIENCE_INITIALIZED__ !== true || typeof w.fbq !== 'function') return false;
    sentMetaLeadIds[cleanId] = true;
    w.fbq('trackSingle', ACTIVE_META_DATASET_ID, 'Lead', {}, { eventID: cleanId });
    return true;
  };
})(window);
