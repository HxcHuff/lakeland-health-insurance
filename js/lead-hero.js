(function (w, d) {
  'use strict';

  if (w.__LHI_LEAD_HERO_LOADED__) return;
  w.__LHI_LEAD_HERO_LOADED__ = true;

  var STICKY_CLASS = 'lhi-lead-sticky';
  var BODY_ACTIVE = 'lhi-lead-sticky-active';
  var BODY_FORM_IN_VIEW = 'lhi-lead-form-in-view';
  var SCROLL_EXTRA_DEFAULT = 32;
  var SCROLL_EXTRA_SEASONAL = 68;
  var PHONE_DISPLAY = '(863) 640-3102';
  var PHONE_HREF = 'tel:+18636403102';
  var LICENSED_MEDICARE_STATES = {
    AL: true,
    AZ: true,
    FL: true,
    GA: true,
    IA: true,
    IN: true,
    KS: true,
    LA: true,
    MD: true,
    MI: true,
    MO: true,
    MS: true,
    NC: true,
    NE: true,
    NJ: true,
    OH: true,
    OK: true,
    SC: true,
    TN: true,
    TX: true,
    VA: true,
    WA: true,
    WV: true
  };

  function medicareCoverageStateFromQuery() {
    try {
      var code = String(new URLSearchParams(w.location.search || '').get('state') || '').trim().toUpperCase();
      return code.length === 2 ? code : '';
    } catch (e) {
      return '';
    }
  }

  function isOutOfStateMedicareCoverageState(code) {
    if (!code) return false;
    return !Object.prototype.hasOwnProperty.call(LICENSED_MEDICARE_STATES, code);
  }

  function syncMedicareScopeNotes() {
    var state = medicareCoverageStateFromQuery();
    var show = isOutOfStateMedicareCoverageState(state);
    d.querySelectorAll('#outOfStateMedicareNote').forEach(function (note) {
      note.hidden = !show;
    });
  }

  function showLeadStatus(form, message) {
    var status = form.querySelector('[data-lhi-lead-status]');
    if (status) status.textContent = message || '';
  }

  function stampInitialLeadSpamGuard(form) {
    if (!form) return;
    var startedInput = form.querySelector('input[name="started_at"]');
    if (startedInput && !String(startedInput.value || '').trim()) {
      var navOffset = w.performance && typeof w.performance.now === 'function'
        ? Math.max(0, Math.round(w.performance.now()))
        : 0;
      var startedAt = String(Date.now() - navOffset);
      startedInput.value = startedAt;
      var humanInput = form.querySelector('input[name="human_check"]');
      if (humanInput && typeof w.btoa === 'function') {
        try {
          humanInput.value = w.btoa(startedAt + ':lakeland-human');
        } catch (e) {}
      }
    }
  }

  function ensureFunnelScriptLoaded() {
    if (w.LHI || d.querySelector('script[src*="/js/funnel.js"]')) return;
    var script = d.createElement('script');
    script.src = '/js/funnel.js?v=20261112-audit-release-v1';
    script.defer = true;
    (d.head || d.documentElement).appendChild(script);
  }

  function zipToStateCode(rawZip) {
    var digits = String(rawZip || '').replace(/\D/g, '').slice(0, 5);
    if (digits.length !== 5) return '';
    if (digits === '06390') return 'NY';
    var p = parseInt(digits.slice(0, 3), 10);
    if (p === 5 || (p >= 100 && p <= 149)) return 'NY';
    if (p >= 10 && p <= 27) return 'MA';
    if (p >= 28 && p <= 29) return 'RI';
    if (p >= 30 && p <= 38) return 'NH';
    if (p >= 39 && p <= 49) return 'ME';
    if (p >= 50 && p <= 59) return 'VT';
    if (p >= 60 && p <= 69) return 'CT';
    if (p >= 70 && p <= 89) return 'NJ';
    if (p >= 150 && p <= 196) return 'PA';
    if (p >= 197 && p <= 199) return 'DE';
    if (p === 200 || (p >= 202 && p <= 205) || p === 569) return 'DC';
    if (p === 201 || (p >= 220 && p <= 246)) return 'VA';
    if (p >= 206 && p <= 219) return 'MD';
    if (p >= 247 && p <= 268) return 'WV';
    if (p >= 270 && p <= 289) return 'NC';
    if (p >= 290 && p <= 299) return 'SC';
    if ((p >= 300 && p <= 319) || p === 398 || p === 399) return 'GA';
    if (p >= 320 && p <= 349) return 'FL';
    if (p >= 350 && p <= 369) return 'AL';
    if (p >= 370 && p <= 385) return 'TN';
    if (p >= 386 && p <= 397) return 'MS';
    if (p >= 400 && p <= 427) return 'KY';
    if (p >= 430 && p <= 459) return 'OH';
    if (p >= 460 && p <= 479) return 'IN';
    if (p >= 480 && p <= 499) return 'MI';
    if (p >= 500 && p <= 528) return 'IA';
    if (p >= 530 && p <= 549) return 'WI';
    if (p >= 550 && p <= 567) return 'MN';
    if (p >= 570 && p <= 577) return 'SD';
    if (p >= 580 && p <= 588) return 'ND';
    if (p >= 590 && p <= 599) return 'MT';
    if (p >= 600 && p <= 629) return 'IL';
    if (p >= 630 && p <= 658) return 'MO';
    if (p >= 660 && p <= 679) return 'KS';
    if (p >= 680 && p <= 693) return 'NE';
    if (p >= 700 && p <= 714) return 'LA';
    if (p >= 716 && p <= 729) return 'AR';
    if (p === 733 || (p >= 750 && p <= 799) || p === 885) return 'TX';
    if (p >= 730 && p <= 749) return 'OK';
    if (p >= 800 && p <= 816) return 'CO';
    if (p >= 820 && p <= 831) return 'WY';
    if (p >= 832 && p <= 838) return 'ID';
    if (p >= 840 && p <= 847) return 'UT';
    if (p >= 850 && p <= 865) return 'AZ';
    if (p >= 870 && p <= 884) return 'NM';
    if (p >= 889 && p <= 898) return 'NV';
    if (p >= 900 && p <= 961) return 'CA';
    if (p >= 967 && p <= 968) return 'HI';
    if (p >= 970 && p <= 979) return 'OR';
    if (p >= 980 && p <= 994) return 'WA';
    if (p >= 995 && p <= 999) return 'AK';
    return '';
  }

  function ensureHiddenInput(form, name, value) {
    if (!form) return;
    var input = form.querySelector('input[name="' + name + '"]');
    if (!input) {
      input = d.createElement('input');
      input.type = 'hidden';
      input.name = name;
      form.appendChild(input);
    }
    input.value = value || '';
  }

  function syncStep1CoverageToLeadForm(form, rawIntent) {
    // A Step 1 coverage category cannot establish a specific plan or overwrite a visitor's choice.
    if (!form || form.hasAttribute('data-lhi-site-lead-form')) return;
    var intent = String(rawIntent || '').trim().toLowerCase();
    var choiceRadio = form.querySelector('input[name="coverage_choice"][value="' + (intent === 'medicare' ? 'medicare' : 'marketplace') + '"]');
    if (choiceRadio) {
      choiceRadio.checked = true;
      try { choiceRadio.dispatchEvent(new w.Event('change', { bubbles: true })); } catch (e) {}
    }
    var select = form.querySelector('select[name="coverage_status"]');
    if (select) {
      var candidates = intent === 'medicare'
        ? ['medicare_advantage', 'current_plan_review', 'turning_65', 'not_sure']
        : intent === 'lost-coverage'
          ? ['losing_coverage', 'individual_marketplace', 'not_sure']
          : intent === 'provider-check'
            ? ['current_plan_review', 'medicare_advantage', 'individual_marketplace', 'not_sure']
            : ['individual_marketplace', 'family_marketplace', 'self_employed', 'current_plan_review', 'not_sure'];
      for (var i = 0; i < candidates.length; i += 1) {
        var opt = select.querySelector('option[value="' + candidates[i] + '"]');
        if (opt) {
          select.value = candidates[i];
          break;
        }
      }
    }
  }

  function wireHeroStep1MicroIntakes() {
    d.querySelectorAll('[data-lhi-step1-intake]').forEach(function (box) {
      if (box.__lhiStep1Wired) return;
      box.__lhiStep1Wired = true;
      var zipInput = box.querySelector('[data-step1-zip]');
      var intentInput = box.querySelector('[data-step1-intent]');
      var continueBtn = box.querySelector('[data-step1-continue]');
      var errorEl = box.querySelector('[data-step1-error]');
      var targetSelector = box.getAttribute('data-step1-form') || '';

      function resolveStep2Form() {
        if (targetSelector) {
          var explicitForm = d.querySelector(targetSelector);
          if (explicitForm) return explicitForm;
        }
        return d.querySelector('form[data-lhi-site-lead-form], form[data-sitelink-lead-form]');
      }

      function markStarted() {
        ensureFunnelScriptLoaded();
        var step2 = resolveStep2Form();
        if (typeof w.lhiTrackFormStart === 'function') {
          try { w.lhiTrackFormStart(step2 || box); } catch (e) {}
        }
      }

      function syncToStep2() {
        var step2 = resolveStep2Form();
        var cleanZip = zipInput ? String(zipInput.value || '').replace(/\D/g, '').slice(0, 5) : '';
        if (zipInput && zipInput.value !== cleanZip && /^\d+$/.test(String(zipInput.value || ''))) {
          zipInput.value = cleanZip;
        }
        if (errorEl && cleanZip.length === 5 && !errorEl.classList.contains('is-success')) {
          errorEl.textContent = '';
        }
        var stateCode = cleanZip.length === 5 ? zipToStateCode(cleanZip) : '';
        if (stateCode && isMedicareLeadSurface()) {
          var showOut = isOutOfStateMedicareCoverageState(stateCode);
          d.querySelectorAll('#outOfStateMedicareNote').forEach(function (note) {
            note.hidden = !showOut;
          });
        }
        if (!step2) return cleanZip;
        if (cleanZip.length === 5) {
          var step2Zip = step2.querySelector('input[name="zip_code"]');
          if (step2Zip) step2Zip.value = cleanZip;
          if (stateCode) {
            ensureHiddenInput(step2, 'coverage_state', stateCode);
            ensureHiddenInput(step2, 'state', stateCode);
          }
        }
        if (intentInput) {
          syncStep1CoverageToLeadForm(step2, intentInput.value);
        }
        return cleanZip;
      }

      if (zipInput) {
        ['focus', 'input', 'change'].forEach(function (evt) {
          zipInput.addEventListener(evt, function () {
            markStarted();
            syncToStep2();
          });
        });
        zipInput.addEventListener('keydown', function (ev) {
          if (ev && ev.key === 'Enter') {
            ev.preventDefault();
            if (continueBtn) continueBtn.click();
          }
        });
      }
      if (intentInput) {
        ['focus', 'change'].forEach(function (evt) {
          intentInput.addEventListener(evt, function () {
            markStarted();
            syncToStep2();
          });
        });
      }
      if (continueBtn) {
        continueBtn.addEventListener('click', function () {
          markStarted();
          var cleanZip = syncToStep2();
          if (!/^\d{5}$/.test(cleanZip)) {
            if (errorEl) {
              errorEl.classList.remove('is-success');
              errorEl.textContent = 'Enter a 5-digit ZIP code to continue.';
            }
            if (zipInput && typeof zipInput.focus === 'function') zipInput.focus();
            return;
          }
          if (errorEl) {
            errorEl.classList.remove('is-success');
            errorEl.textContent = '';
          }
          var selectedIntent = intentInput ? String(intentInput.value || 'not-sure').trim().toLowerCase() : 'not-sure';
          var stateCode = zipToStateCode(cleanZip) || 'FL';
          var step2 = resolveStep2Form();
          var forceGetHelp = box.getAttribute('data-step1-route') === 'get-help';
          var formName = step2 ? String(step2.getAttribute('name') || '') : '';
          var hasCoverageChoice = Boolean(step2 && step2.hasAttribute && step2.hasAttribute('data-sitelink-coverage-choice'));
          var fixedIntentInput = (!hasCoverageChoice && step2 && step2.querySelector)
            ? step2.querySelector('input[type="hidden"][name="normalized_intent"]')
            : null;
          var fixedIntent = fixedIntentInput ? String(fixedIntentInput.value || '').trim().toLowerCase() : '';
          var isMedicareOnlyForm = formName === 'site-medicare-lead' || fixedIntent === 'medicare';
          var isAcaOnlyForm = formName === 'site-aca-lead' || fixedIntent === 'aca';
          var stayOnPage = Boolean(box.hasAttribute && box.hasAttribute('data-stay-on-page'));
          var laneMismatch = !stayOnPage && Boolean(
            (isMedicareOnlyForm && (selectedIntent === 'under-65' || selectedIntent === 'aca' || selectedIntent === 'lost-coverage')) ||
            (isAcaOnlyForm && selectedIntent === 'medicare')
          );

          if (!step2 || forceGetHelp || laneMismatch) {
            if (typeof w.lhiTrackPlanReviewCtaClick === 'function') {
              try { w.lhiTrackPlanReviewCtaClick('step1_continue_get_help'); } catch (e) {}
            }
            var params = new URLSearchParams();
            params.set('zip_code', cleanZip);
            params.set('intent', selectedIntent === 'aca' ? 'under-65' : selectedIntent);
            if (stateCode) params.set('state', stateCode);
            var pageKey = box.getAttribute('data-source-page-key') || (d.body && d.body.getAttribute('data-page-key')) || '';
            if (pageKey && selectedIntent === 'medicare') {
              params.set('source_page_key', pageKey);
              params.set('source_cta_key', 'request_review_hero');
            }
            w.location.href = '/get-help/?' + params.toString();
            return;
          }

          box.classList.add('is-step1-complete');
          if (errorEl) {
            errorEl.classList.add('is-success');
            errorEl.textContent = 'ZIP ' + cleanZip + ' saved. Enter your name and phone in Step 2.';
          }
          var card = step2.closest('.lhi-lead-hero__card') || step2;
          if (card && card.classList) card.classList.add('is-step2-active');
          var nameInput = step2.querySelector('input[name="full_name"]');
          if (nameInput) {
            scrollToLeadTarget(card);
            if (typeof nameInput.focus === 'function') {
              try { nameInput.focus({ preventScroll: true }); } catch (e) { nameInput.focus(); }
            }
          }
        });
      }
    });
  }

  function addCallbackPreference(form, fields) {
    if (form.querySelector('select[name="best_time_to_reach"]')) return;
    // The canonical ACA and Medicare pages declare this field for Netlify's HTML parser.
    var declaration = form.querySelector('input[type="hidden"][name="best_time_to_reach"]');
    var field = d.createElement('div');
    field.className = 'lhi-lead-hero__field lhi-lead-hero__field--full lhi-lead-hero__callback';
    var label = d.createElement('label');
    var time = d.createElement('select');
    time.name = 'best_time_to_reach';
    time.id = form.id + '_best_time_to_reach';
    label.htmlFor = time.id;
    label.textContent = 'Best time to call (ET, optional)';
    ['', 'Morning', 'Afternoon', 'Evening'].forEach(function (value) {
      var option = d.createElement('option');
      option.value = value;
      option.textContent = value || 'No preference';
      time.appendChild(option);
    });
    var evening = d.createElement('p');
    evening.className = 'lhi-lead-hero__quick-note';
    evening.id = time.id + '_evening';
    evening.setAttribute('aria-live', 'polite');
    time.addEventListener('change', function () {
      evening.textContent = time.value === 'Evening' ? 'Weekday evenings until 6:30 p.m. Eastern.' : '';
    });
    var note = d.createElement('p');
    note.className = 'lhi-lead-hero__quick-note';
    note.id = time.id + '_note';
    note.setAttribute('data-callback-note', '');
    note.setAttribute('aria-live', 'polite');
    time.setAttribute('aria-describedby', evening.id + ' ' + note.id);
    field.append(label, time, evening, note);
    var zip = fields.querySelector('input[name="zip_code"]');
    var zipField = zip && zip.closest('.lhi-lead-hero__field');
    fields.insertBefore(field, zipField && zipField.parentNode === fields ? zipField.nextSibling : fields.firstChild);
    if (declaration) declaration.remove();
  }

  function simplifyLeadHeroForm(form) {
    if (!form || form.__lhiQuickSimplified) return;
    var fieldsWrap = form.querySelector('.lhi-lead-hero__fields');
    if (!fieldsWrap) return;
    form.__lhiQuickSimplified = true;

    addCallbackPreference(form, fieldsWrap);
    var select = form.querySelector('select[name="coverage_status"]');
    if (select) {
      select.removeAttribute('required');
      if (!select.value && select.querySelector('option[value="not_sure"]')) select.value = 'not_sure';
    }

    // Collapse secondary fields (coverage_status + optional providers) behind a 1-click toggle
    var optionalFieldEls = [];
    if (select) {
      var selectField = select.closest('.lhi-lead-hero__field');
      if (selectField) optionalFieldEls.push(selectField);
    }
    var providersInput = form.querySelector('input[name="providers"], textarea[name="providers"]');
    if (providersInput) {
      var provField = providersInput.closest('.lhi-lead-hero__field');
      if (provField && optionalFieldEls.indexOf(provField) === -1) optionalFieldEls.push(provField);
    }

    if (optionalFieldEls.length > 0 && !form.querySelector('.lhi-lead-hero__extras-toggle')) {
      var firstOpt = optionalFieldEls[0];
      var toggleBtn = d.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'lhi-lead-hero__extras-toggle';
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.textContent = '+ Add plan type or doctors (optional)';

      var extrasWrap = d.createElement('div');
      extrasWrap.className = 'lhi-lead-hero__extras is-collapsed';
      extrasWrap.id = form.id + '_extras';
      toggleBtn.setAttribute('aria-controls', extrasWrap.id);
      firstOpt.parentNode.insertBefore(toggleBtn, firstOpt);
      firstOpt.parentNode.insertBefore(extrasWrap, firstOpt);
      optionalFieldEls.forEach(function (el) {
        extrasWrap.appendChild(el);
      });

      toggleBtn.addEventListener('click', function () {
        var collapsed = extrasWrap.classList.toggle('is-collapsed');
        toggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        toggleBtn.textContent = collapsed
          ? '+ Add plan type or doctors (optional)'
          : '− Hide optional details';
      });
    }
  }

  function wireSiteLeadForms() {
    d.querySelectorAll('form[data-lhi-site-lead-form]').forEach(function (form) {
      stampInitialLeadSpamGuard(form);
      simplifyLeadHeroForm(form);
      if (form.__lhiSiteLeadWired) return;
      form.__lhiSiteLeadWired = true;
      var zipEl = form.querySelector('input[name="zip_code"]');
      if (zipEl) {
        ['input', 'change'].forEach(function (evt) {
          zipEl.addEventListener(evt, function () {
            var code = zipToStateCode(zipEl.value);
            if (code) {
              ensureHiddenInput(form, 'coverage_state', code);
              ensureHiddenInput(form, 'state', code);
            }
          });
        });
      }
      form.addEventListener('focusin', ensureFunnelScriptLoaded, { capture: true, passive: true });
      form.addEventListener('pointerdown', ensureFunnelScriptLoaded, { capture: true, passive: true });
      form.addEventListener('keydown', function (ev) {
        if (ev && ev.key === 'Enter') ensureFunnelScriptLoaded();
      }, { capture: true });
      var submitBtn = form.querySelector('.lhi-lead-hero__submit, button[type="submit"]');
      if (submitBtn) {
        if (!submitBtn.dataset.lhiOrigLabel) {
          submitBtn.dataset.lhiOrigLabel = submitBtn.textContent || 'Submit';
        }
        submitBtn.addEventListener('click', ensureFunnelScriptLoaded, { capture: true });
      }
      var heroFallbackTimer = 0;
      function resetHeroSubmit(detail) {
        if (heroFallbackTimer && typeof w.clearTimeout === 'function') {
          try { w.clearTimeout(heroFallbackTimer); } catch (e) {}
          heroFallbackTimer = 0;
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          if (submitBtn.dataset.lhiOrigLabel) submitBtn.textContent = submitBtn.dataset.lhiOrigLabel;
        }
        if (detail && detail.message) {
          showLeadStatus(form, String(detail.message));
        }
      }
      form.addEventListener('lhi:lead-api-error', function (evt) {
        resetHeroSubmit(evt && evt.detail);
      });
      form.addEventListener('submit', function () {
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Sending...';
        }
        showLeadStatus(form, 'Sending your request…');
        if (heroFallbackTimer && typeof w.clearTimeout === 'function') {
          try { w.clearTimeout(heroFallbackTimer); } catch (e) {}
        }
        heroFallbackTimer = w.setTimeout(function () {
          if (d.contains(form)) {
            resetHeroSubmit({ message: 'If the page does not continue, review the form and try again.' });
          }
        }, 12000);
      }, { capture: true });
    });
  }

  function leadSubmitted() {
    try {
      return Boolean(w.sessionStorage.getItem('lhi_lead_submitted') || w.sessionStorage.getItem('lhi_submission_completed'));
    } catch (e) {
      return false;
    }
  }

  function focusLeadForm(target) {
    var card = target || d.getElementById('lhi-site-lead-form') || d.querySelector('.lhi-lead-hero__card');
    if (!card) return;
    var field = card.querySelector('input[name="full_name"]');
    if (field) field.focus({ preventScroll: true });
    scrollToLeadTarget(card);
  }

  function leadScrollOffsetPx() {
    var headerHeight = parseFloat(w.getComputedStyle(d.documentElement).getPropertyValue('--lhi-site-header-height')) || 88;
    var extra = d.body.classList.contains('has-seasonal-banner') ? SCROLL_EXTRA_SEASONAL : SCROLL_EXTRA_DEFAULT;
    return headerHeight + extra;
  }

  function scrollToLeadTarget(target) {
    if (!target) return;
    var top = target.getBoundingClientRect().top + w.pageYOffset - leadScrollOffsetPx();
    var reduceMotion = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
    w.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'instant' : 'smooth' });
  }

  function setLeadFormInView(inView) {
    d.body.classList.toggle(BODY_FORM_IN_VIEW, Boolean(inView));
  }

  function isMedicareLeadSurface() {
    return Boolean(
      d.querySelector('.lhi-lead-hero[data-variant="medicare"]') ||
      d.querySelector('meta[name="lhi-chrome-intent"][content="medicare"]')
    );
  }

  var GOOGLE_REVIEWS_HREF = 'https://maps.google.com/?cid=5421693615683546210';
  var AGENT_PHOTO_SRC = '/assets/images/david-huff-blue-polo-480.jpg';
  var STATE_LICENSE_REGISTRY = {
    AL: { name: 'Alabama', license: '3000811681' },
    AZ: { name: 'Arizona', license: '18213932' },
    FL: { name: 'Florida', license: 'W371813' },
    GA: { name: 'Georgia', license: '3329737' },
    IA: { name: 'Iowa', license: '18213932' },
    IN: { name: 'Indiana', license: '3529184' },
    KS: { name: 'Kansas', license: '18213932' },
    LA: { name: 'Louisiana', license: '884531' },
    MD: { name: 'Maryland', license: '3000829890' },
    MI: { name: 'Michigan', license: '18213932' },
    MO: { name: 'Missouri', license: '3000857686' },
    MS: { name: 'Mississippi', license: '10669503' },
    NC: { name: 'North Carolina', license: '18213932' },
    NE: { name: 'Nebraska', license: '18213932' },
    NJ: { name: 'New Jersey', license: '3000946026' },
    OH: { name: 'Ohio', license: '1241771' },
    OK: { name: 'Oklahoma', license: '3001037181' },
    SC: { name: 'South Carolina', license: '18213932' },
    TN: { name: 'Tennessee', license: '2489827' },
    TX: { name: 'Texas', license: '2414025' },
    VA: { name: 'Virginia', license: '1136622' },
    WA: { name: 'Washington', license: '1051160' },
    WV: { name: 'West Virginia', license: '18213932' }
  };
  var PATH_STATE_HINTS = [
    ['TX', /texas|bcbstx|baylor-scott-white|houston-methodist|austin-san-antonio/i],
    ['NJ', /new-jersey|braven-health|rwjbarnabas/i],
    ['MO', /missouri|st-louis|bjc-healthcare/i],
    ['OH', /ohio|cincinnati|trihealth|kettering-health|ohiohealth|cleveland-clinic-uh/i],
    ['NC', /north-carolina|duke-health|atrium-health|raleigh-durham|charlotte/i],
    ['SC', /south-carolina|prisma-health/i],
    ['GA', /georgia|piedmont-wellstar/i],
    ['TN', /tennessee|vanderbilt|ut-medical-center|knoxville-chattanooga|memphis/i],
    ['WA', /washington|providence-swedish|seattle/i],
    ['AZ', /arizona|honorhealth|phoenix/i],
    ['VA', /virginia|sentara-vcu/i],
    ['IA', /iowa|wellmark-iowa/i],
    ['IN', /indiana|indianapolis/i],
    ['KS', /kansas|ku-health-system/i],
    ['OK', /oklahoma|bcbsok|integris-health/i],
    ['MS', /mississippi|patrius-health|ummc-baptist/i],
    ['MD', /maryland|johns-hopkins-medstar/i],
    ['NE', /nebraska|medica-bcbsne/i],
    ['MI', /michigan|corewell-health/i],
    ['AL', /alabama|uab-medicine/i],
    ['LA', /louisiana|ochsner-health/i],
    ['WV', /west-virginia|wvumedicine/i]
  ];
  var OUT_OF_STATE_PATH_RE = /(?:^\/states\/|^\/medigap-birthday-anniversary-rules-2027\/|^\/health-insurance-(?!broker-lakeland-fl)(alabama|arizona|georgia|iowa|indiana|kansas|louisiana|maryland|michigan|missouri|mississippi|north-carolina|nebraska|new-jersey|ohio|oklahoma|south-carolina|tennessee|texas|virginia|washington|west-virginia)\/|-(?:alabama|arizona|georgia|georgia-access|iowa|indiana|kansas|louisiana|maryland|michigan|missouri|mississippi|north-carolina|nebraska|new-jersey|ohio|oklahoma|south-carolina|tennessee|texas|virginia|washington|west-virginia|st-louis|cincinnati|raleigh-durham|knoxville-chattanooga|memphis|charlotte|atlanta|houston|dallas|austin|phoenix|seattle|indianapolis|columbus|cleveland|detroit|kansas-city|baltimore|richmond|birmingham|omaha|des-moines|oklahoma-city|new-orleans|bcbstx|braven-health|wellmark-iowa|kettering-health|ohiohealth|bjc-healthcare|trihealth|providence-swedish|baylor-scott-white|duke-health|atrium-health|piedmont-wellstar|prisma-health|ut-medical-center|medica-cox-mending)(?:-|\.|\/|$))/i;

  function detectPageStateCode(pathname, form) {
    if (form && form.querySelector) {
      var stInput = form.querySelector('input[name="coverage_state"], input[name="state"]');
      var rawVal = stInput ? String(stInput.value || '').trim().toUpperCase() : '';
      if (rawVal && rawVal !== 'FL' && Object.prototype.hasOwnProperty.call(STATE_LICENSE_REGISTRY, rawVal)) {
        return rawVal;
      }
    }
    var path = String(pathname || '').toLowerCase();
    for (var i = 0; i < PATH_STATE_HINTS.length; i += 1) {
      if (PATH_STATE_HINTS[i][1].test(path)) return PATH_STATE_HINTS[i][0];
    }
    return '';
  }

  function isOutOfStateLeadSurface(pathname) {
    var path = String(pathname || '').toLowerCase();
    if (!path) return false;
    if (/florida|lakeland|polk|orlando|tampa|miami|jacksonville|sarasota|naples|brevard|lee-health|moffitt|watson-clinic|bond-clinic|winter-haven/i.test(path)) {
      return false;
    }
    return OUT_OF_STATE_PATH_RE.test(path);
  }

  function buildContextSmsBody(pathname, isMed) {
    var path = String(pathname || '').toLowerCase();
    if (path.indexOf('braven-health') !== -1 || path.indexOf('new-jersey') !== -1) {
      return 'Hi David, can you help me review my 2027 New Jersey coverage and doctor options?';
    }
    if (path.indexOf('wellmark-iowa') !== -1 || path.indexOf('-iowa') !== -1) {
      return 'Hi David, can you help me review my 2027 Iowa coverage and doctor options?';
    }
    if (path.indexOf('baylor-scott-white') !== -1 || path.indexOf('houston-methodist') !== -1 || path.indexOf('bcbstx') !== -1 || path.indexOf('texas') !== -1) {
      return 'Hi David, can you check my 2027 Texas doctor and plan options?';
    }
    if (path.indexOf('bjc-healthcare') !== -1 || path.indexOf('st-louis') !== -1 || path.indexOf('missouri') !== -1) {
      return 'Hi David, can you check my 2027 Missouri doctor and plan options?';
    }
    if (path.indexOf('kettering') !== -1 || path.indexOf('miami-valley') !== -1 || path.indexOf('ohiohealth') !== -1) {
      return 'Hi David, can you check if my Kettering Health, Miami Valley, or OhioHealth doctors are in-network for 2027?';
    }
    if (path.indexOf('trihealth') !== -1 || path.indexOf('cincinnati') !== -1 || path.indexOf('cleveland-clinic-uh') !== -1 || path.indexOf('ohio') !== -1) {
      return 'Hi David, can you check if my Ohio doctors and hospitals are in-network for 2027?';
    }
    if (path.indexOf('duke-health') !== -1 || path.indexOf('atrium-health') !== -1 || path.indexOf('north-carolina') !== -1) {
      return 'Hi David, can you check my 2027 North Carolina doctor and plan options?';
    }
    if (path.indexOf('prisma-health') !== -1 || path.indexOf('south-carolina') !== -1) {
      return 'Hi David, can you check my 2027 South Carolina doctor and plan options?';
    }
    if (path.indexOf('piedmont') !== -1 || path.indexOf('georgia') !== -1) {
      return 'Hi David, can you check my 2027 Georgia Access doctor and plan options?';
    }
    if (path.indexOf('ut-medical-center') !== -1 || path.indexOf('vanderbilt') !== -1 || path.indexOf('tennessee') !== -1) {
      return 'Hi David, can you check my 2027 Tennessee doctor and plan options?';
    }
    if (path.indexOf('providence-swedish') !== -1 || path.indexOf('washington') !== -1) {
      return 'Hi David, can you check my 2027 Washington doctor and plan options?';
    }
    if (path.indexOf('arizona') !== -1 || path.indexOf('phoenix') !== -1) {
      return 'Hi David, can you check my 2027 Arizona doctor and plan options?';
    }
    if (path.indexOf('medigap-birthday') !== -1 || path.indexOf('medigap') !== -1) {
      return 'Hi David, can you compare 2027 Medigap rates for my ZIP code?';
    }
    if (path.indexOf('triterm') !== -1 || path.indexOf('tri-term') !== -1) {
      return 'Hi David, can you compare 2027 TriTerm Medical (3-year) options and rates for my ZIP code?';
    }
    if (path.indexOf('short-term') !== -1) {
      return 'Hi David, can you compare Short-Term Medical and TriTerm Medical options for my ZIP code?';
    }
    if (path.indexOf('supplemental') !== -1 || path.indexOf('protector-guard') !== -1 || path.indexOf('fixed-indemnity') !== -1 || path.indexOf('hospital-wise') !== -1 || path.indexOf('hospital-safeguard') !== -1 || path.indexOf('accident-wise') !== -1 || path.indexOf('critical-guard') !== -1) {
      return 'Hi David, can you compare supplemental cash plans (fixed indemnity, hospital, accident, or critical illness) for my ZIP code?';
    }
    if (path.indexOf('dental-vision') !== -1 || path.indexOf('dental-insurance') !== -1) {
      return 'Hi David, can you help me compare standalone dental and vision options for my ZIP code?';
    }
    if (path.indexOf('private-medical') !== -1 || path.indexOf('non-income') !== -1) {
      return 'Hi David, can you compare private medical, TriTerm, and non-ACA health options for my ZIP code?';
    }
    if (path.indexOf('life-insurance') !== -1) {
      return 'Hi David, can you compare life insurance or final expense options for me?';
    }
    if (path.indexOf('ichra') !== -1 || path.indexOf('choice') !== -1) {
      return 'Hi David, can you walk me through CHOICE / ICHRA small-business health options?';
    }
    if (path.indexOf('health-first') !== -1) {
      return 'Hi David, my Health First plan is changing for 2027. Can you check my Polk County doctors and options?';
    }
    if (path.indexOf('moffitt') !== -1) {
      return 'Hi David, can you check which 2027 plans include Moffitt Cancer Center in-network?';
    }
    if (path.indexOf('adventhealth') !== -1) {
      return 'Hi David, can you check which 2027 plans cover my AdventHealth doctors and hospitals?';
    }
    if (path.indexOf('watson') !== -1 || path.indexOf('orlando') !== -1) {
      return 'Hi David, can you check if my Watson Clinic or Orlando Health doctors are in-network for 2027?';
    }
    if (path.indexOf('baycare') !== -1 || path.indexOf('bond-clinic') !== -1 || path.indexOf('lakeland-regional') !== -1) {
      return 'Hi David, can you check which 2027 plans cover my Polk County doctors and hospital?';
    }
    if (isOutOfStateLeadSurface(path)) {
      return isMed
        ? 'Hi David, can you check my doctors and 2027 Medicare plan options for my ZIP code?'
        : 'Hi David, can you help me compare 2027 health insurance options for my ZIP code?';
    }
    if (isMed) {
      return 'Hi David, can you check my doctors and 2027 Medicare plan options?';
    }
    if (path.indexOf('aca') !== -1 || path.indexOf('marketplace') !== -1 || path.indexOf('subsidy') !== -1) {
      return 'Hi David, can you help me check 2027 Marketplace subsidy and plan options?';
    }
    return 'Hi David, can you help me compare 2027 health insurance options for my ZIP code?';
  }

  function ensureLeadHeroTrustStrip() {
    if (d.body && d.body.classList && d.body.classList.contains('home-page')) return;
    var path = String(w.location && w.location.pathname || '').toLowerCase();
    var multiState = isOutOfStateLeadSurface(path);
    var isMed = isMedicareLeadSurface();
    var smsHref = 'sms:' + PHONE_HREF.replace('tel:', '') + '?body=' + encodeURIComponent(buildContextSmsBody(path, isMed));

    d.querySelectorAll('.lhi-lead-hero').forEach(function (section) {
      var card = section.querySelector('.lhi-lead-hero__card');
      if (!card || card.querySelector('.lhi-lead-hero__trust')) return;
      var form = card.querySelector('form');
      if (!form) return;

      var stateCode = multiState ? detectPageStateCode(path, form) : '';
      var stateInfo = stateCode ? STATE_LICENSE_REGISTRY[stateCode] : null;
      var credLine = stateInfo
        ? 'Licensed in ' + stateInfo.name + ' #' + stateInfo.license + ' · Licensed in 23 States · NPN 18213932'
        : (multiState
          ? 'Licensed in 23 States · NPN 18213932'
          : 'Licensed FL Agent #W371813 · NPN 18213932');

      // On mid-article out-of-state sections, explain the FL-based 23-state licensing clearly inside .lhi-lead-hero__intro
      if (multiState && section.classList.contains('lhi-lead-hero--mid')) {
        var intro = section.querySelector('.lhi-lead-hero__intro');
        if (intro && !intro.querySelector('.lhi-lead-hero__transparency')) {
          var badgeText = stateInfo
            ? 'Licensed in ' + stateInfo.name + ' (#' + stateInfo.license + ') · Remote help from our FL office'
            : 'Licensed in 23 states · Remote help from our FL office';
          var trans = d.createElement('ul');
          trans.className = 'lhi-lead-hero__transparency';
          trans.setAttribute('aria-label', 'Why our Florida-based agency can help in your state');
          trans.innerHTML =
            '<li>' + badgeText + '</li>' +
            '<li>Direct to David Huff only · Never sold to third-party lead brokers</li>' +
            '<li>Simple 3-field check · Written comparison by text, email, or brief call</li>';
          intro.appendChild(trans);
        }
      }

      var strip = d.createElement('div');
      strip.className = 'lhi-lead-hero__trust';
      strip.setAttribute('aria-label', 'Direct contact with David Huff and verified Google rating');
      strip.innerHTML =
        '<p class="lhi-lead-hero__trust-promise">Direct to David Huff only &middot; Never sold to third-party lead brokers &middot; No separate agent fee</p>' +
        '<div class="lhi-lead-hero__trust-row">' +
          '<div class="lhi-lead-hero__trust-agent">' +
            '<img class="lhi-lead-hero__trust-photo" src="' + AGENT_PHOTO_SRC + '" alt="David Huff, Licensed Insurance Agent" width="44" height="44" loading="lazy" decoding="async">' +
            '<div class="lhi-lead-hero__trust-meta">' +
              '<strong>David Huff</strong>' +
              '<span>' + credLine + '</span>' +
              '<a class="lhi-lead-hero__trust-reviews" href="' + GOOGLE_REVIEWS_HREF + '" target="_blank" rel="noopener noreferrer">5.0 &#9733; &middot; 26 Google reviews</a>' +
            '</div>' +
          '</div>' +
          '<div class="lhi-lead-hero__trust-actions">' +
            '<a class="lhi-lead-hero__trust-sms" href="' + smsHref + '" data-lhi-sms-cta="lead_hero_trust_sms" data-analytics-label="lead_hero_trust_sms">Text David ' + PHONE_DISPLAY + '</a>' +
            '<a class="lhi-lead-hero__trust-call" href="' + PHONE_HREF + '" data-lhi-trust-call="lead_hero_trust_call">Call ' + PHONE_DISPLAY + '</a>' +
          '</div>' +
        '</div>';
      card.appendChild(strip);

      var callBtn = strip.querySelector('[data-lhi-trust-call]');
      if (callBtn) {
        callBtn.addEventListener('click', function () {
          if (typeof w.lhiTrackPhoneClick === 'function') {
            try { w.lhiTrackPhoneClick('lead_hero_trust_call', 'phone_call'); } catch (e) {}
          }
        });
      }
    });
  }

  function ensureStickyBar() {
    if (!d.querySelector('.lhi-lead-hero') || d.getElementById('lhi-lead-sticky-bar')) return null;
    var choice = d.getElementById('coverage-choice');
    var isMed = !choice && isMedicareLeadSurface();
    var quoteLabel = isMed ? 'Review form' : 'Get quote';
    var path = String(w.location && w.location.pathname || '').toLowerCase();
    var smsBody = buildContextSmsBody(path, isMed);
    var rawPhone = PHONE_HREF.replace('tel:', '');
    var smsHref = 'sms:' + rawPhone + '?body=' + encodeURIComponent(smsBody);

    var bar = d.createElement('div');
    bar.id = 'lhi-lead-sticky-bar';
    bar.className = STICKY_CLASS;
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Quick contact');
    bar.innerHTML =
      '<a class="lhi-lead-sticky__call" href="' + PHONE_HREF + '" data-lhi-sticky-call>Call David</a>' +
      '<a class="lhi-lead-sticky__sms" href="' + smsHref + '" data-lhi-sms-cta="sticky_bar_sms" data-analytics-label="sticky_bar_sms">Text David</a>' +
      '<a class="lhi-lead-sticky__quote" href="#lhi-site-lead-form" data-lhi-sticky-quote>' + quoteLabel + '</a>';
    d.body.appendChild(bar);

    var call = bar.querySelector('[data-lhi-sticky-call]');
    if (call) {
      call.addEventListener('click', function () {
        if (typeof w.lhiTrackPhoneClick === 'function') {
          try { w.lhiTrackPhoneClick('lead_sticky_call', 'phone_call'); } catch (e) {}
        }
      });
    }
    var quote = bar.querySelector('[data-lhi-sticky-quote]');
    if (quote && choice) {
      quote.setAttribute('href', '#coverage-choice');
      quote.textContent = 'Choose review';
    } else if (quote) {
      function updateAction(state) {
        var available = state && state.mode === 'available';
        var label = available ? quoteLabel : 'Request callback';
        if (quote.textContent !== label) quote.textContent = label;
        // Keep keyboard and visual order aligned, including changes while the bar has focus.
        if (quote !== (available ? bar.lastElementChild : bar.firstElementChild)) {
          var focused = d.activeElement === quote;
          bar.insertBefore(quote, available ? null : bar.firstElementChild);
          if (focused) quote.focus({ preventScroll: true });
        }
      }
      updateAction(w.LHICallbackHours && w.LHICallbackHours.current());
      d.addEventListener('lhi:desk-change', function (event) { updateAction(event.detail); });
      quote.addEventListener('click', function (event) {
        event.preventDefault();
        focusLeadForm();
      });
    }
    return bar;
  }

  function syncStickyVisibility(bar) {
    if (!bar || leadSubmitted() || bar.hasAttribute('data-review-in-view') || d.body.classList.contains(BODY_FORM_IN_VIEW)) {
      if (bar) bar.classList.remove('is-visible');
      d.body.classList.remove(BODY_ACTIVE);
      return;
    }
    if (w.matchMedia('(min-width: 901px)').matches) {
      bar.classList.remove('is-visible');
      d.body.classList.remove(BODY_ACTIVE);
      return;
    }
    bar.classList.add('is-visible');
    d.body.classList.add(BODY_ACTIVE);
  }

  function applyLeadFormVisibility(bar, visible) {
    setLeadFormInView(visible);
    if (visible || leadSubmitted()) {
      if (bar) bar.classList.remove('is-visible');
      d.body.classList.remove(BODY_ACTIVE);
      return;
    }
    syncStickyVisibility(bar);
  }

  function wireStickyObserver(bar) {
    if (!bar) return;
    var heroForm = d.getElementById('coverage-choice') || d.getElementById('lhi-site-lead-form');
    if (!heroForm) heroForm = d.querySelector('.lhi-lead-hero__card');
    if (!heroForm) return;
    if (typeof heroForm.getBoundingClientRect === 'function') {
      var rect = heroForm.getBoundingClientRect();
      var vh = w.innerHeight || 844;
      if (rect.bottom > 64 && rect.top < vh) {
        setLeadFormInView(true);
      }
    }
    if (!('IntersectionObserver' in w)) return;
    var review = d.querySelector('.lhi-aca-review');
    var observer = new w.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var visible = entry.isIntersecting && entry.intersectionRatio >= 0.08;
        if (entry.target === review) {
          bar.toggleAttribute('data-review-in-view', visible);
          syncStickyVisibility(bar);
        } else {
          applyLeadFormVisibility(bar, visible);
        }
      });
    }, {
      root: null,
      rootMargin: '0px 0px -12% 0px',
      threshold: [0, 0.08, 0.2, 0.5]
    });
    observer.observe(heroForm);
    if (review) observer.observe(review);
  }

  function suppressBlogFloatingCall() {
    var floating = d.querySelector('.lhi-floating-call[data-floating-call]');
    if (floating && d.querySelector('.lhi-lead-hero')) floating.remove();
  }

  function normHeroText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function heroTextPrefix(value) {
    return normHeroText(value).toLowerCase().slice(0, 40);
  }

  function isMetaLike(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.matches('.meta, .blog-meta, .byline, .last-reviewed, p.last-reviewed')) return true;
    if (el.classList && (el.classList.contains('meta') || el.classList.contains('blog-meta'))) return true;
    return false;
  }

  function ledePrefixFromBlock(ledeBlock) {
    if (!ledeBlock) return '';
    var lede = ledeBlock.querySelector('.lhi-hero-lede, p.lhi-hero-lede');
    return lede ? heroTextPrefix(lede.textContent) : '';
  }

  function removeIfDuplicateOfLede(el, ledePrefix) {
    if (!ledePrefix || ledePrefix.length < 20) return false;
    if (!el || el.nodeType !== 1) return false;
    if (isMetaLike(el)) return false;
    var prefix = heroTextPrefix(el.textContent);
    if (!prefix || prefix.length < 20) return false;
    if (prefix === ledePrefix) {
      el.remove();
      return true;
    }
    return false;
  }

  function consolidateBlogHeroCopy() {
    if (!d.body.classList.contains('blog-post') && !d.body.classList.contains('blog-index-page')) return;
    d.querySelectorAll('.lhi-hero-shell').forEach(function (shell) {
      var ledeBlock = shell.querySelector('.lhi-hero-lede-block');
      if (!ledeBlock) return;
      var ledePrefix = ledePrefixFromBlock(ledeBlock);
      shell.querySelectorAll('.lhi-hero-deferred-block').forEach(function (def) {
        Array.prototype.slice.call(def.children).forEach(function (el) {
          if (removeIfDuplicateOfLede(el, ledePrefix)) return;
          if (el.nodeType === 1 && isMetaLike(el)) {
            ledeBlock.appendChild(el);
          }
        });
        if (!normHeroText(def.textContent) && !def.querySelector('*')) {
          def.remove();
        }
      });
    });
  }

  w.LHIConsolidateBlogHeroCopy = consolidateBlogHeroCopy;
  w.__LHI_LEAD_HERO_HELPERS__ = {
    buildContextSmsBody: buildContextSmsBody,
    isOutOfStateLeadSurface: isOutOfStateLeadSurface
  };

  function wireReviewActions() {
    var actions = d.querySelector('.lhi-aca-review');
    if (!actions) return;
    var call = actions.querySelector('a[href^="tel:"]');
    var callback = actions.querySelector('a[data-review-callback]');
    if (!call || !callback) return;
    var target = callback.hash && d.getElementById(callback.hash.slice(1));
    if (target) {
      callback.addEventListener('click', function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        focusLeadForm(target);
      });
    }
    // Keep tab order in sync with the primary action during Eastern business hours.
    function prioritize(state) {
      var lead = state && state.mode === 'available' ? call : callback;
      if (lead === actions.firstElementChild) return;
      var focused = d.activeElement === lead;
      actions.insertBefore(lead, actions.firstElementChild);
      if (focused) lead.focus({ preventScroll: true });
    }
    prioritize(w.LHICallbackHours && w.LHICallbackHours.current());
    d.addEventListener('lhi:desk-change', function (event) { prioritize(event.detail); });
  }

  function init() {
    consolidateBlogHeroCopy();
    wireReviewActions();
    wireHeroStep1MicroIntakes();
    wireSiteLeadForms();
    if (w.LHICallbackHours && typeof w.LHICallbackHours.render === 'function') w.LHICallbackHours.render();
    ensureLeadHeroTrustStrip();
    syncMedicareScopeNotes();
    var bar = ensureStickyBar();
    syncStickyVisibility(bar);
    wireStickyObserver(bar);
    suppressBlogFloatingCall();
    w.addEventListener('resize', function () { syncStickyVisibility(bar); });
    w.addEventListener('storage', function () { syncStickyVisibility(bar); });
  }

  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);
