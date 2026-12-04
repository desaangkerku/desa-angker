// Suara desa, seluruhnya disintesis di browser (tanpa berkas audio, jadi bebas hak cipta).
// Siang: kicau burung + gamelan ringan. Malam: jangkrik, angin, burung hantu + gamelan pelan bernuansa seram.
const KUNCI = 'desa-angker:suara';
/** Nada kira-kira slendro (siang) dan pelog (malam), dalam Hz. */
const SLENDRO = [262, 301, 345, 397, 456, 524];
const PELOG = [147, 158, 173, 208, 220, 236, 294];

let ctx: AudioContext | null = null;
let utama: GainNode;
let lapisMalam: GainNode, lapisSiang: GainNode;
let malam = 1;
let jam = 20;
let mau = true;
try { mau = localStorage.getItem(KUNCI) !== 'mati'; } catch { /* penyimpanan diblokir: pakai bawaan */ }
let penjadwal: number | undefined;

const acak = (a: number, b: number) => a + Math.random() * (b - a);

function nada(f: number, kapan: number, lama: number, keras: number, tipe: OscillatorType = 'sine', ke: AudioNode = utama, fAkhir = f) {
  const o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = tipe;
  o.frequency.setValueAtTime(f, kapan);
  if (fAkhir !== f) o.frequency.exponentialRampToValueAtTime(fAkhir, kapan + lama);
  g.gain.setValueAtTime(0.0001, kapan);
  g.gain.exponentialRampToValueAtTime(keras, kapan + Math.min(0.03, lama / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, kapan + lama);
  o.connect(g).connect(ke);
  o.start(kapan);
  o.stop(kapan + lama + 0.05);
}

/** Bilah gamelan: nada dasar + harmonik logam yang tidak bulat, sedikit berombak. */
function gong(f: number, kapan: number, lama: number, keras: number) {
  nada(f, kapan, lama, keras);
  nada(f * 1.006, kapan, lama, keras * 0.6);
  nada(f * 2.76, kapan, lama * 0.45, keras * 0.28);
  nada(f * 5.4, kapan, lama * 0.18, keras * 0.12);
}

function siapkan() {
  ctx = new AudioContext();
  utama = ctx.createGain();
  utama.gain.value = 0;
  utama.connect(ctx.destination);
  lapisMalam = ctx.createGain();
  lapisSiang = ctx.createGain();
  lapisMalam.connect(utama);
  lapisSiang.connect(utama);

  // Angin: derau yang disaring, naik turun pelan
  const n = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let akhir = 0;
  for (let i = 0; i < n; i++) d[i] = akhir = akhir * 0.97 + (Math.random() * 2 - 1) * 0.1;
  for (let i = 0; i < 4000; i++) d[n - 4000 + i] = d[n - 4000 + i] * (1 - i / 4000) + d[i] * (i / 4000); // sambungan ulang halus
  const angin = ctx.createBufferSource();
  angin.buffer = buf;
  angin.loop = true;
  const saring = ctx.createBiquadFilter();
  saring.type = 'bandpass';
  saring.frequency.value = 380;
  saring.Q.value = 0.7;
  const gAngin = ctx.createGain();
  gAngin.gain.value = 0.16;
  const ombak = ctx.createOscillator(), gOmbak = ctx.createGain();
  ombak.frequency.value = 0.09;
  gOmbak.gain.value = 190;
  ombak.connect(gOmbak).connect(saring.frequency);
  ombak.start();
  angin.connect(saring).connect(gAngin).connect(utama);
  angin.start();

  // Dengung rendah malam
  for (const f of [55, 55.6]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f;
    g.gain.value = 0.05;
    o.connect(g).connect(lapisMalam);
    o.start();
  }
  terapkan(0);
}

function terapkan(halus = 3) {
  if (!ctx) return;
  const t = ctx.currentTime;
  lapisMalam.gain.setTargetAtTime(malam, t, halus / 3 + 0.01);
  lapisSiang.gain.setTargetAtTime(1 - malam, t, halus / 3 + 0.01);
}

let berikutMusik = 0, berikutHewan = 0, berikutJangkrik = 0;
function detak() {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  if (berikutJangkrik < t) {
    berikutJangkrik = t + acak(0.45, 1.1);
    if (malam > 0.4) for (let i = 0; i < 4; i++) nada(acak(4150, 4350), t + i * 0.055, 0.04, 0.012, 'sine', lapisMalam);
  }
  if (berikutMusik < t) {
    if (malam > 0.5) {
      const i = Math.floor(acak(0, PELOG.length));
      gong(PELOG[i], t + 0.05, acak(3.5, 5), 0.07);
      if (Math.random() < 0.4) gong(PELOG[Math.max(0, i - 1)] * 2, t + 0.9, 2.5, 0.025);
      berikutMusik = t + acak(2.4, 4.6);
    } else {
      const awal = Math.floor(acak(0, 4));
      [0, 2, 1, Math.random() < 0.5 ? 2 : 0].forEach((l, i) => gong(SLENDRO[Math.min(5, awal + l)], t + 0.05 + i * 0.42, 1.3, 0.04));
      berikutMusik = t + acak(3.4, 6);
    }
  }
  if (berikutHewan < t) {
    if (malam > 0.5) {
      if (Math.random() < 0.6) { // burung hantu
        nada(370, t, 0.28, 0.05, 'sine', lapisMalam, 340);
        nada(350, t + 0.42, 0.6, 0.06, 'sine', lapisMalam, 300);
      } else for (let i = 0; i < 3; i++) nada(170, t + i * 0.24, 0.13, 0.03, 'sawtooth', lapisMalam, 120); // kodok
      berikutHewan = t + acak(6, 14);
    } else if (jam >= 4.5 && jam < 8 && Math.random() < 0.35) { // ayam berkokok
      [[520, 0.16, 700], [700, 0.14, 760], [780, 0.22, 900], [900, 0.6, 520]].reduce((k, [f, l, a]) => { nada(f, k, l, 0.035, 'triangle', lapisSiang, a); return k + l * 0.95; }, t);
      berikutHewan = t + acak(8, 16);
    } else { // kicau burung
      const dasar = acak(2200, 3300);
      for (let i = 0; i < Math.floor(acak(2, 6)); i++) nada(dasar * acak(0.95, 1.1), t + i * 0.13, 0.09, 0.022, 'sine', lapisSiang, dasar * acak(1.1, 1.35));
      berikutHewan = t + acak(1.8, 5);
    }
  }
}

async function hidupkan() {
  if (!ctx) siapkan();
  await ctx!.resume();
  utama.gain.setTargetAtTime(0.9, ctx!.currentTime, 0.5);
  clearInterval(penjadwal);
  penjadwal = window.setInterval(detak, 200);
}
function matikan() {
  clearInterval(penjadwal);
  void ctx?.suspend();
}

export const suara = {
  nyala: () => mau,
  setWaktu(j: number, m: number) { jam = j; malam = m; terapkan(); },
  /** Browser baru mengizinkan suara setelah pengunjung menyentuh halaman. */
  sentuhanPertama() { if (mau && !document.hidden) void hidupkan(); },
  ganti() {
    mau = !mau;
    try { localStorage.setItem(KUNCI, mau ? 'nyala' : 'mati'); } catch { /* abaikan */ }
    if (mau) void hidupkan(); else matikan();
    return mau;
  },
  tampak(ya: boolean) { if (!ctx || !mau) return; if (ya) void hidupkan(); else matikan(); },
  /** bunyi kecil saat menyapa sesuatu */
  sapa() { if (ctx?.state === 'running') { gong(524, ctx.currentTime, 0.9, 0.06); gong(690, ctx.currentTime + 0.1, 0.9, 0.05); } },
  /** "BAA!" lalu jeritan Pak Bono */
  takut() {
    if (ctx?.state !== 'running') return;
    const t = ctx.currentTime;
    gong(98, t, 1.4, 0.12);
    nada(150, t, 0.35, 0.07, 'sawtooth', utama, 85);
    nada(420, t + 0.3, 0.28, 0.035, 'triangle', utama, 880);
    for (let i = 0; i < 6; i++) nada(i % 2 ? 800 : 900, t + 0.56 + i * 0.12, 0.13, 0.03, 'triangle', utama, i % 2 ? 900 : 780);
  },
  /** kembang api: dentum di kejauhan lalu gemeretak */
  letus() {
    if (ctx?.state !== 'running') return;
    const t = ctx.currentTime + acak(0.15, 0.5); // bunyi sampai sedikit setelah cahayanya
    nada(acak(70, 95), t, 0.7, 0.09, 'sine', utama, 38);
    nada(acak(180, 260), t, 0.18, 0.03, 'triangle', utama, 60);
    for (let i = 0; i < 10; i++) nada(acak(2400, 4200), t + 0.25 + Math.random() * 0.7, 0.04, 0.012, 'square');
  },
  keadaan: () => ctx?.state ?? 'belum',
};
