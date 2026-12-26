/*
 * Menyimpan berkas aplikasi di HP, supaya halamannya terbuka tanpa internet.
 * Data anggota tidak lewat sini: data disimpan oleh halamannya sendiri dan hanya setelah pemiliknya masuk.
 * VERSI diisi bangun.js dan berganti setiap kali isi aplikasi berubah.
 */
const VERSI = 'gen-sixei-1f1024c92625';
const BERKAS = ['./', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', 'ikon-apel.png'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(VERSI).then(function (c) {
    return c.addAll(BERKAS.map(function (b) { return new Request(b, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (semua) {
    return Promise.all(semua.filter(function (n) { return n.indexOf('gen-sixei-') === 0 && n !== VERSI; })
      .map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (ev) {
  const r = ev.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  ev.respondWith(caches.open(VERSI).then(function (c) {
    return c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true });
  }).then(function (ada) { return ada || fetch(r); }));
});
