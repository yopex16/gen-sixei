/*
 * Menyusun aplikasi HP dari Portal.html, jadi portal dan aplikasi selalu memakai halaman yang sama.
 * Pakai: node aplikasi/bangun.js <folder hasil> [alamat server untuk pengujian]
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const [, , tujuan, serverUji] = process.argv;
if (!tujuan) throw new Error('Sebutkan folder hasilnya.');

let html = fs.readFileSync(path.join(__dirname, '../Portal.html'), 'utf8');
function ganti(lama, baru) {
  if (html.split(lama).length !== 2) throw new Error('Bagian ini harus ada tepat satu kali: ' + lama);
  html = html.replace(lama, () => baru);
}
const server = /const SERVER = '([^']+)';/.exec(html)[1];
if (serverUji) ganti(server, serverUji);
const asal = serverUji ? new URL(serverUji).origin : 'https://script.google.com https://script.googleusercontent.com';

const skrip = /<script>([\s\S]*)<\/script>/.exec(html)[1];
const sidik = "'sha256-" + crypto.createHash('sha256').update(skrip).digest('base64') + "'";
ganti('<base target="_top">\n', '');
ganti('<meta charset="utf-8">', `<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${sidik}; style-src 'unsafe-inline'; img-src 'self' data: blob: https://tile.openstreetmap.org; font-src data:; connect-src 'self' ${asal}; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#1c2a5a">
<meta name="apple-mobile-web-app-title" content="Gen-Sixei">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>Portal Anggota Gen-Sixei</title>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="ikon-192.png">
<link rel="apple-touch-icon" href="ikon-apel.png">`);

// Keterangan versi, dibaca aplikasi versi sebelumnya untuk memberi tahu apa yang baru.
const terbaru = vm.runInNewContext(/const RIWAYAT = (\[[\s\S]*?\n\]);/.exec(skrip)[1])[0];

const lain = ['manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', 'ikon-apel.png', 'lencana.png'];
const sw = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');
const versi = lain.reduce((h, b) => h.update(fs.readFileSync(path.join(__dirname, b))), crypto.createHash('sha256').update(html).update(sw)).digest('hex').slice(0, 12);

fs.mkdirSync(tujuan, { recursive: true });
fs.writeFileSync(path.join(tujuan, 'index.html'), html);
fs.writeFileSync(path.join(tujuan, 'versi.json'), JSON.stringify(terbaru));
fs.writeFileSync(path.join(tujuan, '.nojekyll'), '');   // GitHub Pages menyajikan berkasnya apa adanya
fs.writeFileSync(path.join(tujuan, 'sw.js'), sw.replace('__VERSI__', versi).replace('__SIDIK__', crypto.createHash('sha256').update(html).digest('hex')));
lain.forEach(b => fs.copyFileSync(path.join(__dirname, b), path.join(tujuan, b)));
console.log('versi ' + terbaru.versi + ', simpanan gen-sixei-' + versi);
