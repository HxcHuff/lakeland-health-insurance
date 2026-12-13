(function (global) {
  'use strict';

  var canonical = Object.freeze({
    e164: '+18636403102',
    display: '(863) 640-3102',
    href: 'tel:+18636403102',
    local: '863-640-3102'
  });

  var callTracking = Object.freeze({
    e164: '+18636403102',
    display: '(863) 640-3102',
    href: 'tel:+18636403102',
    local: '863-640-3102'
  });

  global.LHIPhone = Object.freeze({
    canonical: canonical,
    callTracking: callTracking
  });
  // Contact controls are shared by the full site and the compact campaign layouts.
  // Fetch availability only where a callback action or receipt actually exists.
  var doc = global.document;
  if (!doc || !doc.querySelector) return;
  function loadCallbackHours() {
    if (global.LHICallbackHours || doc.querySelector('script[data-callback-hours]')) return;
    if (!doc.querySelector('form[data-funnel-event="Lead"], [data-callback-receipt], #rxDeskStatusText')) return;
    var script = doc.createElement('script');
    script.src = '/js/callback-hours.js';
    script.setAttribute('data-callback-hours', '');
    doc.head.appendChild(script);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', loadCallbackHours, { once: true });
  else loadCallbackHours();
})(typeof window !== 'undefined' ? window : globalThis);
