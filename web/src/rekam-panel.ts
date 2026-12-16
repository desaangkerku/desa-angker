// Editing gaya baru untuk video Kumpul Arwah (semua dihitung dari waktu adegan, jadi hasil rekam selalu mulus):
// - Panel ilustrasi 2D layar penuh: papan kapur (gambar tergambar sendiri), kelir wayang kulit, atau panel komik.
//   Tokoh 3D mengecil masuk ke bubble bulat di pojok panel, jadi wajahnya tetap terlihat bereaksi.
// - Subtitle karaoke: narasi Mbah muncul kata demi kata mengikuti suaranya, kata kunci menyala.
// - Hitung mundur 3-2-1 (penonton ikut menebak), cap MITOS/FAKTA, freeze-frame lucu, kilas mundur.
import { svgGambar } from './rekam-gambar';
import { saatPanel, saatAksiPanel, saatHitung, saatBeku, SAAT_CAP, PANEL_BUKA, LAMA_KAPUR, LATAR_KOMIK,
  type GayaPanel, type GerakPanel, type LatarKomik } from './rekam-pilihan.ts';

export interface Panel {
  gaya: GayaPanel;
  /** kelir: siluet di layar (LATAR_KELIR); komik: warna (LATAR_KOMIK) */
  latar?: string;
  /** judul pendek (tulisan kapur / kotak komik / papan kecil di kelir); *kata* = sorot */
  judul?: string;
  /** 1 sampai 3 gambar (rekam-gambar.ts; kelir memakai gambar wayang) */
  isi: { nama: string; label?: string; gerak?: GerakPanel }[];
  keterangan?: string;
}

