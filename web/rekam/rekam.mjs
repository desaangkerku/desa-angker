// Perekam video Desa Angker.
//   node rekam/rekam.mjs rekam/rencana/001-guling-jemuran.json [hasil.mp4]
// Membuka rekam.html di Chromium tanpa layar, menjalankan waktu halaman gambar demi gambar (30 per detik),
// memotret tiap gambar, lalu menggabungkannya dengan musik buatan sendiri menjadi MP4 1080x1920 untuk Reels.
// Laju gambar dibatasi 4 Mbps supaya berkas di bawah 50 MB (batas kirim Telegram dan penyimpanan Supabase gratis).
import { readFileSync, mkdtempSync, rmSync, mkdirSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename, resolve, dirname } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { buatMusik } from './musik.mjs';
import { siapkanSuara, JEDA_MULAI } from './suara.mjs';
import { lengkapiEfek } from '../src/rekam-pilihan.ts';

// Perekam tidak pernah menyentuh database: web berjalan di mode lokal (tangkapan layar memakai data contoh)
process.env.VITE_SUPABASE_URL = '';
process.env.VITE_SUPABASE_ANON_KEY = '';

// Ketajaman gambar: 2 = tajam penuh (1080x1920 asli). Di GitHub (tanpa kartu grafis) dipakai REKAM_SKALA=1.25 (sekitar 1,7x lebih cepat):
// digambar lebih kecil lalu diperbesar ke 1080x1920: lebih cepat, nyaris tak terlihat bedanya di HP.
const SKALA = Math.min(2, Math.max(1, Number(process.env.REKAM_SKALA) || 2));
const CEPAT = SKALA < 2;
const FPS = 30;
const [berkasRencana, keluar] = process.argv.slice(2);
if (!berkasRencana) {
  console.error('Pakai: node rekam/rekam.mjs rekam/rencana/<nama>.json [hasil.mp4]');
  process.exit(1);
}
const rencana = JSON.parse(readFileSync(berkasRencana, 'utf8'));
const hasil = resolve(keluar ?? `rekam/hasil/${basename(berkasRencana, '.json')}.mp4`);
mkdirSync(dirname(hasil), { recursive: true }); // folder hasil tidak ikut di GitHub (diabaikan .gitignore)
const sementara = mkdtempSync(join(tmpdir(), 'desa-rekam-'));
const musik = join(sementara, 'musik.wav');
// Narasi dulu: adegan bisa memanjang mengikuti suara Mbah, baru musik dibuat sesuai lama akhirnya
const narasi = await siapkanSuara(rencana, resolve(import.meta.dirname, 'suara', basename(berkasRencana, '.json')));
// Transisi dan zoom bervariasi diundi sekali di sini, supaya bunyi transisi dan gambarnya cocok
rencana.adegan = lengkapiEfek(rencana.adegan, rencana.judul ?? '');
const total = buatMusik(rencana, musik);
const awalAdegan = [];
rencana.adegan.reduce((t, a) => { awalAdegan.push(t); return t + a.detik; }, 0);
const jumlah = Math.round(total * FPS);
// Sampul (thumbnail): dipotret dari adegan hook (atau yang disebut rencana.sampul.adegan), sama dengan adeganSampul di src/rekam.ts
const iSampul = Math.min(rencana.adegan.length - 2, Math.max(0, rencana.sampul?.adegan ?? rencana.adegan.findIndex(a => a.gaya === 'besar' && !a.layar && !a.deret)));
const gambarSampul = Math.min(jumlah - 1, Math.round((awalAdegan[iSampul] + Math.min(rencana.adegan[iSampul].detik * 0.55, 1.8)) * FPS));
const berkasSampul = hasil.replace(/\.mp4$/, '') + '-sampul.jpg';

// Tanggal hari ini menurut WIB (selalu tanggal asli, supaya lencana DAY benar), jam diambil dari rencana.
// rencana.tanggal hanya untuk tempat Ocong ngumpet (dibaca di halaman rekam), bukan untuk jam.
const hari = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
// Tangkapan layar web tetap memakai tanggal rencana (info event: tanggal contoh, supaya tempat ngumpet malam ini tidak bocor)
const hariLayar = /^\d{4}-\d{2}-\d{2}$/.test(rencana.tanggal ?? '') ? rencana.tanggal : hari;
const jam = ((rencana.jam % 24) + 24) % 24;
const hh = String(Math.floor(jam)).padStart(2, '0'), mm = String(Math.round((jam % 1) * 60)).padStart(2, '0');
const waktu = new Date(`${hari}T${hh}:${mm}:00+07:00`).getTime();

