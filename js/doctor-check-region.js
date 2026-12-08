/* Shared by the ACA and Medicare 2027 doctor-check landing pages. */
document.addEventListener('DOMContentLoaded', function () {
  var intake = window.LHIGetHelpIntake;
  var ohio = document.getElementById('doctor-check-ohio').content;
  var zip = document.querySelector('input[name="zip_code"]:not([type="hidden"])');
  var doctor = document.querySelector('[data-ohio-placeholder]');
  var sms = document.querySelector('[data-ohio-href]');
  var defaultPlaceholder = doctor.placeholder;
  var defaultSms = sms.getAttribute('href');
  var blocks = ['.m27-title', '.m27-subhead', '.m27-trust', '.m27-agent'].map(function (selector) {
    var target = document.querySelector(selector);
    return { target: target, original: Array.from(target.childNodes), ohio: ohio.querySelector(selector) };
  });
  var floridaInventory = document.getElementById('medicareTpmoDisclaimer');
  var floridaNote = document.getElementById('floridaTpmoInventoryNote');
  var polk = document.getElementById('m27-polk-network-watchouts');
  var newsletter = document.getElementById('coverage-insider-newsletter');
  var showingOhio = false;

  function render() {
    var state = intake.doctorCheckState(zip.value);
    var useOhio = state === 'OH';
    if (useOhio !== showingOhio) {
      blocks.forEach(function (block) {
        var children = useOhio ? Array.from(block.ohio.cloneNode(true).childNodes) : block.original;
        block.target.replaceChildren.apply(block.target, children);
      });
      doctor.placeholder = useOhio ? doctor.dataset.ohioPlaceholder : defaultPlaceholder;
      sms.setAttribute('href', useOhio ? sms.dataset.ohioHref : defaultSms);
      showingOhio = useOhio;
    }
    if (polk) {
      polk.hidden = useOhio;
      newsletter.hidden = useOhio;
      floridaInventory.hidden = floridaNote.hidden = Boolean(state && state !== 'FL');
      intake.syncGetHelpMedicareDisclosures(state);
    }
  }

  render();
  zip.addEventListener('input', render);
});
