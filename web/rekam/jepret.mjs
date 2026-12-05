// Pratinjau cepat tanpa suara: memotret beberapa detik tertentu dari sebuah rencana, atau satu lembar kontak.
//   node rekam/jepret.mjs rekam/rencana/002-guling-jemuran.json folder-hasil [jarak-detik=1]
// Hasil: folder-hasil/NN.jpg (satu gambar tiap jarak-detik) dan kontak.jpg (semuanya dijajar).
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const [berkas, folder, jarakArg] = process.argv.slice(2);
if (!berkas || !folder) { console.error('Pakai: node rekam/jepret.mjs <rencana.json> <folder> [jarak-detik]'); process.exit(1); }
const jarak = Number(jarakArg ?? 1);
const rencana = JSON.parse(readFileSync(berkas, 'utf8'));
mkdirSync(folder, { recursive: true });
const total = rencana.adegan.reduce((s, a) => s + a.detik, 0);
const hari = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
const jam = ((rencana.jam % 24) + 24) % 24;
const waktu = new Date(`${hari}T${String(Math.floor(jam)).padStart(2, '0')}:${String(Math.round((jam % 1) * 60)).padStart(2, '0')}:00+07:00`).getTime();

const server = await createServer({ root: resolve(import.meta.dirname, '..'), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('Galat di halaman:', e.message));
  await page.clock.install({ time: waktu });
  await page.goto(`${server.resolvedUrls.local[0]}rekam.html`);
  for (let i = 0; !(await page.evaluate(() => window.siapRekam === true)); i++) {
    if (i > 300) throw new Error('Halaman rekam tidak siap.');
    await new Promise(r => setTimeout(r, 100));
  }
  await page.clock.pauseAt(waktu + 30_000);
  await page.evaluate(r => window.rekam(r), rencana);
  const daftar = [];
  let kini = 0;
  for (let t = 0.5, n = 0; t < total; t += jarak, n++) {
    // maju per 1/30 detik supaya animasi sama seperti saat merekam
    while (kini < t) { await page.clock.runFor(33); kini += 0.033; }
    const nama = join(folder, `${String(n).padStart(2, '0')}.jpg`);
    await page.screenshot({ path: nama, type: 'jpeg', quality: 80 });
    daftar.push(nama);
  }
  const kolom = 8;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', join(folder, '%02d.jpg'),
    '-vf', `scale=180:320,tile=${kolom}x${Math.ceil(daftar.length / kolom)}:padding=4`, '-frames:v', '1', join(folder, 'kontak.jpg')]);
  console.log(`${daftar.length} gambar di ${folder}`);
} finally {
  await browser.close();
  await server.close();
}
