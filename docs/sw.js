/*
 * Menyimpan berkas aplikasi di HP, supaya halamannya terbuka tanpa internet.
 * Data anggota tidak lewat sini: data disimpan oleh halamannya sendiri dan hanya setelah pemiliknya masuk.
 * VERSI diisi bangun.js dan berganti setiap kali isi aplikasi berubah. Versi baru diunduh di belakang layar, lalu
 * menunggu sampai anggota menekan Perbarui, atau sampai aplikasinya ditutup dan dibuka lagi.
 */
const VERSI = 'gen-sixei-255d42cc43bd';
const SIDIK = '4d4a027fb3f7952b00526652bb11dbc7e27ee25a401f939980c6995307b6615e';   // SHA-256 halamannya
const BERKAS = ['versi.json', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', 'ikon-apel.png', 'lencana.png'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(VERSI).then(function (c) {
    return Promise.all([ambilHalaman().then(function (r) { return c.put('./', r); }),
      c.addAll(BERKAS.map(function (b) { return new Request(b, { cache: 'reload' }); }))]);
  }).then(function () { return caches.keys(); }).then(function (semua) {
    // Langsung diganti: versi 7 ke bawah, yang tidak punya versi.json maupun tombol Perbarui, dan versi 22, yang layarnya
    // kosong untuk pengurus cabang.
    return Promise.all(semua.filter(function (n) { return n.indexOf('gen-sixei-') === 0 && n !== VERSI; }).map(function (n) {
      return caches.open(n).then(function (c) { return c.match('versi.json'); }).then(function (r) { return r ? r.json() : { versi: 0 }; });
    }));
  }).then(function (lama) { if (lama.some(function (x) { return !x.versi || x.versi === 22; })) return self.skipWaiting(); }));
});

/** Halaman yang baru saja dibuka biasanya masih dipegang browser, jadi tidak diunduh dua kali. Kalau isinya lain, diunduh ulang. */
function ambilHalaman() {
  return fetch('./').then(function (r) {
    return r.clone().arrayBuffer().then(function (b) { return crypto.subtle.digest('SHA-256', b); }).then(function (h) {
      const sidik = Array.from(new Uint8Array(h)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
      if (r.ok && sidik === SIDIK) return r;
      return fetch('./', { cache: 'reload' }).then(function (b) { if (!b.ok) throw new Error('Halamannya belum bisa diunduh.'); return b; });
    });
  });
}

self.addEventListener('message', function (ev) {
  if (ev.data === 'perbarui') self.skipWaiting();
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (semua) {
    return Promise.all(semua.filter(function (n) { return n.indexOf('gen-sixei-') === 0 && n !== VERSI; })
      .map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

/* Isinya sudah dibuka browser dengan kunci milik HP ini. Notifikasi dengan tanda yang sama saling menggantikan. */
self.addEventListener('push', function (ev) {
  let p = {};
  try { p = ev.data.json(); } catch (e) { /* tetap ditampilkan, karena browser mewajibkannya */ }
  ev.waitUntil(Promise.all([
    self.registration.showNotification(p.judul || 'Gen-Sixei', {
      body: p.isi || 'Buka aplikasi untuk membacanya.', icon: 'ikon-192.png', badge: 'lencana.png', lang: 'id',
      tag: p.tanda || 'gen-sixei', renotify: true, vibrate: [200, 100, 200]
    }),
    jendela().then(function (w) { w.forEach(function (j) { j.postMessage('selaras'); }); })
  ]));
});

self.addEventListener('notificationclick', function (ev) {
  ev.notification.close();
  ev.waitUntil(jendela().then(function (w) {
    if (!w.length) return self.clients.openWindow('./?buka=notifikasi');
    w[0].postMessage('notifikasi');
    return w[0].focus();
  }));
});

function jendela() { return self.clients.matchAll({ type: 'window', includeUncontrolled: true }); }

self.addEventListener('fetch', function (ev) {
  const r = ev.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  ev.respondWith(caches.open(VERSI).then(function (c) {
    return c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true });
  }).then(function (ada) { return ada || fetch(r); }));
});
