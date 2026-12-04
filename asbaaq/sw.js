/* Offline shell: network first (3s), then the saved copy. */
var CACHE = 'asbaaq-v2';
var SHELL = ['/asbaaq', '/asbaaq/manifest.json', '/asbaaq/icon-192.png', '/asbaaq/icon-512.png', '/asbaaq/apple-touch-icon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || SHELL.indexOf(url.pathname) < 0) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    var net = fetch(e.request).then(function (r) { if (r.ok) c.put(url.pathname, r.clone()); return r; });
    var slow = new Promise(function (_, no) { setTimeout(no, 3000); });
    return Promise.race([net, slow]).catch(function () { return c.match(url.pathname).then(function (m) { return m || net; }); });
  }));
});
