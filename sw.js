/* Surat Kilat Digital v2.2 — service worker. HANYA aset statis milik sendiri.
   Permintaan ke Apps Script (lintas origin), metode selain GET, dan data surat tidak pernah disimpan.
   Pencipta: A Mustopa F — Tlp. 085956686001 */
var VERSI = 'skd-v2.2-1';
var ASET = [
  '/', '/index.html', '/css/tailwind.css', '/manifest.webmanifest', '/favicon.svg',
  '/js/config.js', '/js/core.js', '/js/ui.js', '/js/engine-b.js', '/js/export.js',
  '/js/pages-publik.js', '/js/pages-dashboard.js', '/js/pages-surat.js', '/js/pages-persetujuan.js', '/js/pages-masuk.js',
  '/js/pages-arsip.js', '/js/pages-admin.js', '/js/pages-template.js', '/js/pages-template-lanjut.js', '/js/app.js',
  '/fonts/inter-latin-400-normal.woff2', '/fonts/inter-latin-500-normal.woff2', '/fonts/inter-latin-600-normal.woff2', '/fonts/inter-latin-700-normal.woff2',
  '/fonts/material-symbols-sub.woff2', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) {
    /* satu aset gagal tidak menggagalkan pemasangan */
    return Promise.all(ASET.map(function (u) { return c.add(u).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;         // Apps Script dan semua POST lewat jaringan langsung
  if (r.mode === 'navigate') {                                                  // halaman: jaringan dulu, cadangan index.html
    e.respondWith(fetch(r).catch(function () { return caches.match('/index.html').then(function (x) { return x || caches.match('/'); }); }));
    return;
  }
  if (u.pathname.indexOf('/js/vendor/') === 0 || u.pathname.indexOf('/fonts/') === 0 || u.pathname.indexOf('/icons/') === 0) {   // aset besar: cache dulu
    e.respondWith(caches.match(r).then(function (x) { return x || fetch(r).then(function (res) { if (res.ok) { var c = res.clone(); caches.open(VERSI).then(function (ch) { ch.put(r, c); }); } return res; }); }));
    return;
  }
  e.respondWith(fetch(r).then(function (res) {                                    // JS, CSS, manifest: jaringan dulu agar versi selalu serasi, cache saat offline
    if (res.ok) { var c = res.clone(); caches.open(VERSI).then(function (ch) { ch.put(r, c); }); }
    return res;
  }).catch(function () { return caches.match(r); }));
});
