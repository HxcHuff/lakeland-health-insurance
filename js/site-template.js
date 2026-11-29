(function () {
  var phoneConfig = window.LHIPhone || {};
  var canonicalPhone = phoneConfig.canonical || {
    display: '(863) 640-3102',
    href: 'tel:+18636403102'
  };
  var callTrackingPhone = phoneConfig.callTracking || {
    display: '(863) 640-3102',
    href: 'tel:+18636403102'
  };
  const napPhoneDisplay = canonicalPhone.display;
  const napPhoneHref = canonicalPhone.href;
  const phoneDisplay = callTrackingPhone.display;
  const phoneHref = callTrackingPhone.href;
  const messengerHref = 'https://m.me/1068037236387352';
  const tpmoDisclaimer = 'We do not offer every plan available in your area. Currently we represent 10 organizations which offer 74 products in your area. Please contact <a href="https://www.medicare.gov" target="_blank" rel="noopener noreferrer">www.medicare.gov</a> or 1-800-MEDICARE, or your local State Health Insurance Program (SHIP) to get information on all of your options.';
  const medicareShipDisclaimer = 'We do not offer every plan available in your area. Currently we represent 10 organizations which offer 74 products in your area. Please contact <a href="https://www.medicare.gov" target="_blank" rel="noopener noreferrer">www.medicare.gov</a> or 1-800-MEDICARE, or your local State Health Insurance Program (SHIP) to get information on all of your options.';
  const healthSherpaHref = 'https://www.healthsherpa.com/?_agent_id=david-huff-ngdu8q';
  const BANNER_ID = 'lhi-seasonal-banner';
  const SEASONAL_BANNER_TIMEZONE = 'America/New_York';
  const SEASONAL_BANNER_START_MONTH = 10;
  const SEASONAL_BANNER_START_DAY = 1;
  const SEASONAL_BANNER_END_MONTH = 12;
  const SEASONAL_BANNER_END_DAY = 7;

  const SHIP_DISCLAIMER_PATHS = [
    '/book/',
    '/get-help/',
    '/coverage-center/',
    '/plans/',
    '/lp/gap/',
    '/local-health-insurance-answers/',
    '/medicare-supplement-lakeland-fl/',
    '/thank-you/',
    '/blog/orlando-health-watson-clinic-insurance-2026.html'
  ];

  const MEDICARE_PATHS = [
    '/medicare/',
    '/medicare/east-polk/',
    '/medicare-broker-lakeland-fl/',
    '/medicare-part-d-lakeland-fl/',
    '/medicare-supplement-lakeland-fl/',
    '/moving-florida-medicare/',
    '/working-past-65-medicare-lakeland-fl/',
    '/retiring-and-medicare-lakeland-fl/',
    '/local-health-insurance-answers/medicare-plan-help-lakeland/',
    '/local-health-insurance-answers/lakeland-regional-unitedhealthcare-2027/',
    '/lp/medicare/',
    '/blog/aep-',
    '/blog/medigap-',
    '/blog/do-i-need-part-b-',
    '/blog/florida-insurance-guide.html'
  ];

  const UNDER65_PATHS = [
    '/aca-health-insurance-lakeland-fl/',
    '/aca-health-insurance-agent-polk-county-fl/',
    '/aca-subsidy-estimator/',
    '/self-employed-health-insurance/',
    '/turning-26/',
    '/retiring-before-65-florida/',
    '/brandon-health-insurance/',
    '/clearwater-health-insurance/',
    '/davenport-health-insurance/',
    '/haines-city-health-insurance/',
    '/lake-alfred-health-insurance/',
    '/largo-health-insurance/',
    '/new-port-richey-health-insurance/',
    '/riverview-health-insurance/',
    '/st-petersburg-health-insurance/',
    '/tampa-health-insurance/',
    '/wesley-chapel-health-insurance/',
    '/winter-haven-health-insurance/'
  ];

  const MULTI_STATE_PAGE_RE = /^\/health-insurance-(alabama|arizona|georgia|iowa|indiana|kansas|louisiana|maryland|michigan|missouri|mississippi|north-carolina|nebraska|new-jersey|ohio|oklahoma|south-carolina|tennessee|texas|virginia|washington|west-virginia)\/$/;
  const MULTI_STATE_FOOTER_PATH_RE = /^\/medigap-birthday-anniversary-rules-2027\/$|^\/blog\/[^"'<>]*-(?:alabama|arizona|georgia|georgia-access|iowa|indiana|kansas|louisiana|maryland|michigan|missouri|mississippi|north-carolina|nebraska|new-jersey|ohio|oklahoma|south-carolina|tennessee|texas|virginia|washington|west-virginia|st-louis|cincinnati|raleigh-durham|knoxville-chattanooga|memphis|charlotte|atlanta|houston|dallas|austin|phoenix|seattle|indianapolis|columbus|cleveland|detroit|kansas-city|baltimore|richmond|birmingham|omaha|des-moines|oklahoma-city|new-orleans|bcbstx|braven-health|wellmark-iowa|kettering-health|ohiohealth|bjc-healthcare|trihealth|providence-swedish|baylor-scott-white|duke-health|atrium-health|piedmont-wellstar|prisma-health|ut-medical-center|medica-cox-mending)(?:-|\.|\/|$)/i;

  const NON_MEDICARE_TPMO_EXEMPT_PATHS = [
    '/aca-health-insurance-lakeland-fl/',
    '/aca-health-insurance-agent-polk-county-fl/',
    '/aca-subsidy-estimator/',
    '/aca-2027-check/',
    '/2027-id-check/',
    '/lp/aca/',
    '/losing-coverage/',
    '/losing-medicaid-florida/',
    '/self-employed-health-insurance/',
    '/turning-26/',
    '/retiring-before-65-florida/',
    '/short-term-medical/',
    '/private-medical-insurance/',
    '/health-protector-guard/',
    '/accident-wise/',
    '/advantage-guard/',
    '/critical-guard/',
    '/hospital-wise/',
    '/hospital-safeguard-gi/'
  ];

  const LOSING_COVERAGE_PATHS = [
    '/losing-coverage/',
    '/losing-medicaid-florida/'
  ];

  function currentPathname() {
    try {
      return String(window.location.pathname || '/');
    } catch (error) {
      return '/';
    }
  }

  function rawPath(pathname) {
    return String(pathname || '/').split(/[?#]/, 1)[0] || '/';
  }

  function normalizePath(pathname) {
    var path = rawPath(pathname);
    if (!path) return '/';
    if (path.length > 1 && path.charAt(path.length - 1) !== '/') {
      if (!/\.[a-z0-9]+$/i.test(path)) path += '/';
    }
    return path;
  }

  function pathMatches(pathname, prefixes) {
    var path = normalizePath(pathname);
    var raw = rawPath(pathname);
    return prefixes.some(function (prefix) {
      var needle = String(prefix || '');
      if (!needle) return false;
      if (needle.charAt(needle.length - 1) === '-') {
        return raw.indexOf(needle) === 0 || path.indexOf(needle) === 0;
      }
      needle = normalizePath(needle);
      return path === needle || path.indexOf(needle) === 0;
    });
  }

  function isMultiStatePage(pathname) {
    var path = normalizePath(pathname);
    return path === '/states/' || MULTI_STATE_PAGE_RE.test(path);
  }

  function isMultiStateFooterPage(pathname) {
    var path = normalizePath(pathname);
    if (isMultiStatePage(path)) return true;
    if (/florida|lakeland|polk|orlando|tampa|miami|jacksonville|sarasota|naples|brevard|lee-health|moffitt|watson-clinic|bond-clinic|winter-haven/i.test(path)) {
      return false;
    }
    return MULTI_STATE_FOOTER_PATH_RE.test(path);
  }

  function shouldShowTpmoDisclaimer(pathname) {
    if (isMultiStatePage(pathname)) return false;
    var path = normalizePath(pathname);
    var raw = rawPath(pathname);
    if (pathMatches(path, NON_MEDICARE_TPMO_EXEMPT_PATHS) || pathMatches(raw, NON_MEDICARE_TPMO_EXEMPT_PATHS)) {
      return false;
    }
    return true;
  }

  function pathLooksLikeMedicare(pathname) {
    var path = normalizePath(pathname);
    var raw = rawPath(pathname);
    if (pathMatches(path, MEDICARE_PATHS) || pathMatches(raw, MEDICARE_PATHS)) return true;
    if (/\/blog\/[^"'<>]*medicare/i.test(raw) || /\/blog\/[^"'<>]*medicare/i.test(path)) return true;
    if (/advantage/i.test(raw) && raw.indexOf('/advantage-guard') !== 0) return true;
    return false;
  }

  function shouldUseShipDisclaimer(pathname) {
    var path = normalizePath(pathname);
    var raw = rawPath(pathname);
    if (path === '/' || raw === '/' || raw === '/index.html') return true;
    if (pathMatches(path, SHIP_DISCLAIMER_PATHS) || pathMatches(raw, SHIP_DISCLAIMER_PATHS)) return true;
    if (pathMatches(path, MEDICARE_PATHS) || pathMatches(raw, MEDICARE_PATHS)) return true;
    if (/\/blog\/[^"'<>]*medicare/i.test(raw) || /\/blog\/[^"'<>]*medicare/i.test(path)) return true;
    if (/\/blog\/[^"'<>]*medigap/i.test(raw) || /\/blog\/[^"'<>]*medigap/i.test(path)) return true;
    if (/\/blog\/aep-/i.test(raw) || /\/blog\/aep-/i.test(path)) return true;
    return false;
  }

  function readQueryIntent(search) {
    var raw = search;
    if (raw == null) {
      try {
        if (window.LHILandingQuery && window.LHILandingQuery.search != null) {
          raw = window.LHILandingQuery.search;
        }
      } catch (error) {}
      if (raw == null) {
        try {
          raw = window.location.search || '';
        } catch (error) {
          raw = '';
        }
      }
    }
    var query = String(raw || '');
    if (query.charAt(0) === '?') query = query.slice(1);
    if (!query) return '';
    var pairs = query.split('&');
    for (var i = 0; i < pairs.length; i += 1) {
      var parts = pairs[i].split('=');
      var key = decodeURIComponent(parts[0] || '').trim().toLowerCase();
      if (key !== 'intent') continue;
      var value = decodeURIComponent((parts[1] || '').replace(/\+/g, ' ')).trim().toLowerCase();
      if (value === 'medicare' || value === 'under-65' || value === 'losing-coverage') return value;
    }
    return '';
  }

  function easternDateParts(date) {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: SEASONAL_BANNER_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(date || new Date());
      var out = {};
      for (var i = 0; i < parts.length; i += 1) {
        if (parts[i].type !== 'literal') out[parts[i].type] = parts[i].value;
      }
      var year = Number(out.year);
      var month = Number(out.month);
      var day = Number(out.day);
      if (!year || !month || !day) return null;
      return { year: year, month: month, day: day };
    } catch (error) {
      return null;
    }
  }

  function seasonalBannerStorageKey(now) {
    var parts = easternDateParts(now || new Date());
    if (!parts) return '';
    return 'lhi-seasonal-banner-aep-' + parts.year + '-v1';
  }

  function isWithinSeasonalBannerWindow(now) {
    try {
      var parts = easternDateParts(now || new Date());
      if (!parts) return false;
      var start = (SEASONAL_BANNER_START_MONTH * 100) + SEASONAL_BANNER_START_DAY;
      var end = (SEASONAL_BANNER_END_MONTH * 100) + SEASONAL_BANNER_END_DAY;
      var key = (parts.month * 100) + parts.day;
      return key >= start && key <= end;
    } catch (error) {
      return false;
    }
  }

  function readIntentOverride(doc) {
    var root = doc || document;
    var meta = root.querySelector('meta[name="lhi-chrome-intent"]');
    if (meta && meta.getAttribute('content')) return String(meta.getAttribute('content')).trim().toLowerCase();
    var body = root.body;
    if (body && body.getAttribute('data-chrome-intent')) {
      return String(body.getAttribute('data-chrome-intent')).trim().toLowerCase();
    }
    return '';
  }

  function resolveChromeIntent(pathname, doc, search) {
    var override = readIntentOverride(doc);
    if (override === 'medicare' || override === 'under-65' || override === 'losing-coverage') {
      return override;
    }
    var path = normalizePath(pathname || currentPathname());
    if (pathLooksLikeMedicare(pathname || path)) return 'medicare';
    if (pathMatches(path, LOSING_COVERAGE_PATHS)) return 'losing-coverage';
    if (isMultiStatePage(path) || pathMatches(path, UNDER65_PATHS)) return 'under-65';
    return readQueryIntent(search);
  }

  function chromeGetHelpHref(intent) {
    if (intent === 'medicare') return '/get-help/?intent=medicare';
    if (intent === 'under-65') return '/get-help/?intent=under-65';
    if (intent === 'losing-coverage') return '/get-help/?intent=losing-coverage';
    return '/get-help/';
  }

  function shouldShowHealthSherpa(pathname, intent) {
    var path = normalizePath(pathname || currentPathname());
    if (path.indexOf('/lp/') === 0) return false;
    if (intent === 'medicare') return false;
    if (isMultiStatePage(path)) return false;
    return true;
  }

  function shouldShowSeasonalBanner(pathname, options) {
    try {
      var opts = options || {};
      if (!isWithinSeasonalBannerWindow(opts.now)) return false;
      var path = normalizePath(pathname || currentPathname());
      if (path.indexOf('/lp/') === 0) return false;
      try {
        var storageKey = seasonalBannerStorageKey(opts.now);
        if (storageKey && window.localStorage && window.localStorage.getItem(storageKey) === 'dismissed') {
          return false;
        }
      } catch (error) {
        // localStorage can be blocked; still evaluate path/intent rules.
      }
      if (path === '/' || path === '/coverage-center/') return true;
      var intent = opts.intent;
      if (intent == null) {
        intent = resolveChromeIntent(pathname, opts.doc, opts.search);
      }
      return intent === 'medicare';
    } catch (error) {
      return false;
    }
  }

  const navLinks = [
    ['/aca-health-insurance-lakeland-fl/', 'Individual'],
    ['/medicare/', 'Medicare'],
    ['/provider-prescription-check/', 'Doctors & Rx'],
    ['/plans/', 'Plans'],
    ['/carriers/', 'Carriers'],
    ['/blog/', 'Blog']
  ];

  function createHeader(intent) {
    var helpHref = chromeGetHelpHref(intent);
    var menuLinks = [
      ['/', 'Home'],
      ['/aca-health-insurance-lakeland-fl/', 'Individual and Family Coverage'],
      ['/medicare/', 'Medicare'],
      ['/provider-prescription-check/', 'Check doctors & Rx'],
      ['/plans/', 'Coverage Options'],
      ['/carriers/', 'Carriers'],
      ['/states/', "States I'm licensed in"],
      ['/current-client-review/', 'Current Clients'],
      ['/blog/', 'Blog'],
      ['/newsletter/', 'Newsletter'],
      ['/learning/', 'Learn'],
      ['/about/', 'About'],
      [helpHref, 'Get Help'],
      [phoneHref, phoneDisplay],
      [phoneHref, 'Call Now']
    ];
    const header = document.createElement('header');
    const headerLicenseTag = isMultiStateFooterPage(currentPathname())
      ? 'Licensed in 23 States · NPN #18213932'
      : 'FL #W371813';
    header.innerHTML = `
      <nav class="container">
        <div class="logo-container">
          <a class="brand-name" href="/">
            Lakeland Health Insurance
            <span class="license-tag">${headerLicenseTag}</span>
          </a>
          <button class="menu-button" type="button" aria-label="Toggle navigation menu" aria-expanded="false">
            <div class="ellipses" aria-hidden="true">
              <div class="dot"></div>
              <div class="dot"></div>
              <div class="dot"></div>
            </div>
          </button>
          <div class="dropdown-menu" id="dropdownMenu">
            ${menuLinks.map(([href, label]) => `<div class="menu-item"><a href="${href}">${label}</a></div>`).join('')}
          </div>
        </div>
        <ul class="nav-links">
          ${navLinks.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}
        </ul>
        <div class="cta-group">
          <a href="${helpHref}" class="cta-button">Plan review</a>
        </div>
      </nav>`;
    return header;
  }

  function hasStaticPageDisclosures() {
    return !!document.querySelector('.site-page-disclosures');
  }

  function createFooter(intent, pathname, options) {
    options = options || {};
    var skipFooterTpmo = options.skipFooterTpmo === true;
    var helpHref = chromeGetHelpHref(intent);
    var showHealthSherpa = shouldShowHealthSherpa(pathname, intent);
    const footer = document.createElement('footer');
    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div class="footer-column">
            <h3>Contact David</h3>
            <ul>
              <li><a href="${napPhoneHref}"><span aria-hidden="true">&#128222;</span> ${napPhoneDisplay}</a></li>
              <li><a href="mailto:david@lakelandhealthinsurance.com"><span aria-hidden="true">&#128231;</span> david@lakelandhealthinsurance.com</a></li>
              <li><a href="${messengerHref}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">&#128172;</span> David the Insurance Dude</a></li>
              <li><span aria-hidden="true">&#128205;</span> Lakeland Health Insurance · 2298 Lakeland Hills Blvd, Lakeland, FL 33805 · By appointment</li>
            </ul>
          </div>
          <div class="footer-column">
            <h3>Service Areas</h3>
            <ul class="service-area-list">
              <li><a href="/aca-health-insurance-lakeland-fl/">Lakeland</a></li>
              <li><a href="/brandon-health-insurance/">Brandon</a></li>
              <li><a href="/clearwater-health-insurance/">Clearwater</a></li>
              <li><a href="/davenport-health-insurance/">Davenport</a></li>
              <li><a href="/haines-city-health-insurance/">Haines City</a></li>
              <li><a href="/lake-alfred-health-insurance/">Lake Alfred</a></li>
              <li><a href="/largo-health-insurance/">Largo</a></li>
              <li><a href="/new-port-richey-health-insurance/">New Port Richey</a></li>
              <li><a href="/riverview-health-insurance/">Riverview</a></li>
              <li><a href="/st-petersburg-health-insurance/">St. Petersburg</a></li>
              <li><a href="/tampa-health-insurance/">Tampa</a></li>
              <li><a href="/wesley-chapel-health-insurance/">Wesley Chapel</a></li>
              <li><a href="/winter-haven-health-insurance/">Winter Haven</a></li>
              <li>Polk County</li>
              <li>${isMultiStateFooterPage(pathname) ? 'Remote assistance across 23 licensed states' : 'Remote assistance across Florida'}</li>
              <li><a href="/states/">States I'm licensed in</a></li>
            </ul>
          </div>
          <div class="footer-column">
            <h3>Quick Links</h3>
            <ul>
              <li><a href="/">Home</a></li>
              <li><a href="/aca-health-insurance-lakeland-fl/">Individual and Family Coverage</a></li>
              <li><a href="/losing-coverage/">Losing Coverage</a></li>
              <li><a href="/self-employed-health-insurance/">Self-Employed Coverage</a></li>
              <li><a href="/medicare/">Medicare</a></li>
              <li><a href="/plans/">Coverage Options</a></li>
              ${showHealthSherpa ? `<li><a href="${healthSherpaHref}" target="_blank" rel="noopener noreferrer">Self-Service ACA Quote</a></li>` : ''}
              <li><a href="/blog/">Blog</a></li>
              <li><a href="/newsletter/">Newsletter</a></li>
              <li><a href="/our-approach.html">Our Approach</a></li>
              <li><a href="/current-client-review/">Current Clients</a></li>
              <li><a href="${helpHref}">Request a plan review</a></li>
              <li><a href="/privacy-policy.html">Privacy Policy</a></li>
              <li><a href="/privacy-policy.html#meta-audience-choice">Ad tracking choices</a></li>
              <li><a href="/terms/">Terms of Service</a></li>
              <li><a href="/data-deletion/">Data Deletion</a></li>
            </ul>
          </div>
        </div>
        ${shouldShowTpmoDisclaimer(pathname) && !skipFooterTpmo ? `<div class="footer-tpmo" role="note">
          <p class="tpmo-standard-disclaimer">${shouldUseShipDisclaimer(pathname) ? medicareShipDisclaimer : tpmoDisclaimer}</p>
          <p class="tpmo-inventory-note">Company inventory note: The counts above reflect the licensed company inventory for the 2027 plan year in the Lakeland/Polk County service area, confirmed for ZIP 33812, as of October 1, 2026. They are not CMS counts or statewide Florida totals. Counts and available products vary by ZIP code, service area, plan year, and current company authorization. Confirm the ZIP code and current approved platform inventory before relying on these figures. Plan availability, benefits, networks, formularies, pharmacies, and costs are subject to the applicable plan documents and service area.</p>
        </div>` : ''}
        <div class="footer-bottom">
          <p>&copy; <span data-current-year></span> Lakeland Health Insurance. ${isMultiStateFooterPage(pathname) ? 'Lakeland-based licensed health insurance assistance across 23 licensed states.' : 'Lakeland-based health insurance assistance for Florida residents.'}</p>
          <p>David Huff | FL License #W371813 | NPN 18213932 | Lakeland Health Insurance is not an insurance carrier.</p>
          <p class="footer-aca-disclosure">Lakeland Health Insurance is a privately owned, licensed insurance agency. We are not affiliated with HealthCare.gov, the Health Insurance Marketplace, or any federal or state government agency.</p>
          <p style="margin-top: 1rem;">Powered by David the Insurance Dude</p>
        </div>
      </div>`;
    return footer;
  }

  function createSeasonalBanner(intent) {
    var banner = document.createElement('div');
    banner.id = BANNER_ID;
    banner.className = 'seasonal-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Medicare Annual Enrollment reminder');
    var bannerText = intent === 'medicare'
      ? 'Medicare Annual Enrollment is <strong>Oct 15–Dec 7</strong>. A review is not enrollment. <a href="/medicare/">See Medicare enrollment dates</a>'
      : 'Medicare Annual Enrollment is <strong>Oct 15–Dec 7</strong> · 2027 ACA Open Enrollment is <strong>Nov 1–Jan 15</strong>. A review is not enrollment. <a href="/medicare/">See Medicare enrollment dates</a>';
    banner.innerHTML = `
      <div class="seasonal-banner-inner">
        <p>${bannerText}</p>
        <button type="button" class="seasonal-banner-dismiss" aria-label="Dismiss Medicare enrollment reminder">Dismiss</button>
      </div>`;
    banner.querySelector('.seasonal-banner-dismiss').addEventListener('click', function () {
      try {
        var storageKey = seasonalBannerStorageKey();
        if (storageKey) window.localStorage.setItem(storageKey, 'dismissed');
      } catch (error) {
        // Ignore quota / privacy-mode failures.
      }
      banner.remove();
      document.body.classList.remove('has-seasonal-banner');
      var header = document.querySelector('header');
      if (header) header.classList.remove('has-seasonal-banner');
    });
    return banner;
  }

  function createFloatingActions() {
    const wrapper = document.createElement('div');
    wrapper.className = 'floating-actions';
    wrapper.setAttribute('aria-label', 'Call David Huff');

    const call = document.createElement('a');
    call.href = phoneHref;
    call.className = 'click-to-call';
    call.setAttribute('data-floating-call', 'true');
    call.setAttribute('aria-label', `Call ${phoneDisplay}`);
    call.innerHTML = `
      <span class="phone-icon" aria-hidden="true">&#128222;</span>
      <div class="floating-action-label">
        <span>Call: ${phoneDisplay}</span>
        <span style="font-size:0.8rem;opacity:0.9;">Direct agent line</span>
      </div>`;

    wrapper.append(call);
    return wrapper;
  }

  function removeOldFloatingActions() {
    document.querySelectorAll('.click-to-call, .lhi-floating-call, [data-floating-call], .messenger-button, .chat-widget-button').forEach((node) => node.remove());
  }

  var SITE_HEADER_HEIGHT_BUFFER_PX = 8;
  var siteHeaderResizeObserver = null;
  var observedSiteHeader = null;

  function syncSiteHeaderOffset() {
    var header = document.querySelector('header');
    var topStrip = document.querySelector('.top-strip');
    var bottom = 0;
    if (topStrip) {
      var stripRect = topStrip.getBoundingClientRect();
      if (stripRect.height > 0) bottom = Math.max(bottom, stripRect.bottom);
    }
    if (header) {
      var headerRect = header.getBoundingClientRect();
      if (headerRect.height > 0) bottom = Math.max(bottom, headerRect.bottom);
    }
    if (!bottom) return;
    var height = Math.ceil(bottom) + SITE_HEADER_HEIGHT_BUFFER_PX;
    document.documentElement.style.setProperty('--lhi-site-header-height', height + 'px');
  }

  function bindSiteHeaderOffsetObserver(header) {
    if (!header || typeof ResizeObserver === 'undefined') return;
    if (!siteHeaderResizeObserver) {
      siteHeaderResizeObserver = new ResizeObserver(function () {
        scheduleSiteHeaderOffsetSync();
      });
    } else if (observedSiteHeader && observedSiteHeader !== header) {
      try {
        siteHeaderResizeObserver.unobserve(observedSiteHeader);
      } catch (error) {}
    }
    siteHeaderResizeObserver.observe(header);
    observedSiteHeader = header;
  }

  function initSiteHeaderOffsetTracking(header) {
    var target = header || document.querySelector('header');
    if (!target) return;
    scheduleSiteHeaderOffsetSync();
    bindSiteHeaderOffsetObserver(target);
    if (document.fonts && typeof document.fonts.ready !== 'undefined') {
      document.fonts.ready.then(function () {
        scheduleSiteHeaderOffsetSync();
      }).catch(function () {
        scheduleSiteHeaderOffsetSync();
      });
    }
  }

  var headerOffsetFrame = null;
  function scheduleSiteHeaderOffsetSync() {
    if (headerOffsetFrame !== null) return;
    headerOffsetFrame = window.requestAnimationFrame(function () {
      headerOffsetFrame = null;
      syncSiteHeaderOffset();
    });
  }

  function loadBbbSeal() {
    if (window.LHIBbbSeal) {
      window.LHIBbbSeal.mount();
      return;
    }

    if (document.querySelector('script[src*="/js/bbb-seal.js"]')) return;

    const script = document.createElement('script');
    script.src = '/js/bbb-seal.js?v=20261009-bbb-profile-link';
    script.defer = true;
    document.body.append(script);
  }

  function wireMenu() {
    const menu = document.getElementById('dropdownMenu');
    const button = document.querySelector('.menu-button');
    if (!menu || !button) return;

    button.addEventListener('click', function (event) {
      event.stopPropagation();
      const isOpen = menu.classList.toggle('show');
      button.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', function (event) {
      if (!menu.contains(event.target) && !button.contains(event.target)) {
        menu.classList.remove('show');
        button.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function stripInlineDisclaimerDuplicates() {
    var allowed = new Set();
    document.querySelectorAll('.site-page-disclosures, .footer-tpmo').forEach(function (zone) {
      allowed.add(zone);
    });
    document.querySelectorAll('.tpmo-cta-disclaimer').forEach(function (node) {
      var parent = node;
      while (parent && parent !== document.body) {
        if (allowed.has(parent)) return;
        parent = parent.parentElement;
      }
      node.remove();
    });
    document.querySelectorAll('.site-page-disclosures').forEach(function (block) {
      var footer = document.querySelector('body > footer');
      if (!footer || block.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING) return;
      footer.parentNode.insertBefore(block, footer);
    });
  }

  function ensureSkipToMainLink() {
    if (document.querySelector('.lhi-skip-link, .hub-skip-link, .skip-link, .lp-skip-link')) return;
    var main = document.querySelector('main');
    if (!main) return;
    if (!main.id) main.id = 'main-content';
    var skip = document.createElement('a');
    skip.className = 'lhi-skip-link';
    skip.href = '#' + main.id;
    skip.textContent = 'Skip to main content';
    document.body.prepend(skip);
  }

  function normalizeTemplate() {
    document.querySelectorAll('.compliance-banner').forEach((node) => node.remove());
    stripInlineDisclaimerDuplicates();
    var pathname = currentPathname();
    var intent = resolveChromeIntent(pathname, document);
    ensureSkipToMainLink();
    const firstHeader = document.querySelector('header');
    const nextHeader = createHeader(intent);
    if (firstHeader) {
      firstHeader.replaceWith(nextHeader);
    } else {
      document.body.prepend(nextHeader);
    }

    var seasonalBanner = null;
    try {
      if (shouldShowSeasonalBanner(pathname, { intent: intent })) {
        seasonalBanner = createSeasonalBanner(intent);
        nextHeader.prepend(seasonalBanner);
        nextHeader.classList.add('has-seasonal-banner');
        document.body.classList.add('has-seasonal-banner');
      }
    } catch (error) {
      document.body.classList.remove('has-seasonal-banner');
      nextHeader.classList.remove('has-seasonal-banner');
      seasonalBanner = null;
    }

    const skipFooterTpmo = hasStaticPageDisclosures();
    const lastFooter = document.querySelector('footer');
    if (lastFooter) {
      lastFooter.replaceWith(createFooter(intent, pathname, { skipFooterTpmo: skipFooterTpmo }));
    } else {
      document.body.append(createFooter(intent, pathname, { skipFooterTpmo: skipFooterTpmo }));
    }

    removeOldFloatingActions();
    const floatingActions = createFloatingActions();
    const siteFooter = document.querySelector('body > footer');
    if (siteFooter) {
      siteFooter.before(floatingActions);
    } else {
      document.body.append(floatingActions);
    }
    document.body.classList.add('has-floating-actions');

    document.querySelectorAll('#current-year, [data-current-year]').forEach((node) => {
      node.textContent = new Date().getFullYear();
    });

    wireMenu();
    loadBbbSeal();
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      try {
        var swProto = typeof location !== 'undefined' && location.protocol;
        var canRegisterSw = !swProto || swProto === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
        if (typeof navigator.serviceWorker.getRegistration === 'function') {
          navigator.serviceWorker.getRegistration('/').then(function (reg) {
            if (reg && typeof reg.update === 'function') {
              return Promise.resolve(reg.update()).catch(function () {});
            } else if (canRegisterSw && typeof navigator.serviceWorker.register === 'function') {
              return Promise.resolve(navigator.serviceWorker.register('/sw.js')).catch(function () {});
            }
          }).catch(function () {});
        } else if (canRegisterSw && typeof navigator.serviceWorker.register === 'function') {
          Promise.resolve(navigator.serviceWorker.register('/sw.js')).catch(function () {});
        }
      } catch (error) {}
    }
    initSiteHeaderOffsetTracking(nextHeader);
    window.addEventListener('resize', scheduleSiteHeaderOffsetSync, { passive: true });
    window.addEventListener('orientationchange', scheduleSiteHeaderOffsetSync, { passive: true });
  }

  window.LHISiteChrome = {
    resolveIntent: resolveChromeIntent,
    getHelpHref: chromeGetHelpHref,
    shouldShowHealthSherpa: shouldShowHealthSherpa,
    shouldShowTpmoDisclaimer: shouldShowTpmoDisclaimer,
    shouldUseShipDisclaimer: shouldUseShipDisclaimer,
    isMultiStatePage: isMultiStatePage,
    isMultiStateFooterPage: isMultiStateFooterPage,
    shouldShowSeasonalBanner: shouldShowSeasonalBanner,
    isWithinSeasonalBannerWindow: isWithinSeasonalBannerWindow,
    bannerStorageKey: seasonalBannerStorageKey,
    bannerId: BANNER_ID,
    bannerTimezone: SEASONAL_BANNER_TIMEZONE,
    bannerWindowStart: { month: SEASONAL_BANNER_START_MONTH, day: SEASONAL_BANNER_START_DAY },
    bannerWindowEnd: { month: SEASONAL_BANNER_END_MONTH, day: SEASONAL_BANNER_END_DAY }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', normalizeTemplate);
  } else {
    normalizeTemplate();
  }
})();