const batas = (x: number) => Math.min(1, Math.max(0, x));
const keluarHalus = (x: number) => 1 - Math.pow(1 - x, 3);
const halus = (x: number) => x * x * (3 - 2 * x);
const pantul = (x: number) => { const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const aman = (t: string) => t.replace(/[<>&"]/g, '');
const sorot = (t: string) => aman(t).replace(/\*([^*]+)\*/g, '<em>$1</em>');

/** Ukuran bubble tokoh (piksel layar CSS), dipakai juga rekam.ts untuk memotong gambar 3D. */
export const bubbleTempat = (W: number, H: number) => ({ x: W * 0.2, y: H * 0.71, r: Math.min(W, H) * 0.15 });
const NAMA_BUBBLE: Record<string, string> = { mbah: 'Mbah Kunci', ocong: 'Ocong', bono: 'Pak Bono', tukang: 'Mandor Arwah' };

// Filter kapur (tepi garis kasar seperti kapur di papan), dipasang sekali
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute"><filter id="kasar-kapur"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter></svg>`);

export class PanelGerak {
  private el = document.getElementById('rekam-panel')!;
  private bubble = document.getElementById('rekam-bubble')!;
  private p: Panel | null = null;
  private figur: { el: HTMLElement; gerak: GerakPanel; muncul: number; aksi: number; arah: number; garis: SVGGeometryElement[] }[] = [];
  private judul: HTMLElement | null = null;
  private ket: HTMLElement | null = null;
  private latarEl: HTMLElement | null = null;
  private lanjut = false;
  private detik = 1;

  aktif() { return !!this.p; }

  /** lanjut = adegan sebelumnya juga panel: bubble tidak mengecil ulang */
  isi(p: Panel | undefined, detik: number, lanjut: boolean, siapa: string) {
    this.p = p && p.isi?.length ? p : null;
    this.el.hidden = this.bubble.hidden = !this.p;
    this.figur = []; this.judul = this.ket = this.latarEl = null;
    if (!this.p) return;
    this.detik = detik; this.lanjut = lanjut;
    const g = this.p.gaya, isi = this.p.isi.slice(0, 3), n = isi.length;
    this.el.className = `panel-${g}`;
    const warna = g === 'komik' ? LATAR_KOMIK[(this.p.latar ?? 'malam') as LatarKomik] ?? LATAR_KOMIK.malam : null;
    const latar = g === 'kelir' && this.p.latar && this.p.latar !== 'kosong' ? svgGambar(this.p.latar) : '';
    this.el.innerHTML = `<div class="kotak" ${warna ? `style="--w1:${warna[0]};--w2:${warna[1]}"` : ''}>
        ${g === 'kelir' ? `<div class="cahaya"></div><div class="latar">${latar}</div><div class="gawang"></div><div class="gedebog"></div>` : ''}
        ${g === 'komik' ? '<div class="garis-cepat"></div>' : ''}
        ${this.p.judul ? `<div class="judul">${sorot(this.p.judul)}</div>` : ''}
        <div class="isi">${isi.map((x, k) => `<figure class="n${n} k${k}${g === 'kelir' && n > 1 && k === n - 1 ? ' balik' : ''}"><div class="gbr">${svgGambar(x.nama, x.label ?? '')}</div>${x.label ? `<figcaption>${aman(x.label)}</figcaption>` : ''}</figure>`).join('')}</div>
        ${this.p.keterangan ? `<div class="ket">${sorot(this.p.keterangan)}</div>` : ''}
      </div>`;
    this.judul = this.el.querySelector('.judul');
    this.ket = this.el.querySelector('.ket');
    this.latarEl = this.el.querySelector('.latar');
    this.el.querySelectorAll<HTMLElement>('figure').forEach((el, k) => {
      const garis: SVGGeometryElement[] = [];
      if (g === 'kapur') { // garis kapur: tiap bentuk digambar sendiri dari ujung ke ujung
        el.querySelectorAll<SVGGeometryElement>('path, circle, rect, ellipse, polygon, line, polyline').forEach(s => {
          s.setAttribute('pathLength', '1');
          s.style.stroke = '#f3f1e4'; s.style.strokeDasharray = '1 1'; s.style.strokeDashoffset = '1';
          s.style.fillOpacity = '0';
          garis.push(s);
        });
        el.querySelectorAll<SVGTextElement>('text').forEach(s => { s.style.fill = '#f3f1e4'; s.style.stroke = 'none'; });
      }
      this.figur.push({ el, gerak: isi[k].gerak ?? 'masuk', muncul: saatPanel(k, n, detik), aksi: saatAksiPanel(k, n, detik), arah: n === 1 ? 0 : k === 0 ? -1 : k === n - 1 ? 1 : 0, garis });
    });
    this.bubble.querySelector('b')!.textContent = NAMA_BUBBLE[siapa] ?? siapa;
  }

  /** Kemajuan tokoh 3D mengecil ke bubble (0 = layar penuh, 1 = di bubble). */
  ciut(lokal: number) { return !this.p ? 0 : this.lanjut ? 1 : halus(batas(lokal / PANEL_BUKA)); }

  gerak(lokal: number, sisa: number, t: number, bicara: boolean) {
    const p = this.p;
    if (!p) return;
    const g = p.gaya;
    // panel terbuka: dari kecil memantul (komik), digeser dari atas (kapur), atau layar kelir menyala dari gelap
    const q = this.lanjut ? 1 : batas((lokal - 0.08) / PANEL_BUKA);
    const kotak = this.el.firstElementChild as HTMLElement;
    if (g === 'komik') kotak.style.transform = `rotate(${(-1.6 + (1 - q) * -8).toFixed(2)}deg) scale(${(q <= 0 ? 0 : pantul(q)).toFixed(4)})`;
    else if (g === 'kapur') kotak.style.transform = `translateY(${((1 - keluarHalus(q)) * -110).toFixed(1)}%) rotate(${((1 - q) * 3).toFixed(2)}deg)`;
    else kotak.style.transform = `scale(${(0.9 + 0.1 * keluarHalus(q)).toFixed(4)})`;
    this.el.style.opacity = String(batas(q * 3) * batas(sisa / 0.18));
    if (g === 'kelir') { // blencong: cahaya lampu minyak bergoyang
      const kedip = 1 + Math.sin(t * 7.3) * 0.035 + Math.sin(t * 13.1) * 0.025;
      kotak.style.filter = `brightness(${(kedip * (0.35 + 0.65 * q)).toFixed(3)})`;
      if (this.latarEl) this.latarEl.style.transform = `translateX(${(Math.sin(t * 0.6) * 4).toFixed(1)}px) scale(${(1.02 + lokal * 0.01).toFixed(4)})`;
    }
    if (this.judul) {
      const qj = batas((lokal - PANEL_BUKA * 0.6) / 0.35);
      this.judul.style.opacity = String(batas(qj * 3));
      this.judul.style.transform = g === 'komik' ? `rotate(-3deg) scale(${(qj <= 0 ? 0 : pantul(qj)).toFixed(4)})` : `translateY(${((1 - keluarHalus(qj)) * 10).toFixed(1)}px)`;
      if (g === 'kapur') this.judul.style.clipPath = `inset(0 ${((1 - qj) * 100).toFixed(1)}% 0 0)`; // ditulis dari kiri ke kanan
    }
    const n = this.figur.length;
    this.figur.forEach((f, k) => {
      const d = lokal - f.muncul, qm = batas(d / (g === 'kapur' ? LAMA_KAPUR : 0.42));
      let tx = 0, ty = 0, skala = 1, putar = 0, tampak = 1, blur = 0;
      if (g === 'kapur') {
        f.garis.forEach((s, j) => {
          const qs = batas((d - (j / Math.max(1, f.garis.length)) * LAMA_KAPUR * 0.55) / (LAMA_KAPUR * 0.45));
          s.style.strokeDashoffset = (1 - qs).toFixed(4);
          s.style.fillOpacity = (batas((d - LAMA_KAPUR) / 0.35) * 0.55).toFixed(3);
        });
        tampak = d > 0 ? 1 : 0;
      } else if (g === 'kelir') { // wayang masuk dari sisi, melangkah naik-turun seperti dimainkan dalang
        const asal = f.arah === 0 ? (k % 2 ? 1 : -1) : f.arah;
        tx = (1 - keluarHalus(qm)) * asal * 120;
        ty = qm < 1 ? -Math.abs(Math.sin(qm * Math.PI * 3)) * 18 : Math.sin(t * 2.2 + k) * 3;
        putar = qm < 1 ? Math.sin(qm * Math.PI * 3) * 4 * asal : Math.sin(t * 1.7 + k) * 1.5;
        tampak = batas(qm * 4);
      } else { // komik: muncul memantul
        skala = qm <= 0 ? 0 : 0.2 + 0.8 * pantul(qm);
        putar = (1 - keluarHalus(qm)) * (k % 2 ? 18 : -18) + Math.sin(t * 2 + k * 2) * 2;
        tampak = batas(qm * 3);
      }
      // gerak khusus
      const a = lokal - f.aksi;
      if (f.gerak === 'goyang' && d > 0.4) putar += Math.sin(t * 9 + k) * 6;
      if (f.gerak === 'lompat' && d > 0.4) ty -= Math.abs(Math.sin(t * 7 + k)) * 26;
      if (f.gerak === 'besar' && d > 0) skala *= 1 + halus(batas(d / Math.max(1, this.detik - f.muncul))) * 0.45;
      if (f.gerak === 'serang' && a > 0) { // terjang ke tengah lalu kembali, layar berguncang
        const qa = batas(a / 0.5), maju = Math.sin(qa * Math.PI);
        const ke = f.arah || (k < n / 2 ? -1 : 1);
        tx += -ke * maju * 70; putar += -ke * maju * 12; skala *= 1 + maju * 0.12;
        if (a < 0.6) kotak.style.translate = `${(Math.sin(t * 70) * 6 * (1 - qa)).toFixed(1)}px ${(Math.cos(t * 63) * 4 * (1 - qa)).toFixed(1)}px`;
      }
      if (f.gerak === 'hilang' && a > 0) { const qa = batas(a / 0.7); tampak *= 1 - qa; blur = qa * 10; skala *= 1 + qa * 0.3; ty -= qa * 30; }
      if (f.gerak === 'jatuh' && a > 0) { const qa = keluarHalus(batas(a / 0.45)); putar += qa * 85 * (f.arah >= 0 ? 1 : -1); ty += qa * 40; }
      f.el.style.opacity = String(batas(tampak));
      f.el.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) rotate(${putar.toFixed(2)}deg) scale(${skala.toFixed(4)})`;
      f.el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(1)}px)` : '';
    });
    if (!this.figur.some(f => f.gerak === 'serang' && lokal - f.aksi > 0 && lokal - f.aksi < 0.6)) kotak.style.translate = '';
    if (this.ket) {
      const mulai = (this.figur.at(-1)?.muncul ?? 0.6) + (g === 'kapur' ? LAMA_KAPUR : 0.5);
      const qk = batas((lokal - mulai) / 0.35);
      this.ket.style.opacity = String(qk);
      this.ket.style.transform = `translateY(${((1 - keluarHalus(qk)) * 16).toFixed(1)}px)`;
    }
    // bubble tokoh: cincin dan papan nama, berdenyut saat bicara
    const c = this.ciut(lokal);
    this.bubble.style.opacity = String(batas((c - 0.6) / 0.4) * batas(sisa / 0.18));
    this.bubble.style.transform = `scale(${(1 + (bicara ? Math.max(0, Math.sin(t * 11)) * 0.035 : 0)).toFixed(4)})`;
    this.bubble.classList.toggle('bicara', bicara);
  }
}

/** Subtitle karaoke narasi Mbah: 2 sampai 4 kata per potongan, kata yang sedang diucapkan menyala, kata kunci berwarna. */
export class Karaoke {
  private el = document.getElementById('rekam-karaoke')!;
  private kata: { el: HTMLElement; mulai: number; potong: number; kunci: boolean }[] = [];
  private potong: HTMLElement[] = [];
  /** saat kata kunci diucapkan (untuk punch-in kamera) */
  kunciSaat: number[] = [];

  isi(teks: string | undefined, mulai: number, lama: number, kunci: string[] = []) {
    this.el.replaceChildren(); this.kata = []; this.potong = []; this.kunciSaat = [];
    if (!teks) return;
    const kataSemua = teks.split(/\s+/).filter(Boolean);
    // bobot tiap kata: jumlah huruf + jeda setelah tanda baca
    const bobot = kataSemua.map(k => k.replace(/[^\p{L}\p{N}]/gu, '').length + 2 + (/[.!?…]$/.test(k) ? 5 : /[,;:]$/.test(k) ? 2.5 : 0));
    const total = bobot.reduce((x, y) => x + y, 0) || 1;
    const kunciBersih = kunci.map(k => k.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean);
    let jalan = 0, grup: HTMLElement | null = null, diGrup = 0;
    kataSemua.forEach((k, i) => {
      if (!grup || diGrup >= 3 || (diGrup >= 2 && k.length > 7)) { grup = document.createElement('div'); grup.className = 'potong'; this.el.append(grup); this.potong.push(grup); diGrup = 0; }
      const e = document.createElement('span');
      const polos = k.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      const isKunci = kunciBersih.some(c => c === polos || (c.length > 4 && polos.startsWith(c)));
      e.className = isKunci ? 'kata kunci' : 'kata';
      e.textContent = k.replace(/[,;:]$/, '');
      grup.append(e, ' ');
      const saat = mulai + (jalan / total) * lama;
      this.kata.push({ el: e, mulai: saat, potong: this.potong.length - 1, kunci: isKunci });
      if (isKunci) this.kunciSaat.push(saat);
      jalan += bobot[i];
      diGrup++;
      if (/[.!?…]$/.test(k)) diGrup = 9; // kalimat baru = potongan baru
    });
  }

  gerak(lokal: number, sisa: number, sembunyi: boolean) {
    if (!this.kata.length) { this.el.style.opacity = '0'; return; }
    let aktif = -1;
    for (let i = 0; i < this.kata.length; i++) if (lokal >= this.kata[i].mulai) aktif = i;
    const pot = aktif >= 0 ? this.kata[aktif].potong : -1;
    this.potong.forEach((p, j) => { p.hidden = j !== pot; });
    this.kata.forEach((k, i) => {
      if (k.potong !== pot) return;
      const d = lokal - k.mulai;
      const q = batas(d / 0.16);
      k.el.style.opacity = d >= 0 ? '1' : '0.0';
      const naik = d >= 0 ? (1 - keluarHalus(q)) * 10 : 0;
      const besar = (q <= 0 ? 0.6 : 0.6 + 0.4 * pantul(q)) * (i === aktif ? 1.08 : 1) * (k.kunci && d >= 0 ? 1.12 : 1);
      k.el.style.transform = `translateY(${naik.toFixed(1)}px) scale(${besar.toFixed(4)})`;
      k.el.classList.toggle('kini', i === aktif);
    });
    this.el.style.opacity = sembunyi ? '0' : String(batas(sisa / 0.2));
  }
}

/** Lapisan kuis dan lelucon: hitung mundur 3-2-1, cap MITOS/FAKTA, freeze-frame bertulisan, tulisan kilas mundur. */
export class LapisKuis {
  private hitung = document.getElementById('rekam-hitung')!;
  private cap = document.getElementById('rekam-cap')!;
  private beku = document.getElementById('rekam-beku')!;
  private mundur = document.getElementById('rekam-mundur')!;
  private a: { detik: number; hitung?: boolean; cap?: 'mitos' | 'fakta'; beku?: { teks: string }; transisi?: string } | null = null;

  isi(a: { detik: number; hitung?: boolean; cap?: 'mitos' | 'fakta'; beku?: { teks: string }; transisi?: string } | null) {
    this.a = a;
    this.hitung.hidden = !a?.hitung;
    this.cap.hidden = !a?.cap;
    if (a?.cap) { this.cap.className = `cap-${a.cap}`; this.cap.textContent = a.cap === 'mitos' ? 'MITOS!' : 'FAKTA!'; }
    this.beku.hidden = !a?.beku;
    if (a?.beku) this.beku.querySelector('b')!.textContent = a.beku.teks.replace(/\*/g, '');
    this.mundur.hidden = a?.transisi !== 'mundur';
  }

  /** mengembalikan filter tambahan untuk gambar 3D (freeze-frame hitam-putih) */
  gerak(lokal: number, sisa: number, t: number): string {
    const a = this.a;
    if (!a) return '';
    if (a.hitung) {
      const saat = saatHitung(a.detik);
      let k = -1;
      saat.forEach((s, j) => { if (lokal >= s) k = j; });
      const b = this.hitung.querySelector('b')!;
      b.textContent = k < 0 ? '3' : String(3 - k);
      const d = k < 0 ? 0 : lokal - saat[k], q = batas(d / 0.3);
      b.style.transform = `scale(${(k < 0 ? 0.001 : 0.4 + 0.6 * pantul(q)).toFixed(4)})`;
      const lingkar = this.hitung.querySelector<SVGCircleElement>('circle.jalan')!;
      const ujung = saat[2] + (saat[1] - saat[0]);
      lingkar.style.strokeDashoffset = String((batas((lokal - saat[0]) / (ujung - saat[0]))).toFixed(4));
      this.hitung.style.opacity = String(batas(lokal / 0.2) * batas(sisa / 0.15));
    }
    if (a.cap) { // cap jatuh dari besar dan menghantam, layar sedikit berguncang
      const d = lokal - SAAT_CAP, q = batas(d / 0.2);
      const guncang = d > 0.2 ? Math.exp(-(d - 0.2) * 8) : 0;
      this.cap.style.opacity = d > 0 ? String(batas(q * 4) * batas(sisa / 0.18)) : '0';
      this.cap.style.transform = `translate(${(Math.sin(t * 60) * 8 * guncang).toFixed(1)}px, ${(Math.cos(t * 53) * 6 * guncang).toFixed(1)}px) rotate(-12deg) scale(${(3 - 2 * q * q).toFixed(4)})`;
    }
    if (a.transisi === 'mundur') {
      const tampak = batas((1.5 - lokal) / 0.25) * batas(lokal / 0.08);
      this.mundur.style.opacity = tampak.toFixed(3);
      this.mundur.classList.toggle('kedip', Math.floor(t * 4) % 2 === 0);
    }
    if (a.beku) {
      const d = lokal - saatBeku(a.detik);
      if (d < 0) { this.beku.style.opacity = '0'; return ''; }
      const q = batas((d - 0.12) / 0.22);
      this.beku.style.opacity = String(batas(sisa / 0.15));
      const tulisan = this.beku.querySelector<HTMLElement>('b')!;
      tulisan.style.transform = `rotate(-4deg) scale(${(q <= 0 ? 0 : pantul(q)).toFixed(4)})`;
      tulisan.style.opacity = String(batas(q * 3));
      return `grayscale(1) contrast(1.25) brightness(${d < 0.1 ? 1.8 : 1})`;
    }
    return '';
  }
}
