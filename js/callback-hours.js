// Public hours follow Lakeland time, independent of the visitor’s time zone.
(function () {
  'use strict';

  const minute = 60000;
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let clock;
  function getClock() {
    if (!clock) clock = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    });
    return clock;
  }

  function schedule(ms) {
    const parts = Object.fromEntries(getClock().formatToParts(ms).map(part => [part.type, part.value]));
    const day = days.indexOf(parts.weekday);
    const time = Number(parts.hour) * 60 + Number(parts.minute);
    const open = day !== 0 && time >= (day === 6 ? 570 : 510) && time < (day === 6 ? 930 : 1110);
    return { day, time, open };
  }

  // Jump to the next local opening, correcting for a DST transition over the weekend.
  function nextOpening(ms) {
    const { day, time, open } = schedule(ms);
    if (open) return ms;
    let offset = day === 0 || time >= (day === 6 ? 930 : 1110) ? 1 : 0;
    if ((day + offset) % 7 === 0) offset++;
    const target = (day + offset) % 7 === 6 ? 570 : 510;
    const estimate = (Math.floor(ms / minute) + offset * 1440 + target - time) * minute;
    return estimate + (target - schedule(estimate).time) * minute;
  }

  const unknown = Object.freeze({ mode: 'unknown', note: 'David reviews requests during business hours.' });
  function current() {
    try {
      const ms = Date.now();
      if (schedule(ms).open) {
        return { mode: 'available', note: 'Call David or request a callback during business hours.' };
      }
      const start = schedule(nextOpening(ms));
      const hour = Math.floor(start.time / 60);
      const label = days[start.day] + ' at ' + (hour % 12 || 12) + ':' +
        String(start.time % 60).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM') + ' ET';
      return { mode: 'offline', note: 'The next scheduled review period starts ' + label + '.' };
    } catch {
      // Keep the form usable on devices without Eastern time-zone data.
      return unknown;
    }
  }

  if (window.LHICallbackHours) return;

  function render() {
    const state = current();
    document.querySelectorAll('[data-callback-note], #rxDeskStatusText, #thanksSpotDeskStatus').forEach(el => {
      if (el.textContent !== state.note) el.textContent = state.note;
    });
    const dot = document.getElementById('rxDeskStatusDot');
    if (dot) dot.style.background = state.mode === 'available' ? '#10B981' : '#D4A843';
    document.querySelectorAll('[data-callback-receipt]').forEach(el => {
      const message = (state.mode === 'available' ? unknown.note : state.note) +
        ' You do not need to submit your request again.';
      if (el.textContent !== message) el.textContent = message;
    });
    document.dispatchEvent(new CustomEvent('lhi:desk-change', { detail: state }));
  }

  let timer;
  function refresh() {
    clearTimeout(timer);
    if (document.hidden) return;
    render();
    timer = setTimeout(refresh, minute - Date.now() % minute + 50);
  }

  window.LHICallbackHours = Object.freeze({ current, render });
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  refresh();
})();
