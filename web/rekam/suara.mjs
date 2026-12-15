// Narasi suara Mbah Kunci untuk tiap adegan (kolom "suara" di rencana), dibuat dengan Gemini TTS (jatah gratis).
// Seluruh narasi satu video dibuat dalam SATU permintaan (jatah gratisnya cuma beberapa permintaan per hari, dan
// suaranya jadi konsisten), lalu dipotong per adegan di jeda hening yang paling panjang.
// Hasil disimpan di rekam/suara/<nama-rencana>/NN.m4a (+ NN.txt berisi teksnya) dan ikut diunggah ke GitHub,
// jadi video bisa direkam ulang tanpa meminta suara lagi.
//
// Kunci Gemini dibaca dari GEMINI_API_KEY, atau dari berkas teks yang ditunjuk KUNCI_GEMINI
// (bawaan: ~/Downloads/Desa Angker/rahasia/kunci-gemini.txt). Kunci tidak pernah dicetak.
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir, homedir } from 'node:os';

/** jeda sebelum Mbah mulai bicara dan sesudah selesai, dalam detik */
export const JEDA_MULAI = 0.3, JEDA_AKHIR = 0.55;
/** tempo "cepat" (rencana.tempo): jeda lebih rapat, gaya bicara lebih lincah */
const JEDA_CEPAT = { mulai: 0.12, akhir: 0.22 };
/** Suara tokoh lain saat rencana.suaraTokoh aktif (percakapan dua suara dalam satu permintaan Gemini). */
const SUARA_TOKOH = process.env.GEMINI_SUARA_TOKOH || 'Puck';
const NAMA_PEMBICARA = { mbah: 'Mbah', ocong: 'Ocong', bono: 'Ocong', tukang: 'Ocong' };
/** Suara bawaan Gemini yang dipakai; bisa diganti lewat GEMINI_SUARA (mis. Charon, Enceladus, Algenib). */
const SUARA = process.env.GEMINI_SUARA || 'Algenib';
// Satu kalimat arahan di depan, sesuai format yang dikenali Gemini ("Bacakan dengan …:"), supaya arahannya tidak ikut terbaca.
// Kalau tetap terbaca, bagian itu dibuang saat penyelarasan (sejajar.py).
const GAYA = 'Bacakan dengan suara kakek tua yang ramah, hangat, agak serak dan jenaka seperti tokoh kakek di film animasi 3D, tempo santai seperti mendongeng ke cucu, beri jeda di antara kalimat:';
/** Rapikan hasil Gemini: buang dengung rendah, tebalkan sedikit, gema ruangan tipis, keraskan merata. */
const OLAH = 'highpass=f=70,equalizer=f=180:t=q:w=1:g=2,aecho=0.85:0.5:45:0.1,loudnorm=I=-15:TP=-1.5';

const ff = args => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args]);
const lama = berkas => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', berkas]).toString().trim());

function kunciGemini() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  const pilihan = [join(homedir(), 'Downloads', 'Desa Angker', 'rahasia', 'kunci-gemini.txt'), join(homedir(), 'Downloads', 'kunci-gemini.txt')];
  const berkas = process.env.KUNCI_GEMINI || pilihan.find(f => existsSync(f)) || pilihan[0];
  if (!existsSync(berkas)) return null;
  const isi = readFileSync(berkas, 'utf8').replace(/\s+/g, '');
  return isi || null;
}

