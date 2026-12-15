// Musik latar dibuat sendiri dari angka (bukan lagu orang), jadi aman dari klaim hak cipta.
// Isinya: dengung rendah, angin, kotak musik yang agak sumbang (seram tapi lucu),
// "wuss" tiap pergantian adegan, hentakan saat Pak Bono ditakuti, dan lonceng di akhir.
import { writeFileSync } from 'node:fs';
import { saatBatu, BATU_MAKS, saatPanel, saatAksiPanel, saatHitung, saatBeku, SAAT_CAP, LAMA_KAPUR } from '../src/rekam-pilihan.ts';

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
  let batu = Math.min(BATU_MAKS, rencana.keramat ?? 0); // batu keramat yang sudah berdiri
  // Barisan arwah: kendang dan gong mengikuti ketukan tarian (sama dengan KETUKAN_BARIS di src/scene.ts)
  const KETUK_BARIS = 60 / 96;
  let gayaB = null, mulaiB = 0;
  rencana.adegan.forEach((a, j) => {
    if (a.barisan === 'bubar') gayaB = null;
    else if (a.barisan && a.barisan !== gayaB) { gayaB = a.barisan; mulaiB = awal[j]; }
    if (!gayaB || a.gaya === 'akhir') return;
    const dari = awal[j], sampai = awal[j] + a.detik - 0.15;
    for (let k = Math.max(0, Math.ceil((dari - mulaiB) / KETUK_BARIS)); mulaiB + k * KETUK_BARIS < sampai; k++) {
      const tk = mulaiB + k * KETUK_BARIS;
      if (gayaB === 'seirama' || gayaB === 'ombak') {
        bunyi(tk, 0.55, 60, 0.45, 'hentak', 1); // dung: arwah mendarat
        bunyi(tk + KETUK_BARIS / 2, 0.22, 760, 0.12, 'kayu', k % 2 ? 0.75 : 1.25); // tak di antara lompatan
        if (k % 8 === 0) bunyi(tk, 2.4, 98, 0.2, 'lonceng', 1); // gong tiap delapan ketuk
        if (k % 8 === 6) wuss(tk, KETUK_BARIS * 2); // semua berputar
      } else if (gayaB === 'lingkar') {
        if (k % 2 === 0) bunyi(tk, 0.7, 70, 0.3, 'hentak', 1);
        if (k % 8 === 0) bunyi(tk, 2.4, 98, 0.16, 'lonceng', 1);
      } else if (gayaB === 'datang') {
        if (k % 2 === 0) { bunyi(tk, 0.4, 55, 0.3, 'hentak', 1); bunyi(tk + 0.22, 0.35, 50, 0.22, 'hentak', 1); } // degup jantung
      } else if (gayaB === 'sujud' && tk === mulaiB) bunyi(tk + 0.3, 3, 87, 0.28, 'lonceng', 1);
    }
  });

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
    // Batu keramat bermunculan: plop… plop.plop.plop (waktunya sama dengan src/panggung.ts lewat saatBatu)
    if (a.keramat?.jadi !== undefined && a.gaya !== 'akhir') {
      const jadi = Math.max(0, Math.min(BATU_MAKS, Math.round(a.keramat.jadi))), baru = Math.max(0, jadi - batu);
      for (let k = 0; k < baru; k++) {
        const d = awal[j] + saatBatu(k, baru, a.detik), naik = 1 + (k % 5) * 0.09;
        bunyi(d, 0.16, 330 * naik, 0.2, 'kayu', k % 2 ? 0.7 : 1.3);
        bunyi(d + 0.03, 0.22, 880 * naik, 0.035, 'lonceng', k % 2 ? 1.3 : 0.7);
      }
      batu = Math.max(batu, jadi);
    }
    if (a.keramat?.girang && a.gaya !== 'akhir') // cekikikan arwah dari dalam batu
      for (let d = 0.15, k = 0; d < a.detik - 0.3; d += 0.13, k++) bunyi(awal[j] + d, 0.11, [988, 1175, 1319, 1109, 1480][k % 5], 0.03, 'lonceng', k % 2 ? 0.6 : 1.4);
    if ((a.pemain ?? []).some(p => p.siapa === 'bono' && p.aksi === 'merinding') && a.gaya !== 'akhir') // brrr... gigi gemeletuk
      for (let d = 0.3; d < a.detik - 0.3; d += 0.09) bunyi(awal[j] + d, 0.05, 2200 + (d * 37 % 1) * 600, 0.025, 'kayu', 1);
    // Bunyi transisi mengikuti jenisnya (lihat src/rekam-pilihan.ts TRANSISI)
    const tr = a.transisi;
    if (j > 0 || tr) {
      if (tr === 'geser_kanan') wuss(awal[j] - 0.15, 0.42, true);
      else if (tr === 'geser_kiri' || tr === 'kabur' || !tr) wuss(awal[j] - 0.18, 0.5);
      else if (tr === 'zoom_masuk' || tr === 'putar') { wuss(awal[j] - 0.3, 0.7); bunyi(awal[j] + 0.05, 0.6, 70, 0.18, 'hentak', 1); }
      else if (tr === 'zoom_keluar' || tr === 'lingkaran') { wuss(awal[j] - 0.05, 0.55); bunyi(awal[j] + 0.1, 0.5, 880, 0.04, 'lonceng', 1); }
      else if (tr === 'glitch') { kresek(awal[j], 0.38); bunyi(awal[j], 0.3, 1400, 0.03, 'gergaji', 1); }
      else if (tr === 'kilat') { bunyi(awal[j], 0.25, 2400, 0.12, 'kayu', 1); bunyi(awal[j], 0.7, 90, 0.16, 'hentak', 1); }
      else if (tr === 'tirai' || tr === 'hitam' || tr === 'asap') wuss(awal[j] - 0.1, 0.85);
    }
    // ketukan jari di layar HP, kartu hantu yang dibagikan, detak jantung, hujan, desis kaset
    if (a.layar && a.gaya !== 'akhir') { const tk = awal[j] + Math.min(a.detik * 0.45, 2.2); bunyi(tk, 0.12, 1900, 0.16, 'kayu', 1); bunyi(tk + 0.02, 0.5, 1320, 0.05, 'lonceng', 1); }
    if (a.deret && a.gaya !== 'akhir') { const jarak = Math.max(0.25, (a.detik - 1.6) / 6); for (let k = 0; k < 6; k++) bunyi(awal[j] + 0.45 + k * jarak, 0.4, 660 + k * 90, 0.07, 'lonceng', k % 2 ? 0.7 : 1.3); }
    if (a.efek === 'horor') for (let d = 0.2; d < a.detik - 0.3; d += 0.84) { bunyi(awal[j] + d, 0.35, 55, 0.3, 'hentak', 1); bunyi(awal[j] + d + 0.22, 0.3, 50, 0.22, 'hentak', 1); }
    if (a.efek === 'hujan') desis(awal[j], a.detik, 0.25, 0.5);
    if (a.efek === 'vhs' || a.efek === 'kenangan') desis(awal[j], a.detik, 0.08, 0.9);
    if (a.gaya === 'besar') bunyi(awal[j], 0.9, 110, 0.22, 'hentak', 1);
    if (a.aksi === 'takuti') {
      for (const f of [233, 247, 349, 370]) bunyi(awal[j] + 0.9, 2.2, f, 0.07, 'gergaji', f > 300 ? 0.6 : 1.4);
      bunyi(awal[j] + 0.9, 1.2, 55, 0.35, 'hentak', 1);
    }
    if (a.gaya === 'akhir') for (const [d, f] of [[0, 523], [0.35, 659], [0.7, 784]]) bunyi(awal[j] + d, 2.5, f, 0.12, 'lonceng', 1);
    if (a.gaya !== 'akhir') efekBaru(a, awal[j], rencana.adegan[j - 1]);
  });

  // Efek suara editing gaya baru (lihat src/rekam-panel.ts): panel 2D, hitung mundur, cap, freeze-frame, kilas mundur
  function efekBaru(a, t0, lalu) {
    const p = a.panel, isi = p?.isi?.slice(0, 3) ?? [];
    if (isi.length) {
      const n = isi.length, baru = !lalu?.panel?.isi?.length;
      if (p.gaya === 'kelir') {
        if (baru) bunyi(t0 + 0.1, 3, 98, 0.22, 'lonceng', 1); // gong: layar wayang dibuka
        isi.forEach((g, k) => { const d = t0 + saatPanel(k, n, a.detik); for (const e of [0, 0.14, 0.28]) bunyi(d + e, 0.18, 1150, 0.16, 'kayu', k % 2 ? 0.7 : 1.3); }); // keprak dalang
      } else if (p.gaya === 'kapur') {
        if (baru) wuss(t0, 0.45);
        isi.forEach((g, k) => { const d = t0 + saatPanel(k, n, a.detik); for (let e = 0; e < LAMA_KAPUR; e += 0.16) desis(d + e, 0.11, 0.09, 0.15); }); // kapur menggores
      } else {
        if (baru) { wuss(t0 - 0.05, 0.4); bunyi(t0 + 0.2, 0.35, 180, 0.2, 'hentak', 1); }
        isi.forEach((g, k) => { const d = t0 + saatPanel(k, n, a.detik); bunyi(d, 0.25, 620 + k * 160, 0.09, 'lonceng', k % 2 ? 0.7 : 1.3); bunyi(d, 0.18, 240, 0.12, 'kayu', 1); }); // pop
      }
      isi.forEach((g, k) => {
        const d = t0 + saatAksiPanel(k, n, a.detik);
        if (g.gerak === 'serang') { wuss(d - 0.15, 0.35); bunyi(d + 0.18, 0.6, 65, 0.4, 'hentak', 1); for (const e of [0, 0.1]) bunyi(d + 0.18 + e, 0.15, 1300, 0.18, 'kayu', 1); }
        else if (g.gerak === 'hilang') { desis(d, 0.8, 0.12, 0.6); bunyi(d, 1.2, 1568, 0.04, 'lonceng', 1); }
        else if (g.gerak === 'jatuh') { wuss(d - 0.1, 0.3); bunyi(d + 0.35, 0.8, 55, 0.4, 'hentak', 1); }
      });
    }
    if (a.hitung) { const s = saatHitung(a.detik); s.forEach(d => bunyi(t0 + d, 0.22, 1760, 0.1, 'kayu', 1)); bunyi(t0 + s[2] + (s[1] - s[0]), 0.9, 988, 0.09, 'lonceng', 1); }
    if (a.cap) {
      const d = t0 + SAAT_CAP + 0.2;
      bunyi(d, 0.7, 60, 0.5, 'hentak', 1);
      if (a.cap === 'fakta') for (const [e, f] of [[0.05, 1319], [0.2, 1760]]) bunyi(d + e, 1.2, f, 0.09, 'lonceng', 1);
      else bunyi(d + 0.05, 0.6, 110, 0.12, 'gergaji', 1); // bunyi salah: buzzer rendah
    }
    if (a.beku) { const d = t0 + saatBeku(a.detik); kresek(d, 0.25); for (let k = 0; k < 6; k++) bunyi(d + k * 0.035, 0.05, 900 - k * 110, 0.06, 'gergaji', 1); } // goresan piringan hitam
    if (a.transisi === 'mundur') for (let k = 0; k < 16; k++) bunyi(t0 + k * 0.06, 0.07, 1400 - (k % 4) * 260, 0.035, 'gergaji', k % 2 ? 0.7 : 1.3); // kaset diputar mundur
  }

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
  function wuss(mulai, lama, balik = false) {
    const a = Math.floor(Math.max(0, mulai) * SR), m = Math.min(n, a + Math.floor(lama * SR));
    let y1 = 0, y2 = 0;
    for (let i = a; i < m; i++) {
      const p = (i - a) / (m - a), arah = balik ? 1 - p : p;
      const fc = 300 + 2500 * Math.sin(p * Math.PI), q = 0.08 + fc / SR * 3;
      y1 += (rnd() - y1) * q; y2 += (y1 - y2) * q;
      const v = (y1 - y2) * Math.sin(p * Math.PI) * 0.9;
      L[i] += v * (1 - arah * 0.6); R[i] += v * (0.4 + arah * 0.6);
    }
  }
  function kresek(mulai, lama) { // sinyal rusak: potongan derau yang putus-putus
    const a = Math.floor(mulai * SR), m = Math.min(n, a + Math.floor(lama * SR));
    for (let i = a; i < m; i++) {
      if (Math.floor((i - a) / (SR * 0.03)) % 2) continue;
      const v = rnd() * 0.35;
      L[i] += v; R[i] += v * 0.7;
    }
  }
  function desis(mulai, lama, kuat, halus) { // derau lembut (hujan / desis kaset)
    const a = Math.floor(mulai * SR), m = Math.min(n, a + Math.floor(lama * SR));
    let y = 0;
    for (let i = a; i < m; i++) {
      const t = (i - a) / SR, g = Math.min(1, t * 3, (m - i) / SR * 3);
      y += (rnd() - y) * halus;
      L[i] += y * kuat * g; R[i] += y * kuat * g * 0.9;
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
