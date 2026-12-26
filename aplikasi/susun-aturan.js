/**
 * Menyusun isi halaman "Belajar aturan" dari aplikasi/aturan/*.md dan istilah.txt ke dalam Portal.html.
 * Pakai: node aplikasi/susun-aturan.js [--periksa]   (--periksa: hanya memeriksa, tidak menulis)
 *
 * Bentuk satu entri:
 *   ## id | Judul
 *   topik: anggota, administrasi
 *   sumber: ART 6; PO I 3; Juknis 1
 *   diganti: PO V 9               (boleh kosong: bagian juknis 2017 yang sudah diatur ulang di PO 2024)
 *   cari: kata lain yang mungkin dipakai pembaca
 *   inti: Satu kalimat jawaban singkat.
 *   Paragraf, atau butir yang diawali "- "
 *   lihat: id-lain, id-lain
 */
const fs = require('fs'), path = require('path');
const FOLDER = path.join(__dirname, 'aturan'), HALAMAN = path.join(__dirname, '../Portal.html');
const TOPIK = ['dasar', 'anggota', 'ranting', 'cabang', 'pengurus', 'jabatan', 'pembina', 'sidang', 'uang', 'administrasi', 'surat', 'kader', 'atribut', 'disiplin'];
const PASAL = { AD: 21, ART: 34, 'PO I': 32, 'PO II': 11, 'PO III': 27, 'PO IV': 3, 'PO V': 14, 'PO VI': 10, Juknis: 8 };

function sumber(teks, salah) {
  return teks.split(';').map(s => s.trim()).filter(Boolean).map(s => {
    const m = /^(AD|ART|PO (?:I|II|III|IV|V|VI)|Juknis) (\d+)$/.exec(s);
    if (!m || +m[2] < 1 || +m[2] > PASAL[m[1]]) salah('sumber tidak dikenal: ' + s);
    return s;
  });
}

function bacaEntri(berkas, kesalahan) {
  return fs.readFileSync(path.join(FOLDER, berkas), 'utf8').split(/^## /m).slice(1).map(blok => {
    const [kepala, ...baris] = blok.trim().split('\n'), [id, judul] = kepala.split(' | ').map(x => (x || '').trim());
    const salah = p => kesalahan.push(berkas + ' ' + id + ': ' + p);
    const e = { id, judul, topik: [], sumber: [], diganti: [], cari: '', inti: '', isi: [], lihat: [] };
    if (!/^[a-z0-9-]+$/.test(id) || !judul) salah('kepala salah');
    baris.map(b => b.trim()).filter(Boolean).forEach(b => {
      const m = /^(topik|sumber|diganti|cari|inti|lihat): (.*)$/.exec(b);
      if (!m) return e.isi.push(b);
      const daftar = m[2].split(',').map(x => x.trim()).filter(Boolean);
      if (m[1] === 'topik' || m[1] === 'lihat') e[m[1]] = daftar;
      else if (m[1] === 'sumber' || m[1] === 'diganti') e[m[1]] = sumber(m[2], salah);
      else e[m[1]] = m[2].trim();
    });
    if (!e.inti) salah('tanpa inti');
    if (!e.sumber.length) salah('tanpa sumber');
    if (!e.topik.length || e.topik.some(t => !TOPIK.includes(t))) salah('topik tidak dikenal: ' + e.topik);
    if (/[—–→·]/.test(blok)) salah('tanda baca yang tidak dipakai di aplikasi');
    return e;
  });
}

function susun() {
  const kesalahan = [], entri = [];
  fs.readdirSync(FOLDER).filter(f => /\.md$/.test(f)).sort().forEach(f => entri.push(...bacaEntri(f, kesalahan)));
  const ada = {};
  entri.forEach(e => { if (ada[e.id]) kesalahan.push('id berulang: ' + e.id); ada[e.id] = e; });
  entri.forEach(e => e.lihat.forEach(l => { if (!ada[l] || l === e.id) kesalahan.push(e.id + ': lihat ' + l + ' tidak ada'); }));
  const istilah = fs.readFileSync(path.join(FOLDER, 'istilah.txt'), 'utf8').split('\n').filter(b => b.trim() && !b.startsWith('#')).map(b => {
    const [kata, arti, id] = b.split(' | ').map(x => (x || '').trim());
    if (!kata || !arti || !ada[id]) kesalahan.push('istilah ' + kata + ': id ' + id + ' tidak ada');
    return [kata, arti, id];
  }).sort((a, b) => a[0].localeCompare(b[0], 'id'));
  istilah.forEach((x, i) => { if (i && x[0].toLowerCase() === istilah[i - 1][0].toLowerCase()) kesalahan.push('istilah berulang: ' + x[0]); });
  const dibahas = new Set(entri.flatMap(e => e.sumber)), belum = [];
  Object.keys(PASAL).forEach(k => { for (let i = 1; i <= PASAL[k]; i++) if (!dibahas.has(k + ' ' + i)) belum.push(k + ' ' + i); });
  return { entri, istilah, kesalahan, belum };
}

/** Bentuk ringkas untuk halaman, satu entri per baris: [id, judul, topik, sumber, inti, isi, lihat, cari, diganti]. */
function ringkas(h) {
  const baris = daftar => daftar.map(x => JSON.stringify(x).replace(/</g, '\\u003c')).join(',\n');
  return 'const ATURAN = {\nentri: [\n' + baris(h.entri.map(e => [e.id, e.judul, e.topik, e.sumber, e.inti, e.isi, e.lihat, e.cari].concat(e.diganti.length ? [e.diganti] : []))) +
    '\n],\nistilah: [\n' + baris(h.istilah) + '\n]\n};';
}

module.exports = { susun, ringkas, TOPIK, PASAL };
if (require.main === module) {
  const h = susun();
  console.log(h.entri.length + ' entri, ' + h.istilah.length + ' istilah, ' + ringkas(h).length + ' huruf');
  if (h.belum.length) console.log('Belum dibahas: ' + h.belum.join(', '));
  if (h.kesalahan.length) { console.log(h.kesalahan.join('\n')); process.exit(1); }
  if (!process.argv.includes('--periksa')) {
    const s = fs.readFileSync(HALAMAN, 'utf8'), pola = /^const ATURAN = \{$[\s\S]*?^\};$/m;
    if (!pola.test(s)) throw new Error('Tempat ATURAN tidak ada di Portal.html');
    fs.writeFileSync(HALAMAN, s.replace(pola, () => ringkas(h)));
  }
}