async function gemini(jalan, kunci, isi) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/${jalan}`, {
    method: isi ? 'POST' : 'GET',
    headers: { 'x-goog-api-key': kunci, 'Content-Type': 'application/json' },
    body: isi ? JSON.stringify(isi) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const pesan = j.error?.message ?? `HTTP ${r.status}`;
    if (r.status === 429) throw new Error(`Jatah gratis suara Gemini hari ini habis. Coba lagi besok. (${pesan})`);
    if (r.status === 400 || r.status === 403) throw new Error(`Kunci Gemini ditolak, cek lagi isinya. (${pesan})`);
    throw new Error(`Gemini gagal: ${pesan}`);
  }
  return j;
}

/** Model TTS terbaru yang tersedia untuk kunci ini (bisa dipaksa lewat GEMINI_TTS_MODEL). */
async function modelTts(kunci) {
  if (process.env.GEMINI_TTS_MODEL) return process.env.GEMINI_TTS_MODEL;
  const j = await gemini('models?pageSize=1000', kunci);
  const ada = (j.models ?? []).map(m => m.name).filter(n => /tts/i.test(n));
  if (!ada.length) throw new Error('Tidak ada model suara (TTS) Gemini untuk kunci ini.');
  const nilai = n => (/flash/.test(n) ? 1000 : 0) + Number((n.match(/(\d+(?:\.\d+)?)/) ?? [0, 0])[1]) * 10;
  return ada.sort((a, b) => nilai(b) - nilai(a))[0].replace(/^models\//, '');
}

/** Daftar jeda hening [mulai, selesai] dalam berkas suara. */
function jedaHening(berkas) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', berkas, '-af', 'silencedetect=noise=-38dB:d=0.35', '-f', 'null', '-'], { encoding: 'utf8' });
  const jeda = [];
  let mulai = null;
  for (const baris of r.stderr.split('\n')) {
    const m = baris.match(/silence_start: ([\d.]+)/), s = baris.match(/silence_end: ([\d.]+)/);
    if (m) mulai = Number(m[1]);
    if (s && mulai !== null) { jeda.push([mulai, Number(s[1])]); mulai = null; }
  }
  return jeda;
}

/** Rekaman utuh dari Gemini disimpan, jadi pemotongan bisa diulang tanpa meminta suara lagi. */
async function mintaGemini(baris, utuh, rencana = {}) {
  const kunci = kunciGemini();
  if (!kunci) throw new Error('Kunci Gemini belum ada. Isi berkas Downloads/Desa Angker/rahasia/kunci-gemini.txt dengan kunci dari aistudio.google.com (lihat 2-PANDUAN-UTAMA.txt).');
  const model = await modelTts(kunci);
  const mbah = baris.every(b => b.siapa === 'mbah');
  const cepat = rencana.tempo === 'cepat', suara = mbah ? SUARA : SUARA_TOKOH;
  console.log(`Membuat suara ${mbah ? 'Mbah' : 'Ocong'} dengan ${model} (suara ${suara})…`);
  const gaya = mbah
    ? (cepat ? GAYA.replace('tempo santai seperti mendongeng ke cucu, beri jeda di antara kalimat', 'tempo lincah dan sigap seperti pembawa acara, jeda antarkalimat singkat') : GAYA)
    : 'Bacakan dengan suara hantu pocong muda yang polos, cempreng, lucu, bicara cepat dan gampang panik seperti tokoh kartun, beri jeda singkat di antara kalimat:';
  const j = await gemini(`models/${model}:generateContent`, kunci, {
    contents: [{ parts: [{ text: `${gaya}\n${baris.map(b => b.teks).join('\n')}` }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: suara } } } },
  });
  const bagian = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.data);
  if (!bagian) throw new Error('Gemini tidak mengirim suara.');
  const laju = Number((bagian.inlineData.mimeType ?? '').match(/rate=(\d+)/)?.[1] ?? 24000);
  const kerja = mkdtempSync(join(tmpdir(), 'mbah-'));
  try {
    const mentah = join(kerja, 'mentah.pcm');
    writeFileSync(mentah, Buffer.from(bagian.inlineData.data, 'base64'));
    ff(['-f', 's16le', '-ar', String(laju), '-ac', '1', '-i', mentah, utuh]);
  } finally {
    rmSync(kerja, { recursive: true, force: true });
  }
}

/** Batas tiap baris lewat pengenal ucapan (sejajar.py); null kalau Whisper tidak tersedia. */
function batasSejajar(utuh, baris) {
  const kerja = mkdtempSync(join(tmpdir(), 'sejajar-'));
  try {
    const naskah = join(kerja, 'naskah.json');
    writeFileSync(naskah, JSON.stringify(baris.map(b => b.teks)));
    const r = spawnSync('python3', [join(import.meta.dirname, 'sejajar.py'), utuh, naskah], { encoding: 'utf8' });
    if (r.status === 0) return JSON.parse(r.stdout.trim().split('\n').pop());
    if (/No module named|ModuleNotFoundError/.test(r.stderr)) return null;
    throw new Error(`Penyelarasan suara gagal: ${r.stderr.trim().split('\n').pop()}`);
  } finally {
    rmSync(kerja, { recursive: true, force: true });
  }
}

/** Cadangan tanpa Whisper: potong di jeda hening terpanjang. */
function batasJeda(utuh, baris) {
  const total = lama(utuh);
  const jeda = jedaHening(utuh).filter(([m, s]) => m > 0.2 && s < total - 0.2);
  if (jeda.length < baris.length - 1) throw new Error(`Jeda antarbaris kurang jelas (${jeda.length} dari ${baris.length - 1}).`);
  const potong = jeda.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])).slice(0, baris.length - 1).sort((a, b) => a[0] - b[0]);
  const t = [0, ...potong.map(([m, s]) => (m + s) / 2), total];
  return baris.map((_, k) => [t[k], t[k + 1]]);
}

function potongBaris(utuh, baris) {
  const batas = batasSejajar(utuh, baris) ?? batasJeda(utuh, baris);
  const sr = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate', '-of', 'csv=p=0', utuh]).toString().trim()) || 24000;
  baris.forEach((b, k) => {
    // suara Ocong dinaikkan sedikit nadanya supaya lebih kartun (tempo tetap)
    const nada = b.siapa === 'mbah' ? '' : `asetrate=${Math.round(sr * 1.12)},aresample=${sr},atempo=0.893,`;
    ff(['-i', utuh, '-af', `atrim=${batas[k][0]}:${batas[k][1]},asetpts=PTS-STARTPTS,`
      + 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
      + `${nada}apad=pad_dur=0.05,${OLAH}`, '-ar', '44100', '-c:a', 'aac', '-b:a', '128k', b.berkas]);
    writeFileSync(b.catatan, b.teks);
  });
}

/**
 * Menyiapkan berkas suara untuk setiap adegan yang punya "suara".
 * Mengembalikan daftar { adegan, berkas, detik } dan memanjangkan adegan yang lebih pendek dari suaranya.
 */
export async function siapkanSuara(rencana, folder) {
  mkdirSync(folder, { recursive: true });
  const cepat = rencana.tempo === 'cepat';
  const jedaMulai = cepat ? JEDA_CEPAT.mulai : JEDA_MULAI, jedaAkhir = cepat ? JEDA_CEPAT.akhir : JEDA_AKHIR;
  // suara Mbah (kolom "suara"); ucapan tokoh (kolom "ucap") ikut bersuara hanya bila rencana.suaraTokoh
  const baris = rencana.adegan.flatMap((a, i) => {
    const nama = String(i).padStart(2, '0'), hasil = [];
    if (a.suara) hasil.push({ adegan: i, siapa: 'mbah', teks: a.suara, berkas: join(folder, `${nama}.m4a`), catatan: join(folder, `${nama}.txt`) });
    if (rencana.suaraTokoh && a.ucap?.teks) hasil.push({ adegan: i, siapa: a.ucap.siapa, teks: a.ucap.teks, ucap: true, berkas: join(folder, `${nama}-ucap.m4a`), catatan: join(folder, `${nama}-ucap.txt`) });
    return hasil;
  });
  if (!baris.length) return [];
  // Per suara (Mbah; tokoh lain) satu permintaan Gemini. Satu baris berubah = seluruh narasi suara itu dibuat ulang,
  // supaya nadanya tetap sama sepanjang video.
  const kelompok = [baris.filter(b => b.siapa === 'mbah'), baris.filter(b => b.siapa !== 'mbah')].filter(k => k.length);
  for (const k of kelompok) {
    const lengkap = k.every(b => existsSync(b.berkas) && existsSync(b.catatan) && readFileSync(b.catatan, 'utf8') === b.teks);
    if (lengkap) continue;
    const akhiran = k[0].siapa === 'mbah' ? '' : '-tokoh';
    const utuh = join(folder, `utuh${akhiran}.flac`), catatanUtuh = join(folder, `utuh${akhiran}.txt`);
    const naskah = `${rencana.tempo ?? ''}\n` + k.map(b => b.teks).join('\n');
    if (!existsSync(utuh) || !existsSync(catatanUtuh) || readFileSync(catatanUtuh, 'utf8') !== naskah) {
      await mintaGemini(k, utuh, rencana);
      writeFileSync(catatanUtuh, naskah);
    }
    potongBaris(utuh, k);
  }
  // satu adegan bisa berisi narasi Mbah lalu ucapan tokoh: ucapan dimulai setelah narasi selesai
  const lalu = {};
  const hasil = baris.map(b => {
    const detik = lama(b.berkas);
    const a = rencana.adegan[b.adegan];
    const mulai = b.ucap ? (lalu[b.adegan] ?? 0) + (a.ucap.jeda ?? jedaMulai) : jedaMulai;
    lalu[b.adegan] = mulai + detik;
    a.detik = Math.max(a.detik, Math.round((mulai + detik + jedaAkhir) * 10) / 10);
    if (b.ucap) { a.ucap.jeda = Math.round(mulai * 100) / 100; a.ucap.lama = Math.round(detik * 100) / 100; } // teks dialog muncul bersama suaranya
    else { a.suaraMulai = Math.round(mulai * 100) / 100; a.suaraLama = Math.round(detik * 100) / 100; } // subtitle karaoke mengikuti narasi
    return { adegan: b.adegan, berkas: b.berkas, detik, mulai };
  });
  // freeze-frame lucu (kolom beku) ditaruh sesudah semua suara adegan itu selesai
  rencana.adegan.forEach(a => { if (a.beku && a.gaya !== 'akhir' && hasil.some(h => rencana.adegan[h.adegan] === a)) a.detik = Math.round((a.detik + 1.6) * 10) / 10; });
  return hasil;
}