const server = await createServer({ root: resolve(import.meta.dirname, '..'), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const alamat = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
let ffmpeg;
try {
  // Tangkapan layar web untuk adegan "layar" (HP yang memperlihatkan fitur web), malam hari supaya rumah ghaib terlihat
  const layar = {};
  for (const h of new Set(rencana.adegan.map(a => a.layar?.halaman).filter(Boolean))) {
    const hal = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
    try {
      await hal.clock.install({ time: new Date(`${hariLayar}T21:00:00+07:00`).getTime() });
      await hal.goto(`${alamat}?demo=${encodeURIComponent(h)}`);
      await hal.waitForFunction(() => window.demoSiap === true, null, { timeout: 30_000 });
      layar[h] = `data:image/jpeg;base64,${(await hal.screenshot({ type: 'jpeg', quality: 88 })).toString('base64')}`;
      console.log(`Tangkapan layar web: ${h}`);
    } catch (e) {
      console.error(`Tangkapan layar ${h} gagal, adegannya tanpa HP:`, e.message);
    } finally { await hal.close(); }
  }

  const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: SKALA });
  page.on('pageerror', e => console.error('Galat di halaman:', e.message));
  await page.clock.install({ time: waktu });
  await page.goto(`${alamat}rekam.html`);
  for (let i = 0; !(await page.evaluate(() => window.siapRekam === true)); i++) {
    if (i > 300) throw new Error('Halaman rekam tidak siap.');
    await new Promise(r => setTimeout(r, 100));
  }
  await page.clock.pauseAt(waktu + 30_000);
  await page.evaluate(g => window.pasangLayar(g), layar);
  await page.evaluate(r => window.rekam(r), rencana);

  // Suara: musik mengecil otomatis saat Mbah bicara (sidechain), lalu digabung dengan narasi
  const masukSuara = narasi.flatMap(n => ['-i', n.berkas]);
  let saring = '[1:a]anull[a]';
  if (narasi.length) {
    const jalur = narasi.map((n, k) => {
      const ms = Math.round((awalAdegan[n.adegan] + (n.mulai ?? JEDA_MULAI)) * 1000);
      return `[${k + 2}:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay=${ms}|${ms}[n${k}]`;
    });
    saring = `${jalur.join(';')};${narasi.map((_, k) => `[n${k}]`).join('')}amix=inputs=${narasi.length}:normalize=0,apad,asplit=2[nar1][nar2];`
      + '[1:a][nar1]sidechaincompress=threshold=0.015:ratio=10:attack=15:release=450[redam];'
      + '[redam][nar2]amix=inputs=2:duration=first:normalize=0:weights=0.85 1.15,alimiter=limit=0.95[a]';
  }
  ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-i', musik, ...masukSuara, '-filter_complex', saring, '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', CEPAT ? 'veryfast' : 'medium', '-crf', '19', '-maxrate', '4M', '-bufsize', '8M', '-pix_fmt', 'yuv420p',
    '-vf', 'scale=1080:1920:flags=lanczos', '-r', String(FPS), '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', hasil],
  { stdio: ['pipe', 'inherit', 'inherit'] });
  const selesai = new Promise((ok, gagal) => ffmpeg.on('close', k => (k === 0 ? ok() : gagal(new Error(`ffmpeg gagal (kode ${k})`)))));

  const mulai = Date.now();
  for (let i = 0; i < jumlah; i++) {
    await page.clock.runFor(Math.round(((i + 1) * 1000) / FPS) - Math.round((i * 1000) / FPS));
    const gambar = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ffmpeg.stdin.write(gambar)) await new Promise(r => ffmpeg.stdin.once('drain', r));
    if (i === gambarSampul) {
      await page.evaluate(() => window.sampul(true));
      await page.screenshot({ type: 'jpeg', quality: 92, path: berkasSampul });
      await page.evaluate(() => window.sampul(false));
    }
    if (i % FPS === 0) process.stdout.write(`\rMerekam ${Math.round((i / jumlah) * 100)}% (${Math.round((Date.now() - mulai) / 1000)} detik)`);
  }
  ffmpeg.stdin.end();
  await selesai;
  console.log(`\rSelesai: ${hasil} (${total} detik, direkam dalam ${Math.round((Date.now() - mulai) / 1000)} detik)`);
  if (CEPAT) { // sampul tetap 1080x1920 untuk Instagram
    const besar = `${berkasSampul}.besar.jpg`;
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', berkasSampul, '-vf', 'scale=1080:1920:flags=lanczos', '-q:v', '2', besar]);
    if (r.status === 0) renameSync(besar, berkasSampul);
  }
  console.log(`Sampul: ${berkasSampul}`);
} finally {
  ffmpeg?.stdin.destroyed || ffmpeg?.stdin.end();
  await browser.close();
  await server.close();
  rmSync(sementara, { recursive: true, force: true });
}
