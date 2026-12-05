// Musik latar dibuat sendiri dari angka (bukan lagu orang), jadi aman dari klaim hak cipta.
// Isinya: dengung rendah, angin, kotak musik yang agak sumbang (seram tapi lucu),
// "wuss" tiap pergantian adegan, hentakan saat Pak Bono ditakuti, dan lonceng di akhir.
import { writeFileSync } from 'node:fs';

const SR = 44100;

/** Membuat berkas WAV stereo untuk rencana video; mengembalikan lama dalam detik. */
export function buatMusik(rencana, berkas) {
  const awal = [];
  let total = 0;
  for (const a of rencana.adegan) { awal.push(total); total += a.detik; }
  const n = Math.ceil((total + 0.5) * SR);
  const L = new Float32Array(n), R = new Float32Array(n);
  const malam = (rencana.jam % 24) >= 18 || (rencana.jam % 24) < 5;
  let acak = 12345;
  const rnd = () => ((acak = (acak * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;

  // Dengung rendah dan angin
  let lp = 0, lp2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const gel = 0.6 + 0.4 * Math.sin(t * 0.7);
    const dengung = (Math.sin(2 * Math.PI * 55 * t) + Math.sin(2 * Math.PI * 55.6 * t) * 0.8 + Math.sin(2 * Math.PI * 82.4 * t) * 0.35) * 0.06 * gel;
    lp += (rnd() - lp) * 0.02; lp2 += (lp - lp2) * 0.05;
    const angin = lp2 * (malam ? 1.6 : 0.9) * (0.5 + 0.5 * Math.sin(t * 0.37 + 1));
    L[i] += dengung + angin; R[i] += dengung * 0.9 + angin * 0.8;
  }

  // Kotak musik: pola delapan ketukan, nada minor dengan satu nada sumbang
  const nada = [69, 72, 76, 75, 72, 69, 71, 64, 69, 72, 76, 77, 76, 72, 71, 68];
  const ketuk = malam ? 0.42 : 0.36;
  for (let k = 0; k * ketuk < total - 0.5; k++) {
    if (k % 8 === 7) continue; // jeda kecil tiap birama
    const f = 440 * Math.pow(2, (nada[k % nada.length] - 69) / 12);
    bunyi(k * ketuk + 0.2, 1.6, f, 0.07, 'lonceng', k % 2 ? 0.7 : 1.3);
  }

  // Efek suara mengikuti adegan
  // Irama di bawah ini sama dengan src/panggung.ts (PUKUL dan TEBANG): pukulan kentongan, bacokan kapak, pohon rebah.
  const PUKUL = [0.45, 1.05, 1.65], TEBANG = { awal: 0.55, jarak: 0.65, jatuh: 0.85 };
  const rebah = lama => Math.max(1.6, lama - 1.4);
  let sudahTebang = false;
  rencana.adegan.forEach((a, j) => {
    const main = (siapa, aksi) => a.gaya !== 'akhir' && (a.pemain ?? []).some(p => p.siapa === siapa && p.aksi === aksi);
    if (main('mbah', 'panggil')) PUKUL.forEach(d => bunyi(awal[j] + d, 0.5, 640, 0.32, 'kayu', 1.1));
    if (main('bono', 'tebang')) {
      const batang = sudahTebang, akhir = batang ? a.detik - 0.6 : rebah(a.detik) - 0.15;
      for (let d = TEBANG.awal; d < akhir; d += TEBANG.jarak) bunyi(awal[j] + d, 0.4, 420, 0.3, 'kayu', 0.9);
      if (!batang) { // kreek... BRUKK
        bunyi(awal[j] + rebah(a.detik), TEBANG.jatuh, 180, 0.08, 'gergaji', 1);
        bunyi(awal[j] + rebah(a.detik) + TEBANG.jatuh, 1.4, 48, 0.5, 'hentak', 1);
        gemuruh(awal[j] + rebah(a.detik) + TEBANG.jatuh, 1.1);
      }
      sudahTebang = true;
    }
    if (j > 0) wuss(awal[j] - 0.18, 0.5);
    if (a.gaya === 'besar') bunyi(awal[j], 0.9, 110, 0.22, 'hentak', 1);
    if (a.aksi === 'takuti') {
      for (const f of [233, 247, 349, 370]) bunyi(awal[j] + 0.9, 2.2, f, 0.07, 'gergaji', f > 300 ? 0.6 : 1.4);
      bunyi(awal[j] + 0.9, 1.2, 55, 0.35, 'hentak', 1);
    }
    if (a.gaya === 'akhir') for (const [d, f] of [[0, 523], [0.35, 659], [0.7, 784]]) bunyi(awal[j] + d, 2.5, f, 0.12, 'lonceng', 1);
  });

  function bunyi(mulai, lama, f, kuat, jenis, kiri) {
    const a = Math.floor(mulai * SR), m = Math.min(n, a + Math.floor(lama * SR));
    for (let i = Math.max(0, a); i < m; i++) {
      const t = (i - a) / SR;
      let v;
      if (jenis === 'lonceng') v = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 6)) * Math.exp(-t * 3.2);
      else if (jenis === 'kayu') v = (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * f * 2.3 * t) + rnd() * Math.exp(-t * 90)) * Math.exp(-t * 22);
      else if (jenis === 'hentak') v = Math.sin(2 * Math.PI * f * (1 - t * 0.5) * t) * Math.exp(-t * 4.5);
      else { let s = 0; for (let h = 1; h <= 6; h++) s += Math.sin(2 * Math.PI * f * h * t) / h; v = s * 0.6 * Math.min(1, t * 40) * Math.exp(-t * 1.6); }
      const naik = Math.min(1, t * 200);
      L[i] += v * kuat * naik * kiri; R[i] += v * kuat * naik * (2 - kiri);
    }
  }
  function gemuruh(mulai, lama) { // debu dan ranting berderak setelah pohon menghantam tanah
    const a = Math.floor(mulai * SR), m = Math.min(n, a + Math.floor(lama * SR));
    let y = 0;
    for (let i = a; i < m; i++) {
      const t = (i - a) / SR;
      y += (rnd() - y) * 0.15;
      const v = y * Math.exp(-t * 3.5) * 0.9;
      L[i] += v; R[i] += v * 0.85;
    }
  }
  function wuss(mulai, lama) {
    const a = Math.floor(Math.max(0, mulai) * SR), m = Math.min(n, a + Math.floor(lama * SR));
    let y1 = 0, y2 = 0;
    for (let i = a; i < m; i++) {
      const p = (i - a) / (m - a);
      const fc = 300 + 2500 * Math.sin(p * Math.PI), q = 0.08 + fc / SR * 3;
      y1 += (rnd() - y1) * q; y2 += (y1 - y2) * q;
      const v = (y1 - y2) * Math.sin(p * Math.PI) * 0.9;
      L[i] += v * (1 - p * 0.6); R[i] += v * (0.4 + p * 0.6);
    }
  }

  // Masuk-keluar pelan, lalu dinormalkan
  const pudar = SR * 1.2;
  let puncak = 0;
  for (let i = 0; i < n; i++) {
    const g = Math.min(1, i / (SR * 0.4), (n - i) / pudar);
    L[i] *= g; R[i] *= g;
    puncak = Math.max(puncak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const skala = puncak > 0 ? 0.89 / puncak : 1;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * skala)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * skala)) * 32767), 46 + i * 4);
  }
  writeFileSync(berkas, buf);
  return total;
}
