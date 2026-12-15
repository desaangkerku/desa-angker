// Efek editing video: transisi antar adegan, zoom digital, filter suasana, layar HP berisi tangkapan layar web,
// kartu jenis hantu, dan sampul (thumbnail). Semua dihitung dari waktu adegan, jadi hasil rekam selalu mulus.
// Rencana boleh menyebut efeknya sendiri; kalau tidak, transisi dan zoom dipilih bervariasi dari judul video
// (setiap video beda, tapi rekam ulang video yang sama hasilnya sama).
import { HANTU } from './hantu';
import { fotoHantu } from './foto';

export { TRANSISI, EFEK, ZOOM, LAYAR, lengkapiEfek } from './rekam-pilihan.ts';
export type { Transisi, Efek, Zoom, Layar, AdeganEfek } from './rekam-pilihan.ts';
import { LAYAR, type AdeganEfek, type Layar } from './rekam-pilihan.ts';

const batas = (x: number) => Math.min(1, Math.max(0, x));
const keluarHalus = (x: number) => 1 - Math.pow(1 - x, 3);
const pantul = (x: number) => { const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

/** Mengatur peta (transform, filter, potongan) dan lapisan efek tiap gambar. */
export class EfekLayar {
  private peta: HTMLElement;
  private tirai = document.getElementById('rekam-tirai')!;
  private lapis = document.getElementById('rekam-efek')!;
  private rec = document.getElementById('rekam-rec')!;
  private a: AdeganEfek | null = null;
  constructor(peta: HTMLElement) { this.peta = peta; }

  mulai(a: AdeganEfek, pertama: boolean) {
    this.a = a;
    this.lapis.className = a.efek ? `efek-${a.efek}` : '';
    this.rec.hidden = !(a.efek === 'kamera_hp' || a.efek === 'vhs');
    this.rec.dataset.jenis = a.efek ?? '';
    if (pertama && !a.transisi) this.a = { ...a, transisi: 'hitam' };
  }

  /** filterLain = filter yang sudah dipasang rekam.ts (timelapse); mengembalikan apakah adegan ini sedang transisi */
  gerak(lokal: number, sisa: number, t: number, filterLain: string) {
    const a = this.a;
    if (!a) return;
    const dur = a.transisi === 'mundur' ? 1.1 : a.transisi === 'hitam' || a.transisi === 'asap' ? 0.7 : a.transisi === 'glitch' ? 0.4 : 0.42;
    const q = keluarHalus(batas(lokal / dur)), m = 1 - q;
    let tx = 0, ty = 0, skala = 1, putar = 0, blur = 0;
    const filter: string[] = [];
    let klip = '', tirai = 0, warnaTirai = '#000', klipTirai = '';
    switch (a.transisi) {
      case 'kilat': tirai = (1 - batas(lokal / 0.2)) * 0.85; warnaTirai = '#f2fff9'; skala += m * 0.08; break;
      case 'kabur': blur = m * 9; skala += m * 0.04; break;
      case 'geser_kiri': tx = m * 100; blur = m * 12; break;
      case 'geser_kanan': tx = -m * 100; blur = m * 12; break;
      case 'zoom_masuk': skala += m * 0.75; blur = m * 8; break;
      case 'zoom_keluar': skala -= m * 0.45; tirai = m * 0.5; break;
      case 'putar': putar = -m * 16; skala += m * 0.4; blur = m * 4; break;
      case 'glitch':
        if (lokal < 0.4) {
          const k = Math.floor(lokal * 30);
          tx = ((k * 37) % 11 - 5) * 1.6 * m;
          filter.push(`hue-rotate(${((k * 53) % 180) * m}deg)`, `saturate(${1 + m * 2})`);
          klip = k % 3 === 0 ? `inset(${(k * 13) % 40}% 0 ${(k * 7) % 30}% 0)` : '';
          tirai = k % 4 === 0 ? 0.35 * m : 0; warnaTirai = '#ff2a6d';
        }
        break;
      case 'tirai': tirai = 1; klipTirai = `inset(0 0 ${(q * 100).toFixed(1)}% 0)`; break;
      case 'lingkaran': klip = q < 1 ? `circle(${(q * 85).toFixed(1)}% at 50% 42%)` : ''; break;
      case 'hitam': tirai = m; break;
      case 'asap': tirai = m * 0.92; warnaTirai = '#e9f3f0'; blur = m * 6; break;
      case 'mundur': // kaset diputar mundur: gambar bergeser patah-patah, warna kacau, garis-garis
        if (lokal < 1.1) {
          const k = Math.floor(lokal * 24);
          tx = ((k * 29) % 9 - 4) * 0.9 * m; ty = ((k * 17) % 7 - 3) * 0.7 * m; skala += m * 0.08;
          filter.push(`saturate(${1 + m * 1.2})`, `hue-rotate(${((k * 47) % 120) * m}deg)`, `contrast(${1 + 0.4 * m})`);
          klip = k % 5 === 0 ? `inset(${(k * 11) % 30}% 0 ${(k * 7) % 25}% 0)` : '';
        }
        break;
    }
    // zoom digital sepanjang adegan
    const p = batas(lokal / a.detik);
    if (a.zoom === 'masuk') skala *= 1 + p * 0.16;
    else if (a.zoom === 'keluar') skala *= 1.16 - p * 0.16;
    else if (a.zoom === 'denyut') skala *= 1 + 0.14 * Math.exp(-lokal * 4) + (lokal > 0.25 ? 0.03 * Math.exp(-(lokal - 0.25) * 3) : 0);
    else if (a.zoom === 'miring') { putar += Math.sin(t * 1.3) * 2.2; skala *= 1.06; }
    // efek suasana
    if (a.efek === 'vhs') filter.push('saturate(1.35)', 'contrast(1.12)', `hue-rotate(${Math.sin(t * 0.7) * 6}deg)`);
    else if (a.efek === 'horor') { const d = Math.pow(Math.max(0, Math.sin(t * 7.5)), 8); filter.push('saturate(0.45)', `contrast(${1.25 + d * 0.15})`, 'brightness(0.86)'); skala *= 1 + d * 0.012; }
    else if (a.efek === 'mimpi') filter.push('saturate(1.25)', 'brightness(1.1)', 'contrast(0.92)');
    else if (a.efek === 'kenangan') filter.push('sepia(0.75)', 'contrast(1.1)', 'brightness(0.95)');
    else if (a.efek === 'hujan') filter.push('saturate(0.7)', 'brightness(0.88)');
    if (a.layar) filter.push('blur(4px)', 'brightness(0.5)');
    if (a.deret) filter.push('blur(5px)', 'brightness(0.42)');
    if (blur > 0.05) filter.push(`blur(${blur.toFixed(1)}px)`);
    this.peta.style.filter = [filterLain, ...filter].filter(Boolean).join(' ');
    this.peta.style.transform = tx || ty || skala !== 1 || putar ? `translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) rotate(${putar.toFixed(2)}deg) scale(${skala.toFixed(4)})` : '';
    this.peta.style.clipPath = klip;
    this.tirai.style.opacity = tirai.toFixed(3);
    this.tirai.style.background = warnaTirai;
    this.tirai.style.clipPath = klipTirai;
    if (!this.rec.hidden) {
      const dtk = String(Math.floor(lokal) % 60).padStart(2, '0');
      this.rec.querySelector('b')!.textContent = a.efek === 'vhs' ? `▶ PLAY   00:${dtk}` : `● REC  00:${dtk}`;
      this.rec.classList.toggle('kedip', Math.floor(t * 2) % 2 === 0);
    }
    if (a.efek === 'hujan') this.lapis.style.backgroundPosition = `${(t * 60) % 200}px ${(t * 900) % 400}px`;
    else if (a.efek === 'vhs' || a.efek === 'kenangan') this.lapis.style.backgroundPosition = `0 ${(t * 40) % 8}px, ${Math.floor(t * 24) * 37 % 300}px 0`;
    void sisa;
  }
}

/** HP yang muncul membawa tangkapan layar web, lalu zoom ke bagian yang diceritakan dan "diketuk" jari. */
export class LayarHP {
  private el = document.getElementById('rekam-layar')!;
  private hp = this.el.querySelector<HTMLElement>('.hp')!;
  private layar = this.el.querySelector<HTMLElement>('.layar')!;
  private img = this.el.querySelector<HTMLImageElement>('img')!;
  private ketuk = this.el.querySelector<HTMLElement>('.ketuk')!;
  private jari = this.el.querySelector<HTMLElement>('.jari')!;
  private nama: Layar | null = null;
  gambar: Partial<Record<Layar, string>> = {};
  isi(l: AdeganEfek['layar']) {
    this.nama = l && LAYAR[l.halaman] && this.gambar[l.halaman] ? l.halaman : null;
    this.el.hidden = !this.nama;
    if (!this.nama) return;
    this.img.src = this.gambar[this.nama]!;
    const [fx, fy] = LAYAR[this.nama].fokus, [kx, ky] = LAYAR[this.nama].ketuk;
    this.layar.style.transformOrigin = `${fx * 100}% ${fy * 100}%`;
    this.ketuk.style.left = this.jari.style.left = `${kx * 100}%`;
    this.ketuk.style.top = this.jari.style.top = `${ky * 100}%`;
  }
  aktif() { return !!this.nama; }
  gerak(lokal: number, sisa: number, detik: number) {
    if (!this.nama) return;
    const masuk = keluarHalus(batas(lokal / 0.55)), keluar = batas(sisa / 0.35);
    const y = (1 - masuk) * 110 + (1 - keluar) * 120;
    this.hp.style.transform = `perspective(900px) translateY(${y.toFixed(1)}%) rotateX(${((1 - masuk) * 22 + 5).toFixed(2)}deg) rotateZ(${(-3 + masuk * 1.5).toFixed(2)}deg)`;
    // zoom pelan ke bagian yang diceritakan
    const z = keluarHalus(batas((lokal - 0.6) / Math.max(0.8, detik - 1.4)));
    this.layar.style.transform = `scale(${(1 + z * 0.55).toFixed(4)})`;
    // ketukan jari di tengah adegan
    const tk = lokal - Math.min(detik * 0.45, 2.2);
    this.jari.style.opacity = String(batas((tk + 0.5) / 0.3) * batas((1.2 - tk) / 0.3));
    this.jari.style.transform = `translate(-30%, ${(tk < 0 ? 40 + tk * -20 : tk < 0.15 ? 10 : 18).toFixed(0)}%) scale(${tk >= 0 && tk < 0.15 ? 0.9 : 1})`;
    const r = batas(tk / 0.6);
    this.ketuk.style.opacity = tk >= 0 ? String((1 - r) * 0.9) : '0';
    this.ketuk.style.transform = `translate(-50%, -50%) scale(${(0.3 + r * 1.6).toFixed(3)})`;
  }
}

/** Kartu jenis hantu dibagikan satu per satu: wujud yang bisa dipilih saat poin cukup. */
export class DeretHantu {
  private el = document.getElementById('rekam-deret')!;
  private kartu: HTMLElement[] = [];
  private judul = this.el.querySelector<HTMLElement>('.deret-judul')!;
  private aktifkan = false;
  siapkan() {
    const wadah = this.el.querySelector<HTMLElement>('.deret-kartu')!;
    wadah.replaceChildren();
    this.kartu = HANTU.map((h, i) => {
      const k = document.createElement('div');
      k.className = 'kartu-hantu';
      k.style.setProperty('--warna', h.warna);
      const foto = fotoHantu(h.id);
      k.innerHTML = `${foto ? `<img src="${foto}" alt="">` : '<span class="titik"></span>'}<b></b><span></span>`;
      k.querySelector('b')!.textContent = h.nama;
      k.querySelector('span:last-child')!.textContent = h.kemampuan;
      k.dataset.miring = String((i % 2 ? 1 : -1) * (3 + (i % 3)));
      wadah.append(k);
      return k;
    });
  }
  isi(ada: boolean) { this.aktifkan = ada; this.el.hidden = !ada; }
  gerak(lokal: number, sisa: number, detik: number) {
    if (!this.aktifkan) return;
    const keluar = batas(sisa / 0.35);
    const jq = keluarHalus(batas(lokal / 0.4));
    this.judul.style.transform = `scale(${(lokal < 0.4 ? pantul(batas(lokal / 0.4)) : 1).toFixed(3)})`;
    this.judul.style.opacity = String(jq * keluar);
    const jarak = Math.max(0.25, (detik - 1.6) / this.kartu.length);
    this.kartu.forEach((k, i) => {
      const u = batas((lokal - 0.45 - i * jarak) / 0.35);
      const miring = Number(k.dataset.miring);
      k.style.opacity = String(Math.min(batas(u * 3), keluar));
      k.style.transform = `translateY(${((1 - keluarHalus(u)) * 60 + (1 - keluar) * 40).toFixed(1)}px) rotate(${(miring * (2 - keluarHalus(u))).toFixed(2)}deg) scale(${(u <= 0 ? 0.4 : pantul(u)).toFixed(3)})`;
    });
  }
}

/** Sampul (thumbnail): judul besar, lencana Day, dan emoji; dipotret dari satu gambar video yang paling seru. */
export function pasangSampul(s: { teks: string; emoji?: string; day: number } | null) {
  const el = document.getElementById('rekam-sampul')!;
  document.body.classList.toggle('mode-sampul', !!s);
  el.hidden = !s;
  if (!s) return;
  el.querySelector('.sampul-day')!.textContent = `DAY ${s.day}`;
  el.querySelector('.sampul-emoji')!.textContent = s.emoji ?? '';
  const judul = el.querySelector<HTMLElement>('.sampul-teks')!;
  judul.replaceChildren();
  s.teks.split('\n').slice(0, 3).forEach((baris, i) => {
    const b = document.createElement('span');
    b.className = `baris baris-${i % 2}`;
    b.textContent = baris;
    judul.append(b);
  });
  // makin panjang teksnya, makin kecil hurufnya
  const terpanjang = Math.max(...s.teks.split('\n').map(b => b.length));
  judul.style.fontSize = `${Math.round(Math.min(74, Math.max(44, 560 / Math.max(6, terpanjang))))}px`;
}
