# Aplikasi anggota Gen-Sixei

Aplikasi web yang bisa dipasang di layar utama HP dan dibuka tanpa internet: https://yopex16.github.io/gen-sixei/

Repositori ini hanya berisi kode halamannya. **Data anggota tidak pernah disimpan di sini.** Datanya ada di
spreadsheet pengurus, dan aplikasi mengambilnya lewat Google Script setelah anggota masuk dengan passwordnya.

| Bagian | Isi |
|---|---|
| `Portal.html` | Halaman anggota. Berkas yang sama dipakai di portal Google Script. |
| `aplikasi/` | Bagian yang membuatnya bisa dipasang dan dibuka offline, serta `bangun.js` yang menyusunnya. |
| `docs/` | Hasil susunan yang disajikan GitHub Pages. Jangan diubah langsung. |

Setelah mengubah `Portal.html` atau isi `aplikasi/`, susun ulang dengan `node aplikasi/bangun.js docs`,
lalu salin `Portal.html` ke proyek Google Script supaya portal dan aplikasi tetap sama.

Setiap menerbitkan versi baru, tambahkan catatannya di awal daftar `RIWAYAT` dalam `Portal.html`. `bangun.js`
menyalinnya ke `docs/versi.json`, lalu aplikasi yang sudah terpasang di HP memberi tahu anggota dan memperbarui
dirinya setelah tombol **Perbarui aplikasi** ditekan. Data di HP tidak dihapus.
