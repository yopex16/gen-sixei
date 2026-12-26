/*
 * Menyimpan berkas aplikasi di HP, supaya halamannya terbuka tanpa internet.
 * Data anggota tidak lewat sini: data disimpan oleh halamannya sendiri dan hanya setelah pemiliknya masuk.
 * VERSI diisi bangun.js dan berganti setiap kali isi aplikasi berubah. Versi baru diunduh di belakang layar, lalu
 * menunggu sampai anggota menekan Perbarui, atau sampai aplikasinya ditutup dan dibuka lagi.
 */
const VERSI = 'gen-sixei-520ec9c4712e';
const BERKAS = ['./', 'versi.json', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', 'ikon-apel.png'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(VERSI).then(function (c) {
    return c.addAll(BERKAS.map(function (b) { return new Request(b, { cache: 'reload' }); }));
  }).then(function () { return caches.keys(); }).then(function (semua) {
    // Versi 7 ke bawah tidak punya versi.json maupun tombol Perbarui, jadi langsung diganti.
    return Promise.all(semua.filter(function (n) { return n.indexOf('gen-sixei-') === 0 && n !== VERSI; }).map(function (n) {
      return caches.open(n).then(function (c) { return c.match('versi.json'); });
    }));
  }).then(function (ada) { if (ada.some(function (x) { return !x; })) return self.skipWaiting(); }));
});

self.addEventListener('message', function (ev) {
  if (ev.data === 'perbarui') self.skipWaiting();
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
