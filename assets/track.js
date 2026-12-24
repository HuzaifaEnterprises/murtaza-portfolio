// Counts a page view once per page per browser session (see /api/track.js).
// To stop counting your own visits on a device, open any page with ?notrack=1 (undo with ?notrack=0).
(function () {
  try {
    var q = new URLSearchParams(location.search);
    if (q.get('notrack') === '1') localStorage.setItem('mm_notrack', '1');
    if (q.get('notrack') === '0') localStorage.removeItem('mm_notrack');
    if (localStorage.getItem('mm_notrack') || navigator.webdriver) return;

    var path = location.pathname.replace(/\/index(\.html)?$/, '/').replace(/(.)\/$/, '$1') || '/';
    var seen = JSON.parse(sessionStorage.getItem('mm_seen') || '[]');
    if (seen.indexOf(path) !== -1) return;

    var sid = sessionStorage.getItem('mm_sid');
    if (!sid) {
      sid = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
      });
      sessionStorage.setItem('mm_sid', sid);
    }

    // Only the other site's name is kept, never the full address it came from.
    var ref = '';
    if (document.referrer) {
      var host = new URL(document.referrer).hostname.replace(/^www\./, '');
      if (host !== location.hostname.replace(/^www\./, '')) ref = host;
    }

    var data = JSON.stringify({
      s: sid, p: path, r: ref,
      us: q.get('utm_source') || q.get('ref') || '', um: q.get('utm_medium') || '', uc: q.get('utm_campaign') || ''
    });
    var sent = navigator.sendBeacon && navigator.sendBeacon('/api/track', new Blob([data], { type: 'application/json' }));
    if (!sent) fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: data, keepalive: true });

    seen.push(path);
    sessionStorage.setItem('mm_seen', JSON.stringify(seen));
  } catch (e) {}
})();
