// Mode rekam: desa 3D tanpa tombol, kamera dan teks diatur oleh rencana video.
// Dipakai oleh perekam otomatis (rekam/rekam.mjs): waktu di halaman dijalankan per gambar, jadi hasilnya mulus
// walau komputernya lambat. Bisa juga dibuka biasa di browser untuk pratinjau: /rekam.html?video=nama-berkas
import './style.css';
import '@fontsource/luckiest-guy/400.css';
import '@fontsource/fredoka/700.css';
import './rekam.css';
import * as THREE from 'three';
import desaJson from './data/desa.json';
import { hariKe, sisaPenggusuran } from './waktu';
import { createScene, type GayaBaris, type Tokoh } from './scene';
import { buatZonaProyek } from './zonaproyek';
import type { Desa } from './types';
import type { Penghuni } from './penghuni';
import { HANTU, hariIni, type HantuId } from './hantu';
import { svgGambar, LABEL_DALAM, GAMBAR_BERGETAR } from './rekam-gambar';
import { acaraKini } from './acara';
import { BULUH, DANAU } from './alam';
import type { JenisCuaca } from './cuaca';
import { pasangPasar } from './pasar';
import { pasangStudio } from './studio';
import { STUDIO } from './tataletak';
import { BingkaiGerak, type Bingkai } from './rekam-bingkai';
import { buatKamar, KAMAR, type AturKamar } from './set-kamar';
import { buatPodcast, PODCAST } from './set-podcast';
import { buatPanggung, aturTempatUmpet, LOKASI, type KeramatAdegan, type Lokasi, type Pemain, type Siapa } from './panggung';
import { PanelGerak, Karaoke, LapisKuis, bubbleTempat, type Panel } from './rekam-panel';
import { saatBeku } from './rekam-pilihan.ts';
import { EfekLayar, LayarHP, DeretHantu, lengkapiEfek, pasangSampul, type Transisi, type Efek, type Zoom, type Layar } from './rekam-efek';

export interface Adegan {
  /** lama adegan dalam detik */
  detik: number;
  /** nama sorotan kamera, lihat SOROT */
  kamera: string;
  /** teks besar di layar; baris baru dengan \n */
  teks?: string;
  /** 'besar' = teks kuning di tengah (untuk hook), 'akhir' = layar penutup dengan nama akun */
  gaya?: 'biasa' | 'besar' | 'akhir';
  /** ucapan tokoh, tampil sebagai teks dialog (bukan gelembung) */
  ucap?: { siapa: Siapa; teks: string; jeda?: number; /** lama suaranya (diisi rekam/suara.mjs bila tokoh bersuara) */ lama?: number };
  /** narasi suara Mbah Kunci untuk adegan ini (ditulis seperti diucapkan: angka dan singkatan dieja) */
  suara?: string;
  /** kejadian di desa: 'takuti' = Pak Bono ditakuti (siang saja) */
  aksi?: 'takuti';
  /** cara teks muncul, lihat GERAK (bawaan: pantul) */
  gerak?: Gerak;
  /** gambar ilustrasi bergaya stiker (lihat rekam-gambar.ts), boleh dengan tulisan pendek.
   *  tempel = stiker menempel di samping tokoh itu dengan panah; kata = stiker muncul saat kata ini diucapkan narasi. */
  gambar?: { nama: string; label?: string; posisi?: 'tengah' | 'kiri' | 'kanan'; tempel?: Siapa; kata?: string };
  /** tempat adegan (lihat LOKASI di panggung.ts) */
  lokasi?: Lokasi;
  /** tokoh yang tampil dan aksinya; tokoh yang tidak disebut tidak tampil */
  pemain?: Pemain[];
  /** tokoh yang dibidik kamera; 'dua' = dua tokoh sekaligus */
  fokus?: Siapa | 'dua';
  /** foto beku: gambar berhenti sejenak lalu menjadi foto polaroid bertulisan (motion grafis) */
  foto?: { judul: string; keterangan?: string; kata?: string };
  /** transisi masuk adegan ini (lihat TRANSISI di rekam-efek.ts); kosong = dipilih bervariasi otomatis */
  transisi?: Transisi;
  /** filter suasana sepanjang adegan (lihat EFEK) */
  efek?: Efek;
  /** zoom digital sepanjang adegan (lihat ZOOM); kosong = otomatis */
  zoom?: Zoom;
  /** HP berisi tangkapan layar web yang sedang diceritakan (lihat LAYAR) */
  layar?: { halaman: Layar };
  /** kartu jenis hantu yang bisa dipilih saat poin cukup */
  deret?: 'hantu';
  /** batu keramat di kavling Blok Rawa (siang): jadi = jumlah di akhir adegan (yang baru muncul satu per satu), girang = batu melonjak-lonjak */
  keramat?: KeramatAdegan;
  /** zona proyek Pak Bono: jumlah warga di akhir adegan (pagar mundur pelan selama adegan); makin banyak, makin sempit */
  proyek?: number;
  /** arwah warga berbaris di alun-alun dan bergerak serempak (lihat GayaBaris); tetap berlaku di adegan berikutnya sampai 'bubar' */
  barisan?: GayaBaris | 'bubar';
  /** pedagang yang tampil di adegan ini: berhenti di tepi jalan depan gerbang (lokasi warung) atau lewat di jalan raya */
  pedagang?: { siapa: 'bakso' | 'sate'; gerak?: 'henti' | 'lewat' };
  /** jam desa di akhir adegan: langit berubah pelan dari jam adegan sebelumnya (timelapse senja ke malam) */
  jam?: number;
  /** jumlah arwah warga mulai adegan ini (0 = desa sepi) */
  warga?: number;
  /** bingkai penjelasan di atas layar (judul, ilustrasi bertahap, keterangan, sumber); tokoh tetap tampil di bawahnya */
  bingkai?: Bingkai;
  /** lokasi kamar: lampu tidur dan yang duduk di dada tokoh yang berbaring */
  kamar?: AturKamar;
  /** lokasi studio: papan jawaban kuis yang menyala (Mitos atau Fakta?) */
  papan?: 'mitos' | 'fakta';
  /** panel ilustrasi 2D layar penuh (kapur / kelir / komik); tokoh yang dibidik tampil di bubble bulat */
  panel?: Panel;
  /** kata-kata penting di narasi: menyala di subtitle karaoke dan kamera menghentak mendekat saat diucapkan */
  kunci?: string[];
  /** freeze-frame lucu di akhir adegan: gambar membeku hitam-putih dengan tulisan ini */
  beku?: { teks: string };
  /** hitung mundur 3-2-1 supaya penonton ikut menebak */
  hitung?: boolean;
  /** cap besar MITOS! atau FAKTA! menghantam layar */
  cap?: 'mitos' | 'fakta';
  /** saat narasi mulai dan lamanya (diisi rekam/suara.mjs), untuk subtitle karaoke */
  suaraMulai?: number; suaraLama?: number;
}

/**
 * Gaya gerak teks:
 * pantul = kata demi kata memantul; ketik = huruf demi huruf seperti diketik; banting = seluruh teks jatuh dari besar dan menghantam;
 * geser = tiap baris meluncur dari kiri/kanan; gelombang = kata terus bergelombang pelan (seram);
 * getar = huruf bergetar gemetar (takut); label = tiap baris di dalam kotak warna seperti stiker berita.
 */
export const GERAK = ['pantul', 'ketik', 'banting', 'geser', 'gelombang', 'getar', 'label'] as const;
export type Gerak = typeof GERAK[number];

export interface Rencana {
  judul: string;
  /** jam WIB desimal di desa, misalnya 12.5 atau 21 */
  jam: number;
  /** jumlah arwah warga (tanpa nama asli) yang berkeliaran */
  warga?: number;
  /** batu keramat yang sudah berdiri di kavling sejak awal video (siang) */
  keramat?: number;
  /** jumlah warga untuk luas zona proyek di awal video (bawaan 0 = zona penuh) */
  proyek?: number;
  /** tanggal WIB (YYYY-MM-DD) untuk lokasi "umpet" (tempat Ocong ngumpet); bawaan hari ini */
  tanggal?: string;
  /** cuaca di video (bawaan cerah supaya tokoh jelas): cerah, mendung, hujan, salju, hujansalju */
  cuaca?: JenisCuaca;
  /** 'cepat' = narasi lincah dengan jeda rapat (bawaan: santai seperti mendongeng) */
  tempo?: 'cepat';
  /** ucapan tokoh (kolom ucap) ikut bersuara, dengan suara Gemini yang berbeda dari Mbah */
  suaraTokoh?: boolean;
  /** nama akun di tanda air dan layar penutup (bawaan @desa_angker.ku), misalnya untuk channel Kumpul Arwah */
  akun?: string;
  /** narasi tampil sebagai subtitle karaoke kata demi kata (penanda "Mbah Kunci bercerita" tidak dipakai) */
  karaoke?: boolean;
  /** video balasan komentar penonton: kartu komentar tampil di adegan-adegan awal, dan ucapan terima kasih di layar penutup */
  komentar?: { nama: string; teks: string; adegan?: number[] };
  adegan: Adegan[];
  caption?: string;
  /** sampul (thumbnail): judul besar 2 sampai 4 kata, emoji, dan adegan yang dipotret (bawaan: adegan hook) */
  sampul?: { teks: string; emoji?: string; adegan?: number };
}

interface Sorot {
  pusat: (k: Tokoh) => THREE.Vector3;
  /** arah kamera dari pusat (radian; 0 = dari depan desa), jarak, dan tinggi: [awal, akhir] */
  sudut: [number, number];
  jarak: [number, number];
  tinggi: [number, number];
}

const tetap = (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z); return () => v; };
const ikut = (nama: keyof Tokoh, naik: number) => { const v = new THREE.Vector3(); return (k: Tokoh) => v.set(k[nama].x, naik, k[nama].z); };

/** Sorotan kamera yang bisa dipakai di rencana video. */
export const SOROT: Record<string, Sorot> = {
  desa: { pusat: tetap(1.5, 0, 6), sudut: [0.15, 0.75], jarak: [44, 36], tinggi: [30, 24] },
  akhir: { pusat: tetap(1.5, 0, 6), sudut: [0.9, 1.15], jarak: [40, 46], tinggi: [26, 32] },
  gerbang: { pusat: tetap(0, 1.6, 9), sudut: [0.05, 0.2], jarak: [22, 11], tinggi: [6, 3] },
  spanduk: { pusat: tetap(4, 1.8, 11), sudut: [0.55, 0.3], jarak: [10, 7], tinggi: [3, 2.2] },
  rumah: { pusat: tetap(-6, 1.5, 2), sudut: [0.35, 0.7], jarak: [13, 8.5], tinggi: [5, 3.5] },
  lentera: { pusat: tetap(3, 2, 3), sudut: [0.95, 0.55], jarak: [15, 11], tinggi: [8, 6] },
  kuburan: { pusat: tetap(-12.5, 0.8, 11), sudut: [-0.25, 0.25], jarak: [13, 8.5], tinggi: [5.5, 3.5] },
  danau: { pusat: tetap(17, 0.5, -1.5), sudut: [1.0, 0.6], jarak: [17, 12], tinggi: [7, 5] },
  mbah: { pusat: ikut('mbah', 1.5), sudut: [0.35, 0.6], jarak: [8, 6.2], tinggi: [2.2, 1.6] },
  // dari samping kiri: dari depan, papan gerbang dan pohon sering menutupi Ocong
  ocong: { pusat: ikut('ocong', 1.1), sudut: [-1.5, -1.2], jarak: [8, 6.5], tinggi: [3, 2.2] },
  kuburan2: { pusat: tetap(-12.5, 0.8, 11), sudut: [1.3, 1.0], jarak: [12, 8.5], tinggi: [6, 4.5] },
  jemuran: { pusat: ikut('jemuran', 1.3), sudut: [0.75, 0.5], jarak: [7.5, 4.6], tinggi: [1.6, 1] },
  bono: { pusat: ikut('bono', 1.4), sudut: [0.45, 0.8], jarak: [7.5, 5.5], tinggi: [1.8, 1.3] },
  bonojemuran: { pusat: tetap(6.5, 1.4, 9.5), sudut: [0.4, 0.6], jarak: [14, 11], tinggi: [4.5, 3.5] },
};

const halus = (x: number) => x * x * (3 - 2 * x);
const keluarHalus = (x: number) => 1 - Math.pow(1 - x, 3);
/** naik melewati 1 sedikit lalu kembali: kesan memantul */
const pantul = (x: number) => { const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const batas = (x: number) => Math.min(1, Math.max(0, x));
const desa = { ...(desaJson as Desa), day: hariKe(), hariMenujuPenggusuran: sisaPenggusuran() }; // Day naik sendiri tiap tengah malam WIB
const scene = createScene(document.getElementById('map')!, desa.spots);
const zonaProyek = buatZonaProyek();
scene.tambahan(zonaProyek.group);
const peta = document.getElementById('map')!;
const teksEl = document.getElementById('rekam-teks')!;
const akhirEl = document.getElementById('rekam-akhir')!;
const akhirTeks = document.getElementById('rekam-akhir-teks')!;
const akhirAkun = document.getElementById('rekam-akhir-akun')!;
const kilat = document.getElementById('rekam-kilat')!;
const bintik = document.getElementById('rekam-bintik')!;
const narator = document.getElementById('rekam-narator')!;
const timelapse = document.getElementById('rekam-timelapse')!;
const jarumJam = timelapse.querySelector<SVGLineElement>('.jarum-panjang')!, jarumPendek = timelapse.querySelector<SVGLineElement>('.jarum-pendek')!;

/**
 * Teks bergerak. Kata di antara *bintang* atau yang ditulis HURUF BESAR diberi warna sorot dan bergoyang pelan.
 * Susunan: wadah > .baris > .kata > .huruf, supaya bisa digerakkan per baris, per kata, atau per huruf.
 */
interface Kata { el: HTMLElement; putar: number; sorot: boolean; baris: number; huruf: HTMLElement[]; awalHuruf: number }
class TeksGerak {
  private kata: Kata[] = [];
  private baris: HTMLElement[] = [];
  private huruf = 0;
  private mode: Gerak = 'pantul';
  private wadah: HTMLElement;
  constructor(wadah: HTMLElement) { this.wadah = wadah; }
  isi(teks: string, mode: Gerak = 'pantul') {
    this.mode = mode;
    this.wadah.replaceChildren();
    this.kata = []; this.baris = []; this.huruf = 0;
    teks.split('\n').forEach((isiBaris, b) => {
      if (b) this.wadah.append(document.createElement('br'));
      const el = document.createElement('span');
      el.className = `baris baris-${b % 2}`;
      this.wadah.append(el);
      this.baris.push(el);
      isiBaris.split(' ').filter(Boolean).forEach((k, j) => {
        const bersih = k.replace(/\*/g, '');
        const hurufSaja = bersih.replace(/[^A-Za-z]/g, '');
        const sorot = /^\*.*\*[.,!?…]*$/.test(k) || (hurufSaja.length >= 3 && hurufSaja === hurufSaja.toUpperCase());
        const kataEl = document.createElement('span');
        kataEl.className = sorot ? 'kata sorot' : 'kata';
        // Emoji dan huruf gabungan tidak dipecah: Array.from memisah per karakter Unicode
        const huruf = Array.from(bersih).map(c => { const h = document.createElement('span'); h.className = 'huruf'; h.textContent = c; return h; });
        kataEl.append(...huruf);
        if (j) el.append(' ');
        el.append(kataEl);
        this.kata.push({ el: kataEl, putar: (Math.random() * 2 - 1) * 9, sorot, baris: b, huruf, awalHuruf: this.huruf });
        this.huruf += huruf.length + 1;
      });
    });
    this.wadah.dataset.gerak = mode;
  }
  /** lokal = detik sejak adegan mulai, sisa = detik sampai adegan habis */
  gerak(lokal: number, sisa: number, t: number, mulai = 0.08) {
    const m = this.mode, n = this.kata.length, jeda = Math.min(0.11, 0.9 / Math.max(1, n));
    const lajuKetik = Math.min(0.05, 1.1 / Math.max(1, this.huruf));
    let wadahUbah = '';
    if (m === 'banting') {
      const q = batas((lokal - mulai) / 0.24);
      const turun = q * q; // makin cepat lalu menghantam
      const guncang = q >= 1 ? Math.exp(-(lokal - mulai - 0.24) * 7) : 0;
      wadahUbah = `translate(${(goyang(t * 40, 1) * 14 * guncang).toFixed(1)}px, ${(goyang(t * 40, 2) * 10 * guncang).toFixed(1)}px) scale(${(3 - 2 * turun + guncang * 0.08).toFixed(4)})`;
    }
    this.baris.forEach((el, b) => {
      if (m === 'geser' || m === 'label') {
        const q = batas((lokal - mulai - b * 0.22) / 0.38), e = keluarHalus(q), arah = b % 2 ? 1 : -1;
        el.style.opacity = String(batas(q * 4));
        el.style.transform = m === 'geser'
          ? `translateX(${(arah * (1 - e) * 420).toFixed(1)}px) skewX(${(arah * -(1 - e) * 22).toFixed(2)}deg)`
          : `rotate(${b % 2 ? 2 : -2}deg) scaleX(${(q <= 0 ? 0 : pantul(q)).toFixed(4)})`;
      } else { el.style.opacity = ''; el.style.transform = ''; }
    });
    this.kata.forEach((k, i) => {
      let gaya = '', tampak = 1;
      if (m === 'pantul' || m === 'gelombang') {
        const q = batas((lokal - mulai - i * jeda) / 0.34);
        const skala = q <= 0 ? 0 : 0.25 + 0.75 * pantul(q);
        const naik = (1 - keluarHalus(q)) * 26 + (m === 'gelombang' ? Math.sin(t * 3.2 - i * 0.7) * 7 : 0);
        let putar = k.putar * (1 - keluarHalus(q)) + (m === 'gelombang' ? Math.sin(t * 2.1 - i * 0.9) * 4 : 0);
        let besar = 1;
        if (k.sorot && q >= 1) { putar += Math.sin(t * 5 + i) * 2.5; besar = 1 + Math.sin(t * 6 + i) * 0.04; }
        tampak = batas(q * 3);
        gaya = `translateY(${naik.toFixed(1)}px) rotate(${putar.toFixed(2)}deg) scale(${(skala * besar).toFixed(4)})`;
      } else if (m === 'label' || m === 'geser') {
        const q = batas((lokal - mulai - k.baris * 0.22 - 0.12) / 0.3);
        tampak = batas(q * 2);
        if (k.sorot && q >= 1) gaya = `scale(${(1 + Math.sin(t * 6 + i) * 0.05).toFixed(4)})`;
      } else if (m === 'banting') {
        if (k.sorot && lokal > mulai + 0.3) gaya = `rotate(${(Math.sin(t * 5 + i) * 3).toFixed(2)}deg)`;
      }
      k.el.style.opacity = String(tampak);
      k.el.style.transform = gaya;
      // Per huruf: ketik dan getar
      k.huruf.forEach((h, j) => {
        if (m === 'ketik') {
          const muncul = lokal - mulai - (k.awalHuruf + j) * lajuKetik;
          const q = batas(muncul / 0.08);
          h.style.opacity = muncul > 0 ? '1' : '0';
          h.style.transform = `scale(${(1 + (1 - q) * 0.5).toFixed(3)})`;
          // Kursor di huruf terakhir yang sudah muncul; berkedip setelah semua selesai diketik
          const akhir = this.kata.at(-1)!, idxAkhir = akhir.awalHuruf + akhir.huruf.length - 1, idx = k.awalHuruf + j;
          const sampai = Math.min(idxAkhir, Math.floor((lokal - mulai) / lajuKetik));
          h.classList.toggle('kursor', idx === sampai && muncul > 0 && (sampai < idxAkhir || Math.floor(t * 3) % 2 === 0));
        } else if (m === 'getar') {
          const q = batas((lokal - mulai - (k.awalHuruf + j) * 0.018) / 0.12);
          const kuat = (Math.random() < 0.08 ? 5 : 1.6) * (k.sorot ? 1.6 : 1);
          h.style.opacity = String(q);
          h.style.transform = `translate(${((Math.random() * 2 - 1) * kuat).toFixed(1)}px, ${((Math.random() * 2 - 1) * kuat).toFixed(1)}px) rotate(${((Math.random() * 2 - 1) * 4).toFixed(1)}deg)`;
        } else if (h.style.opacity !== '') { h.style.opacity = ''; h.style.transform = ''; h.classList.remove('kursor'); }
      });
    });
    // Keluar: seluruh teks mengecil dan memudar di 0,22 detik terakhir
    const habis = batas(sisa / 0.22);
    const masuk = m === 'banting' ? batas((lokal - mulai) / 0.12) : 1;
    this.wadah.style.opacity = String(habis * masuk);
    this.wadah.style.transform = wadahUbah;
    const kabur = (1 - habis) * 6 + (m === 'banting' ? (1 - batas((lokal - mulai) / 0.24)) * 8 : 0);
    this.wadah.style.filter = kabur > 0.05 ? `blur(${kabur.toFixed(1)}px)` : '';
  }
}

/** Titik di layar (piksel CSS) untuk titik dunia; null bila di belakang kamera. */
const layar = new THREE.Vector3();
function keLayar(v: THREE.Vector3, kamera: THREE.Camera): { x: number; y: number } | null {
  layar.copy(v).project(kamera);
  if (layar.z > 1 || layar.z < -1) return null;
  return { x: (layar.x + 1) / 2 * innerWidth, y: (1 - layar.y) / 2 * innerHeight };
}

/** Stiker ilustrasi: muncul meletup sambil berputar, lalu melayang pelan. Bisa menempel di samping tokoh dengan panah. */
class StikerGerak {
  private el = document.getElementById('rekam-gambar')!;
  private gambarEl = this.el.querySelector<HTMLElement>('.gambar')!;
  private labelEl = this.el.querySelector<HTMLElement>('.label')!;
  private panah = document.getElementById('rekam-panah') as unknown as SVGSVGElement;
  private garis = this.panah.querySelector<SVGPathElement>('path[marker-end]')!;
  private miring = 0;
  private getar = false;
  private ada = false;
  private bebas = false;
  private pos: { x: number; y: number } | null = null;
  isi(g: Adegan['gambar'], bebas = false) {
    this.ada = !!g;
    this.bebas = bebas;
    this.pos = null;
    this.el.hidden = !g;
    this.panah.style.opacity = '0';
    if (!g) return;
    this.el.className = bebas ? 'bebas' : `posisi-${g.posisi ?? 'tengah'}`;
    this.el.style.left = this.el.style.top = '';
    this.gambarEl.innerHTML = svgGambar(g.nama, g.label ?? '');
    const pita = !LABEL_DALAM.includes(g.nama) && g.label ? g.label : '';
    this.labelEl.textContent = pita;
    this.labelEl.hidden = !pita;
    this.miring = (Math.random() * 2 - 1) * 7;
    this.getar = GAMBAR_BERGETAR.includes(g.nama);
  }
  /**
   * lokal dihitung dari saat stiker muncul. tuju = titik tengah stiker di layar (mode bebas),
   * jangkar = titik di tubuh tokoh yang ditunjuk panah.
   */
  gerak(lokal: number, sisa: number, t: number, tuju?: { x: number; y: number } | null, jangkar?: { x: number; y: number } | null) {
    if (!this.ada) return;
    const q = batas((lokal - 0.02) / 0.45), habis = batas(sisa / 0.25);
    const skala = (q <= 0 ? 0 : pantul(q)) * (0.6 + 0.4 * habis);
    const putar = this.miring - (1 - keluarHalus(q)) * 28 + Math.sin(t * 1.4) * 3;
    const ayun = Math.sin(t * 2.2) * 7 + (this.getar ? goyang(t * 30, 4) * 3 : 0);
    this.gambarEl.style.transform = `translateY(${ayun.toFixed(1)}px) rotate(${putar.toFixed(2)}deg) scale(${skala.toFixed(4)})`;
    this.gambarEl.style.opacity = String(batas(q * 4) * habis);
    const l = batas((lokal - 0.35) / 0.35);
    this.labelEl.style.transform = `rotate(-3deg) scale(${(l <= 0 ? 0 : pantul(l) * (0.6 + 0.4 * habis)).toFixed(4)})`;
    this.labelEl.style.opacity = String(batas(l * 4) * habis);
    if (!this.bebas || !tuju) return;
    // posisi mengikuti tokoh dengan halus (tidak melompat-lompat saat kamera bergerak)
    this.pos = this.pos ? { x: this.pos.x + (tuju.x - this.pos.x) * 0.12, y: this.pos.y + (tuju.y - this.pos.y) * 0.12 } : { ...tuju };
    const lebar = this.el.offsetWidth || 170;
    this.el.style.left = `${(this.pos.x - lebar / 2).toFixed(1)}px`;
    this.el.style.top = `${(this.pos.y - lebar / 2).toFixed(1)}px`;
    if (!jangkar) { this.panah.style.opacity = '0'; return; }
    // panah melengkung dari tepi stiker ke tokoh, tergambar pelan
    const dx = jangkar.x - this.pos.x, dy = jangkar.y - this.pos.y, n = Math.hypot(dx, dy) || 1;
    const ax = this.pos.x + (dx / n) * lebar * 0.48, ay = this.pos.y + (dy / n) * lebar * 0.48;
    const bx = jangkar.x - (dx / n) * 26, by = jangkar.y - (dy / n) * 26;
    const cx = (ax + bx) / 2 - (by - ay) * 0.3, cy = (ay + by) / 2 + (bx - ax) * 0.3;
    this.garis.setAttribute('d', `M${ax.toFixed(1)},${ay.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}`);
    const panjang = Math.hypot(bx - ax, by - ay) * 1.15, g = batas((lokal - 0.3) / 0.4);
    this.garis.style.strokeDasharray = `${panjang.toFixed(0)}`;
    this.garis.style.strokeDashoffset = `${(panjang * (1 - keluarHalus(g))).toFixed(0)}`;
    this.panah.style.opacity = String((n > lebar * 0.7 ? 1 : 0) * habis * batas(g * 5));
  }
}

/** Foto beku: gambar 3D dipotret, berubah jadi foto polaroid yang miring dan bertulisan. */
class FotoBeku {
  private el = document.getElementById('rekam-foto')!;
  private kanvas = this.el.querySelector('canvas')!;
  private judul = this.el.querySelector<HTMLElement>('.foto-judul')!;
  private ket = this.el.querySelector<HTMLElement>('.foto-ket')!;
  private flash = document.getElementById('rekam-jepret')!;
  private waktu = -1;
  private jepret = false;
  private miring = 0;
  isi(f: Adegan['foto'], waktu: number) {
    this.waktu = f ? waktu : -1;
    this.jepret = false;
    this.el.hidden = true;
    if (!f) return;
    this.judul.textContent = f.judul;
    this.ket.textContent = f.keterangan ?? '';
    this.ket.hidden = !f.keterangan;
    this.miring = Math.random() < 0.5 ? -5 : 5;
  }
  /** pusat = titik tokoh di layar, dipakai sebagai tengah potongan foto */
  gerak(lokal: number, sisa: number, pemeran: { setelahGambar: (fn: ((k: HTMLCanvasElement) => void) | null) => void }, pusat: { x: number; y: number } | null) {
    if (this.waktu < 0) { this.flash.style.opacity = '0'; return; }
    const u = lokal - this.waktu;
    if (u >= 0 && !this.jepret) {
      this.jepret = true;
      pemeran.setelahGambar(k => { // dipotret tepat setelah gambar ini selesai digambar
        pemeran.setelahGambar(null);
        const sk = k.width / innerWidth, sisi = Math.min(k.width, k.height) * 0.86;
        const cx = THREE.MathUtils.clamp((pusat?.x ?? innerWidth / 2) * sk, sisi / 2, k.width - sisi / 2);
        const cy = THREE.MathUtils.clamp((pusat?.y ?? innerHeight * 0.4) * sk, sisi / 2, k.height - sisi / 2);
        const c = this.kanvas.getContext('2d')!;
        c.drawImage(k, cx - sisi / 2, cy - sisi / 2, sisi, sisi, 0, 0, this.kanvas.width, this.kanvas.height);
        // warna sedikit pudar seperti foto lama
        c.fillStyle = 'rgba(255, 228, 180, 0.12)';
        c.fillRect(0, 0, this.kanvas.width, this.kanvas.height);
      });
    }
    this.flash.style.opacity = u >= 0 ? String((1 - batas(u / 0.22)) * 0.9) : '0';
    if (u < 0.03) { this.el.hidden = true; return; }
    this.el.hidden = false;
    const q = keluarHalus(batas((u - 0.03) / 0.55)), habis = batas(sisa / 0.3);
    const skala = 1.45 - 0.45 * q, geser = (1 - habis) * 700;
    this.el.style.transform = `translate(${geser.toFixed(0)}px, ${((1 - q) * 40).toFixed(1)}px) rotate(${(this.miring * q + (1 - habis) * 12).toFixed(2)}deg) scale(${skala.toFixed(4)})`;
    this.el.style.opacity = String(batas(u / 0.08));
    const tulis = batas((u - 0.45) / 0.35);
    this.judul.style.opacity = this.ket.style.opacity = String(tulis);
    this.judul.style.clipPath = `inset(0 ${((1 - tulis) * 100).toFixed(1)}% 0 0)`;
  }
}

const stiker = new StikerGerak();
const bingkai = new BingkaiGerak();
const petaEl = document.getElementById('map')!;
const foto = new FotoBeku();
const teksGerak = new TeksGerak(teksEl);
const akhirGerak = new TeksGerak(akhirTeks);
const ucapEl = document.getElementById('rekam-ucap')!;
const komenEl = document.getElementById('rekam-komentar')!;
let komenMulai = -1;
const NAMA: Record<Siapa, string> = { mbah: 'Mbah Kunci', ocong: 'Ocong', bono: 'Pak Bono', tukang: 'Mandor Arwah' };

function pasangWarga(n: number) {
  const wujud = HANTU.map(h => h.id) as HantuId[];
  const daftar: Penghuni[] = Array.from({ length: n }, (_, i) => {
    const w = wujud[i % wujud.length], nama = HANTU[i % HANTU.length].nama;
    return { id: `warga-${i}`, kartu: null, nama, label: nama, wujud: w, level: 2, online: false, status: null, pos: null };
  });
  scene.setLain(daftar);
}

/** goyangan acak yang halus (gabungan beberapa gelombang) */
const goyang = (t: number, s: number) => Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 3.1 + s * 2) * 0.3 + Math.sin(t * 7.3 + s * 3) * 0.2;

/**
 * Bidikan kamera untuk adegan yang memakai pemain. jarak dan tinggi relatif terhadap titik bidik, putar = geser sudut
 * dari depan tokoh (radian), semuanya [awal, akhir] adegan. bidik: kepala, badan, atau pusat (tengah panggung).
 */
interface Bidikan { jarak: [number, number]; tinggi: [number, number]; putar: [number, number]; bidik: 'kepala' | 'badan' | 'pusat'; naik?: number }
export const BIDIK: Record<string, Bidikan & { teks: string }> = {
  lebar: { jarak: [16, 12.5], tinggi: [7, 5], putar: [-0.2, 0.2], bidik: 'pusat', naik: 0.12, teks: 'jauh, seluruh tempat kejadian terlihat (pembuka atau pindah tempat)' },
  sedang: { jarak: [8.6, 7.6], tinggi: [0.6, 0.3], putar: [0.3, 0.12], bidik: 'badan', teks: 'seluruh badan tokoh, kamera mendekat pelan' },
  dekat: { jarak: [6, 5.2], tinggi: [0.3, 0.1], putar: [0.25, 0.1], bidik: 'kepala', teks: 'wajah dan bahu tokoh (ekspresi, bicara)' },
  sangat_dekat: { jarak: [4.4, 3.9], tinggi: [0.1, 0.05], putar: [0.12, 0.05], bidik: 'kepala', teks: 'wajah memenuhi layar (reaksi kaget, lucu)' },
  dua: { jarak: [8.4, 7.4], tinggi: [1.1, 0.7], putar: [0.5, 0.32], bidik: 'badan', teks: 'dua tokoh sekaligus (percakapan, menakuti)' },
  ikut: { jarak: [8.4, 7.8], tinggi: [0.8, 0.6], putar: [0, 0], bidik: 'badan', teks: 'kamera mengikuti tokoh yang berjalan atau lari dari samping' },
  bawah: { jarak: [6.2, 5.4], tinggi: [-1.35, -1.4], putar: [0.45, 0.3], bidik: 'kepala', teks: 'dari bawah, tokoh terlihat besar (gagah atau seram)' },
  atas: { jarak: [1.4, 1.2], tinggi: [12, 8.5], putar: [0, 0.7], bidik: 'badan', naik: 0, teks: 'dari atas seperti drone, berputar pelan' },
  massa: { jarak: [16, 13.5], tinggi: [14, 11], putar: [-0.18, 0.18], bidik: 'pusat', naik: 0.12, teks: 'tinggi dan jauh, kerumunan atau barisan arwah terlihat semua' },
  drone: { jarak: [3, 2.4], tinggi: [20, 15], putar: [0, 0.6], bidik: 'pusat', naik: 0, teks: 'tinggi sekali dari atas seperti drone, berputar pelan (barisan atau lingkaran arwah)' },
  orbit: { jarak: [7.6, 7], tinggi: [1, 0.6], putar: [-0.8, 0.8], bidik: 'badan', teks: 'kamera memutari tokoh (momen penting)' },
  dorong: { jarak: [13, 5.2], tinggi: [2.2, 0.25], putar: [0.25, 0.1], bidik: 'kepala', teks: 'dari jauh maju pelan sampai dekat ke wajah (membangun ketegangan)' },
  tarik: { jarak: [4.6, 13], tinggi: [0.15, 4.5], putar: [0.1, 0.45], bidik: 'kepala', naik: 0.15, teks: 'dari wajah mundur menjauh, memperlihatkan sekitar (reveal)' },
  kaget: { jarak: [9, 4.4], tinggi: [0.3, 0.05], putar: [0.15, 0.1], bidik: 'kepala', teks: 'zoom cepat menghentak ke wajah (kejutan)' },
};
const ATAS = new THREE.Vector3(0, 1, 0);
const DEBUG = new URLSearchParams(location.search).has('debug');

const efekLayar = new EfekLayar(peta);
const layarHP = new LayarHP();
const deretHantu = new DeretHantu();
const panelGerak = new PanelGerak();
const karaoke = new Karaoke();
const lapisKuis = new LapisKuis();
let rencanaKini: Rencana | null = null;

/** Adegan yang dipotret jadi sampul: yang disebut rencana, atau hook pertama yang bergaya besar. Sama dengan rekam.mjs. */
export const adeganSampul = (r: Rencana) => {
  const i = r.sampul?.adegan ?? r.adegan.findIndex(a => a.gaya === 'besar' && !a.layar && !a.deret);
  return Math.min(r.adegan.length - 2, Math.max(0, i));
};

/** Mulai memutar rencana; mengembalikan lama video dalam detik. */
function mulai(r: Rencana): number {
  // Transisi dan zoom bervariasi untuk adegan yang tidak menyebutnya; Mbah yang diam saat bercerita ikut bergerak
  r = { ...r, adegan: lengkapiEfek(r.adegan, r.judul).map(a => (a.suara && a.pemain?.some(p => p.siapa === 'mbah' && p.aksi === 'diam')
    ? { ...a, pemain: a.pemain.map(p => (p.siapa === 'mbah' && p.aksi === 'diam' ? { ...p, aksi: 'bicara' as const } : p)) } : a)) };
  rencanaKini = r;
  if (r.adegan.some(a => a.deret)) deretHantu.siapkan();
  const jam = ((r.jam % 24) + 24) % 24;
  scene.setAcara(acaraKini(jam));
  scene.setWaktu(jam);
  scene.setCuaca(r.cuaca ?? 'cerah');
  pasangWarga(r.warga ?? 6);
  let wargaKini = r.warga ?? 6, jamTerpasang = jam, barisAktif = false;
  // jam di akhir tiap adegan (adegan tanpa jam = sama dengan sebelumnya)
  const jamAkhir: number[] = [];
  r.adegan.forEach((a, j) => jamAkhir.push(a.jam ?? (j ? jamAkhir[j - 1] : jam)));
  const siang = jam >= 9.5 && jam < 15.5;
  // Rencana baru (ada pemain): tokoh utama beradegan; rencana lama: tokoh bergerak sendiri seperti di web
  const beradegan = r.adegan.some(a => a.pemain?.length);
  const pemeran = scene.pemeran();
  if (DEBUG) Object.assign(window, { pemeran, kameraDbg: () => ({ pos: cam.pos.clone(), lihat: cam.lihat.clone() }) });
  aturTempatUmpet(r.tanggal ?? hariIni(), scene.rintangan().rintangan);
  const kamar = r.adegan.some(a => a.lokasi === 'kamar') ? buatKamar() : null; // set kamar jauh dari desa, hanya bila dipakai
  if (kamar) scene.tambahan(kamar.group, () => {});
  if (DEBUG) Object.assign(window, { kamarDbg: kamar });
  const podcast = r.adegan.some(a => a.lokasi === 'podcast') ? buatPodcast() : null; // set podcast, hanya bila dipakai
  if (podcast) scene.tambahan(podcast.group, () => {});
  const studioRekam = pasangStudio(scene, () => {});
  studioRekam.rekam(r.adegan.some(a => ['studio', 'unggun', 'kelas'].includes(a.lokasi ?? '')));
  if (r.akun) for (const el of document.querySelectorAll('#rekam-tanda, #rekam-akhir-akun, .sampul-akun')) el.textContent = r.akun; // studio selalu ada di desa; ON AIR hanya kalau dipakai
  if (r.adegan.some(a => a.lokasi === 'pasar')) { // Pasar Ghaib buka di Lapangan Gentayangan sepanjang video
    pasangPasar(scene, () => {}).paksa(true);
    scene.setAcaraLapangan({ jalan: { judul: 'Pasar Ghaib', jenis: 'pasar', mulai: '2000-01-01T18:00:00+07:00', selesai: '2999-01-01T00:00:00+07:00' }, nanti: null });
  }
  const panggung = beradegan ? buatPanggung(pemeran, scene.rintangan()) : null;
  if (panggung && r.keramat) panggung.mulaiBatu(r.keramat);
  pemeran.kendali(beradegan);
  const awal: number[] = [];
  let total = 0;
  for (const a of r.adegan) { awal.push(total); total += a.detik; }
  let t0: number | null = null, kini = -1, lokasi: Lokasi = 'tengah';
  const kamPos = new THREE.Vector3(), getar = new THREE.Vector3();
  // keadaan kamera adegan yang sedang berjalan
  const cam = { pos: new THREE.Vector3(), lihat: new THREE.Vector3(), putar: 0, depan: 0, geser: 0, sudahPotong: true, mulaiStiker: 0, skor: 0,
    /** kamera diam di satu titik dan hanya menoleh (dipakai bila mengikuti dari samping selalu terhalang) */
    diam: null as THREE.Vector3 | null };
  const bidikTitik = new THREE.Vector3(), bantu = new THREE.Vector3(), kepalaA = new THREE.Vector3(), kepalaB = new THREE.Vector3();
  let sisiStiker = 1;
  let tBeku: number | null = null, panelLalu = false, bubbleAktif = false;

  /** Detik saat sebuah kata diucapkan narasi (perkiraan dari letak kata di kalimat). */
  const saatKata = (a: Adegan, kata: string | undefined, bawaan: number) => {
    const s = (a.suara ?? '').toLowerCase(), i = kata ? s.indexOf(kata.toLowerCase()) : -1;
    if (i < 0 || !s.length) return bawaan;
    return THREE.MathUtils.clamp(0.3 + (i / s.length) * Math.max(0.5, a.detik - 0.85) - 0.05, 0.25, a.detik - 1);
  };
  const fokusDari = (a: Adegan): Siapa | 'dua' | null => {
    const tampil = (a.pemain ?? []).map(p => p.siapa);
    if (a.fokus && (a.fokus === 'dua' ? tampil.length >= 2 : tampil.includes(a.fokus))) return a.fokus;
    if (a.kamera === 'dua' && tampil.length >= 2) return 'dua';
    // yang paling "beraksi" lebih dulu dibidik
    const urut = [...(a.pemain ?? [])].sort((x, y) => Number(['diam', 'nyamar'].includes(x.aksi)) - Number(['diam', 'nyamar'].includes(y.aksi)));
    return urut[0]?.siapa ?? null;
  };

  /** Titik yang dibidik dan sudut dasar kamera untuk adegan a pada waktu sekarang. */
  function titikBidik(a: Adegan, b: Bidikan, ke: THREE.Vector3) {
    const f = fokusDari(a);
    if (!panggung || !f || b.bidik === 'pusat') {
      const L = LOKASI_PUSAT(lokasi);
      return ke.set(L[0], 1, L[1]);
    }
    if (f === 'dua') {
      const [x, y] = (a.pemain ?? []).map(p => p.siapa);
      panggung.kepala(x, kepalaA); panggung.kepala(y, kepalaB);
      return ke.copy(kepalaA).add(kepalaB).multiplyScalar(0.5).add(bantu.set(0, -0.7, 0));
    }
    panggung.kepala(f, ke);
    if (b.bidik === 'badan') ke.y *= 0.62;
    if (a.bingkai && ['podcast', 'unggun', 'kelas'].includes(lokasi)) ke.y += 0.45; // bingkai menutup atas layar: wajah dibidik lebih rendah di layar
    return ke;
  }
  const LOKASI_PUSAT = (l: Lokasi): readonly [number, number] => {
    const L = LOKASI_TABEL[l];
    if (!L) return [0.5, 5.5];
    // barisan arwah: bidik tengah-tengah antara Mbah (di depan) dan barisannya
    if (l === 'barisan') return [L.pusat[0] - Math.sin(L.depan) * 3.3, L.pusat[1] - Math.cos(L.depan) * 3.3];
    return L.pusat;
  };

  /** Posisi kamera untuk bidikan b pada kemajuan k (0..1) dengan sudut tambahan `putar`. */
  function posisiKamera(b: Bidikan, k: number, sasaran: THREE.Vector3, sudut: number, jarakKali: number, ke: THREE.Vector3) {
    const j = THREE.MathUtils.lerp(b.jarak[0], b.jarak[1], k) * jarakKali;
    const h = THREE.MathUtils.lerp(b.tinggi[0], b.tinggi[1], k);
    const az = sudut + THREE.MathUtils.lerp(b.putar[0], b.putar[1], k);
    ke.set(sasaran.x + Math.sin(az) * j, Math.max(0.35, sasaran.y + h), sasaran.z + Math.cos(az) * j);
    return ke;
  }

  /** Pilih sudut kamera yang tidak terhalang pohon, rumah, atau tokoh lain, di awal dan akhir adegan. */
  function pilihSudut(a: Adegan, b: Bidikan, dasar: number, jarakKali: number) {
    const f = fokusDari(a);
    const lintas = panggung && f && f !== 'dua' ? panggung.lintasan(f) : null;
    const pusatAwal = new THREE.Vector3(), pusatAkhir = new THREE.Vector3();
    titikBidik(a, b, pusatAwal);
    pusatAkhir.copy(pusatAwal);
    if (lintas && b.bidik !== 'pusat') {
      pusatAwal.copy(lintas[0]); pusatAkhir.copy(lintas[1]);
      if (b.bidik === 'badan') { pusatAwal.y *= 0.62; pusatAkhir.y *= 0.62; }
    }
    if (panggung && f === 'dua') {
      const [x, y] = (a.pemain ?? []).slice(0, 2).map(q => panggung.lintasan(q.siapa));
      pusatAwal.copy(x[0]).add(y[0]).multiplyScalar(0.5).y -= 0.7;
      pusatAkhir.copy(x[1]).add(y[1]).multiplyScalar(0.5).y -= 0.7;
    }
    const lain = panggung ? (a.pemain ?? []).filter(p => p.siapa !== f && f !== 'dua' && p.aksi !== 'nyamar').map(p => panggung.lintasan(p.siapa)[1]) : [];
    // wajah yang harus terlihat: tokoh yang dibidik (atau keduanya untuk bidikan dua)
    const wajah = panggung ? (f === 'dua' ? (a.pemain ?? []).slice(0, 2).map(p => p.siapa) : f ? [f] : []).map(s => ({ arah: panggung.wajah(s), pos: panggung.lintasan(s)[1] })) : [];
    const coba = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.8, -1.8, Math.PI];
    let terbaik = 0, skorTerbaik = Infinity;
    const p = new THREE.Vector3();
    for (const d of coba) {
      let skor = Math.abs(d) * 0.1;
      for (const k of [0, 0.25, 0.5, 0.75, 1]) {
        const s = pusatAwal.clone().lerp(pusatAkhir, k);
        posisiKamera(b, k, s, dasar + d, jarakKali, p);
        // garis pandang ke tengah, kiri, kanan, dan bawah tokoh: tertutup sebagian pun dihindari
        const kanan = new THREE.Vector3().subVectors(s, p).cross(ATAS).normalize().multiplyScalar(0.55);
        for (const t of [s, s.clone().add(kanan), s.clone().sub(kanan), s.clone().add(bantu.set(0, -0.8, 0))]) skor += pemeran.halangan(p, t, DEBUG && d === 0 && k === 0.5 ? kt => console.log('halang', a.kamera, [kt.min.x, kt.min.y, kt.min.z, kt.max.x, kt.max.y, kt.max.z].map(v => v.toFixed(1)).join(','), 'kamera', p.toArray().map(v => v.toFixed(1)).join(','), 'ke', t.toArray().map(v => v.toFixed(1)).join(',')) : undefined) * 1.2;
        // tepi bingkai: benda dekat kamera yang menutupi separuh layar juga dihitung, bobot lebih kecil
        const lebar = kanan.clone().multiplyScalar(3);
        for (const t of [s.clone().add(lebar), s.clone().sub(lebar), s.clone().add(bantu.set(0, 1.4, 0))]) skor += pemeran.halangan(p, t) * 0.5;
        // buluh tepi danau (tidak termasuk penghalang biasa): garis pandang yang menyerempetnya dihindari
        const garisB = new THREE.Line3(p, s), titikB = new THREE.Vector3();
        for (const q of BULUH) {
          garisB.closestPointToPoint(bantu.set(q.x, q.h * 0.6, q.z), true, titikB);
          if (titikB.distanceTo(bantu) < 0.45 && titikB.distanceTo(s) > 1) { skor += 0.6; break; }
        }
        if (p.y < 4 && Math.hypot(p.x - DANAU.x, p.z - DANAU.z) < DANAU.r + 1.2) skor += 1.2; // kamera melayang di atas danau/buluh
        if (pemeran.didalam(p)) skor += 3; // kamera di dalam pohon atau rumah
        if ((lokasi === 'unggun' || lokasi === 'kelas') && (p.z < STUDIO.z + 1.4 || Math.abs(p.x - s.x) > 0.9)) skor += 6; // di belakang/samping set pendopo: terhalang tiang dan papan
        if (lokasi === 'podcast' && (p.z < PODCAST.z - 1.6 || Math.abs(p.x - PODCAST.x) > 4.2)) skor += 6; // di balik dinding set podcast
        if (lokasi === 'kamar' && p.z < KAMAR.z + 3.3 && (Math.abs(p.x - KAMAR.x) > 3.9 || p.z < KAMAR.z - 2.9)) skor += 6; // di balik dinding kamar
        for (const o of panggung?.penghalang() ?? []) { // properti video (pohon proyek) di antara kamera dan yang dibidik
          const garis = new THREE.Line3(p, s), dekat = garis.closestPointToPoint(bantu.set(o.x, Math.min(o.tinggi, s.y), o.z), true, new THREE.Vector3());
          if (Math.hypot(dekat.x - o.x, dekat.z - o.z) < o.r && dekat.y < o.tinggi && dekat.distanceTo(s) > 0.6) skor += 2;
        }
        for (const o of lain) { // tokoh lain berdiri di antara kamera dan yang dibidik
          const garis = new THREE.Line3(p, s), dekat = garis.closestPointToPoint(o, true, bantu);
          if (dekat.distanceTo(o) < 0.75 && dekat.distanceTo(s) > 0.8) skor += 2;
        }
      }
      // jalur kamera di antara titik-titik di atas tidak boleh menembus papan atau spanduk tipis
      for (let k = 0.0625; k < 1; k += 0.125) {
        posisiKamera(b, k, pusatAwal.clone().lerp(pusatAkhir, k), dasar + d, jarakKali, p);
        if (pemeran.didalam(p, 0.6)) skor += 1.5;
      }
      // kamera di belakang tokoh (yang terlihat punggungnya) dihindari
      for (const w of wajah) {
        posisiKamera(b, 0.6, pusatAwal.clone().lerp(pusatAkhir, 0.6), dasar + d, jarakKali, p);
        if (b.tinggi[1] < 6) skor += (1 - Math.cos(Math.atan2(p.x - w.pos.x, p.z - w.pos.z) - w.arah)) * 1.1;
      }
      if (DEBUG) console.log('sudut', a.kamera, f, d.toFixed(2), skor.toFixed(2));
      if (skor < skorTerbaik) { skorTerbaik = skor; terbaik = d; }
      if (skor < 0.35) break;
    }
    cam.skor = skorTerbaik;
    return dasar + terbaik;
  }

  // luas zona proyek di akhir tiap adegan (yang tidak menyebut proyek = sama dengan adegan sebelumnya)
  const proyekAkhir: number[] = [];
  r.adegan.forEach((a, j) => proyekAkhir.push(a.proyek ?? (j ? proyekAkhir[j - 1] : r.proyek ?? 0)));
  zonaProyek.setWarga(r.proyek ?? 0);

  scene.sutradara((t, dt, kamera, target, tokoh) => {
    if (t0 === null) { // pratinjau saat uji (npm run dev): ?dari=N mulai dari adegan ke-N
      const dari = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('dari')) || 0 : 0;
      t0 = t - (awal[Math.min(dari, awal.length - 1)] ?? 0);
    }
    let w = t - t0;
    let i = awal.findIndex((s, j) => w >= s && w < s + r.adegan[j].detik);
    if (i < 0) i = r.adegan.length - 1;
    const a = r.adegan[i], lokalAsli = w - awal[i], sisaAsli = a.detik - lokalAsli;
    // freeze-frame: waktu adegan berhenti (tokoh dan kamera membeku), lapisan tulisan tetap berjalan
    if (a.beku && a.gaya !== 'akhir' && lokalAsli >= saatBeku(a.detik)) { tBeku ??= t; t = tBeku; dt = 0; w = awal[i] + saatBeku(a.detik); } else tBeku = null;
    const lokal = w - awal[i], sisa = a.detik - lokal, p = Math.min(1, lokal / a.detik);
    // Tokoh yang menakuti melompat mendekat dan membesar: kamera kaget berhenti lebih jauh, supaya badannya tidak memenuhi layar
    const b = a.kamera === 'kaget' && (a.pemain ?? []).some(x => x.aksi === 'menakuti')
      ? { ...BIDIK.kaget, jarak: [12, 7.2] as typeof BIDIK.kaget.jarak, tinggi: [0.5, 0.3] as typeof BIDIK.kaget.tinggi } : BIDIK[a.kamera];
    const proyekAwal = i ? proyekAkhir[i - 1] : r.proyek ?? 0, pp = THREE.MathUtils.smoothstep(p, 0.15, 0.85);
    zonaProyek.setWarga(proyekAwal + (proyekAkhir[i] - proyekAwal) * pp);
    const kaget = a.gaya === 'besar' || a.aksi === 'takuti' || a.gerak === 'banting' || a.kamera === 'kaget';

    pemeran.waktuVideo(w);
    if (a.jam !== undefined) { // langit berganti pelan dari jam adegan sebelumnya
      const jamDari = jamAkhir[i - 1] ?? jam, mundur = a.jam < jamDari; // mundur = kilas balik: langsung ganti
      const jamIni = mundur ? a.jam : jamDari + (a.jam - jamDari) * THREE.MathUtils.smoothstep(p, 0, 0.75);
      if (Math.abs(jamIni - jamTerpasang) > 0.004) { jamTerpasang = jamIni; scene.setWaktu(jamIni); }
    }
    if (i !== kini) {
      kini = i;
      if (a.warga !== undefined && a.warga !== wargaKini) { wargaKini = a.warga; pasangWarga(a.warga); }
      if (a.barisan) barisAktif = a.barisan !== 'bubar';
      if (a.barisan === 'bubar') pemeran.barisan(null);
      else if (a.barisan) {
        const L = LOKASI_TABEL[a.barisan === 'lingkar' ? 'lentera' : 'barisan'];
        const pusatB = a.barisan === 'lingkar' ? L.pusat : [L.pusat[0] - Math.sin(L.depan) * 4.1, L.pusat[1] - Math.cos(L.depan) * 4.1];
        pemeran.barisan({ x: pusatB[0], z: pusatB[1], hadap: L.depan, gaya: a.barisan });
      }
      pemeran.pedagang(a.gaya === 'akhir' ? null : a.pedagang?.siapa ?? null, a.pedagang?.gerak);
      studioRekam.kuis(a.papan ?? null);
      studioRekam.dalam(a.lokasi === 'unggun' || a.lokasi === 'kelas');
      kamar?.atur(a.kamar, w);
      bingkai.isi(a.gaya === 'akhir' ? undefined : a.bingkai, w, r.adegan.slice(0, i + 1).filter(x => x.bingkai).length, r.adegan.filter(x => x.bingkai).length);
      teksEl.className = [a.gaya === 'besar' ? 'besar' : '', a.hitung || a.cap ? 'atas' : '', a.gambar && a.gaya !== 'akhir' && !beradegan ? 'ada-gambar' : ''].join(' ').trim();
      teksGerak.isi(a.gaya === 'akhir' ? '' : a.teks ?? '', a.gerak && GERAK.includes(a.gerak) ? a.gerak : 'pantul');
      stiker.isi(a.gaya === 'akhir' ? undefined : a.gambar, beradegan);
      akhirEl.hidden = a.gaya !== 'akhir';
      if (a.gaya === 'akhir') akhirGerak.isi(a.teks ?? '');
      if (!beradegan && a.aksi === 'takuti') scene.takuti();
      efekLayar.mulai(a, i === 0);
      layarHP.isi(a.gaya === 'akhir' ? undefined : a.layar);
      deretHantu.isi(a.deret === 'hantu' && a.gaya !== 'akhir');
      document.body.classList.toggle('ada-layar', layarHP.aktif());
      document.body.classList.toggle('ada-deret', a.deret === 'hantu' && a.gaya !== 'akhir');
      const adaPanel = !!a.panel?.isi?.length && a.gaya !== 'akhir';
      const fBubble = fokusDari(a);
      panelGerak.isi(adaPanel ? a.panel : undefined, a.detik, adaPanel && panelLalu, fBubble && fBubble !== 'dua' ? fBubble : 'mbah');
      panelLalu = adaPanel;
      document.body.classList.toggle('ada-panel', adaPanel);
      document.body.classList.toggle('ada-hitung', !!a.hitung);
      if (r.komentar) {
        const tampil = a.gaya === 'akhir' || (r.komentar.adegan ?? [0, 1, 2, 3]).includes(i);
        if (tampil && komenEl.hidden) komenMulai = awal[i];
        komenEl.hidden = !tampil;
        komenEl.classList.toggle('akhir', a.gaya === 'akhir');
        komenEl.querySelector('i')!.textContent = r.komentar.nama.replace(/^@/, '').charAt(0).toUpperCase();
        komenEl.querySelector('b')!.textContent = '@' + r.komentar.nama.replace(/^@/, '');
        komenEl.querySelector('p')!.textContent = r.komentar.teks;
        komenEl.querySelector('span')!.textContent = a.gaya === 'akhir' ? 'Makasih request-nya!' : 'Pertanyaan penonton';
      }
      const cepatSuara = r.tempo === 'cepat', mulaiSuara = a.suaraMulai ?? (cepatSuara ? 0.12 : 0.3);
      const lamaSuara = a.suaraLama ?? Math.max(0.8, a.detik - mulaiSuara - (cepatSuara ? 0.22 : 0.55) - (a.ucap ? a.ucap.lama ?? 1.8 : 0) - (a.beku ? 1.6 : 0));
      karaoke.isi(r.karaoke && a.gaya !== 'akhir' ? a.suara : undefined, mulaiSuara, lamaSuara, a.kunci);
      lapisKuis.isi(a.gaya === 'akhir' ? null : a);
      ucapEl.hidden = true;
      if (a.ucap) {
        ucapEl.innerHTML = '';
        const n = document.createElement('b'), isi = document.createElement('span');
        n.textContent = NAMA[a.ucap.siapa] ?? a.ucap.siapa;
        isi.textContent = `“${a.ucap.teks}”`;
        ucapEl.append(n, isi);
        ucapEl.className = a.gaya === 'besar' ? 'bawah' : '';
      }
      cam.mulaiStiker = saatKata(a, a.gambar?.kata, beradegan ? 0.45 : 0.12);
      foto.isi(a.gaya === 'akhir' ? undefined : a.foto, saatKata(a, a.foto?.kata, Math.min(a.detik * 0.4, 1.6)));
      if (a.gambar) sisiStiker = a.gambar.posisi === 'kiri' ? -1 : a.gambar.posisi === 'kanan' ? 1 : -sisiStiker;
      if (panggung) {
        if (a.lokasi) lokasi = a.lokasi;
        panggung.adegan(lokasi, a.gaya === 'akhir' ? [] : a.pemain ?? [], null, siang, a.keramat);
        if (b) {
          // sudut dasar: dari depan panggung, condong ke arah hadap tokoh yang dibidik
          const L = LOKASI_TABEL[lokasi];
          const f = fokusDari(a);
          let dasar = L?.depan ?? 0.4;
          if (f && f !== 'dua') { const ak = panggung.aktor(f); if (ak.tampil && !panggung.rebahan(f)) dasar = ak.hadap; }
          if (f === 'dua') { // tegak lurus garis antara dua tokoh, di sisi depan panggung
            const [x, y] = (a.pemain ?? []).map(q => panggung.lintasan(q.siapa)[1]);
            const tegak = Math.atan2(y.x - x.x, y.z - x.z) + Math.PI / 2;
            dasar = Math.cos(tegak - (L?.depan ?? 0)) >= 0 ? tegak : tegak + Math.PI;
          }
          if (a.kamera === 'ikut' && f && f !== 'dua') { // dari samping arah jalan
            const [x, y] = panggung.lintasan(f);
            if (x.distanceTo(y) > 0.5) {
              const arah = Math.atan2(y.x - x.x, y.z - x.z), kiri = arah + Math.PI / 2;
              dasar = Math.cos(kiri - (L?.depan ?? 0)) >= 0 ? kiri : kiri - Math.PI;
            }
          }
          const jarakKali = f === 'dua' ? Math.max(1, (() => { const [x, y] = (a.pemain ?? []).map(q => panggung.lintasan(q.siapa)[1]); return (x.distanceTo(y) * 0.88 + 2.4) / 0.47 / 8; })()) : 1; // layar tegak sempit: jarak menurut lebar
          cam.depan = pilihSudut(a, b, dasar, jarakKali);
          cam.putar = jarakKali;
          cam.diam = null;
          if (cam.skor > (a.kamera === 'ikut' ? 2.5 : 4) && b.tinggi[0] < 6 && f && f !== 'dua') {
            // jalurnya melewati pohon/rumah: kamera berdiri di depan titik awal dan menoleh mengikuti tokoh
            const awalT = panggung.lintasan(f)[0].clone(), ujung = panggung.lintasan(f)[1];
            const tengah = awalT.clone().lerp(ujung, a.kamera === 'ikut' ? 0.35 : 0.7), radius = a.kamera === 'ikut' ? 6.5 : THREE.MathUtils.clamp(b.jarak[1], 6, 9);
            let terbaik: THREE.Vector3 | null = null, skorT = Infinity;
            for (let i = 0; i < 16; i++) {
              const az = (i / 16) * Math.PI * 2, c = new THREE.Vector3(tengah.x + Math.sin(az) * radius, 2.2, tengah.z + Math.cos(az) * radius);
              let sk = pemeran.didalam(c) ? 9 : 0;
              if (Math.hypot(c.x - DANAU.x, c.z - DANAU.z) < DANAU.r + 1.6) sk += 4; // di danau atau di antara buluh
              for (const k of [0, 0.3, 0.6, 0.9]) sk += pemeran.halangan(c, awalT.clone().lerp(ujung, k).setY(1.1));
              sk += (1 - Math.cos(az - (LOKASI_TABEL[lokasi]?.depan ?? 0))) * 0.3;
              if (sk < skorT) { skorT = sk; terbaik = c; }
            }
            if (terbaik && skorT < cam.skor / 3) cam.diam = terbaik;
            if (DEBUG) console.log('kamera diam', skorT.toFixed(2));
          }
          // tokoh menghadap kamera (sedikit menyerong ke lawan bicara)
          const posAwal = posisiKamera(b, 0, titikBidik(a, b, bidikTitik), cam.depan, jarakKali, new THREE.Vector3());
          panggung.adegan(lokasi, a.gaya === 'akhir' ? [] : a.pemain ?? [], posAwal, siang, a.keramat);
        }
      }
      cam.geser = a.gambar && beradegan ? -sisiStiker : 0;
      cam.sudahPotong = false;
    }
    if (a.ucap?.jeda !== undefined || a.ucap) {
      const jeda = a.ucap?.jeda ?? 0.5;
      const tampak = batas((lokal - jeda) / 0.25) * batas(sisa / 0.2);
      ucapEl.hidden = !a.ucap || tampak <= 0;
      ucapEl.style.opacity = tampak.toFixed(3);
      ucapEl.style.transform = `scale(${(0.9 + 0.1 * keluarHalus(batas((lokal - jeda) / 0.3))).toFixed(3)})`;
    }

    // Tokoh beradegan (mulut bergerak saat suaranya terdengar)
    let siapaBicara: Siapa | null = null;
    if (panggung) {
      const bicara: Partial<Record<Siapa, number>> = {};
      if (a.suara && a.gaya !== 'akhir') bicara.mbah = lokal > 0.3 && sisa > 0.55 ? 0.8 : 0;
      if (a.ucap?.lama) { // tokoh yang bersuara: mulut bergerak selama suaranya terdengar
        const j = a.ucap.jeda ?? 0;
        if (lokal > j && lokal < j + a.ucap.lama) bicara[a.ucap.siapa] = 0.85;
        if (a.suara && lokal >= j) bicara.mbah = 0;
      }
      else if (a.ucap) { const j = a.ucap.jeda ?? 0.5; if (lokal > j && lokal < j + 1.8) bicara[a.ucap.siapa] = 1; }
      panggung.gerak(t, lokal, a.detik, kamera.position, bicara);
      siapaBicara = (Object.entries(bicara) as [Siapa, number][]).find(([, v]) => v > 0)?.[0] ?? null;
      podcast?.gerak(w);
      kamar?.gerak(w, (['ocong', 'mbah', 'bono'] as Siapa[]).map(x => panggung.dada(x)).find(Boolean) ?? null);
    }

    // Teks
    if (a.gaya === 'akhir') {
      akhirEl.style.opacity = String(batas(lokal / 0.5));
      akhirGerak.gerak(lokal, 99, t, 0.35);
      const q = batas((lokal - 1.4) / 0.4);
      akhirAkun.style.opacity = String(batas(q * 3));
      akhirAkun.style.transform = `scale(${((q <= 0 ? 0 : pantul(q)) * (1 + (q >= 1 ? Math.sin(t * 6) * 0.05 : 0))).toFixed(4)})`;
    } else {
      teksGerak.gerak(lokal, sisa, t);
      // Teks besar sedikit bergetar dengan bayangan merah-biru seperti siaran rusak
      if (a.gaya === 'besar') {
        const g = (lokal < 0.6 ? 1 : 0.25) * (Math.random() < 0.7 ? 1 : 3);
        const x = (Math.random() * 2 - 1) * 3 * g, y = (Math.random() * 2 - 1) * 2 * g;
        teksEl.style.setProperty('--gx', `${x.toFixed(1)}px`);
        teksEl.style.setProperty('--gy', `${y.toFixed(1)}px`);
      }
    }

    // Pergantian adegan: kilat (adegan kaget) atau kabur sekejap, lalu kamera "menyentak" masuk
    const awalAdegan = batas(lokal / 0.4);
    kilat.style.opacity = kaget ? String(((1 - batas(lokal / 0.18)) * 0.55).toFixed(3)) : '0';
    kamera.fov = 45 + (1 - keluarHalus(awalAdegan)) * (kaget ? 14 : beradegan ? 3 : 7);
    if (a.kamera === 'kaget') kamera.fov = 45 + (1 - keluarHalus(batas(lokal / 0.25))) * 22;
    // punch-in: saat kata kunci diucapkan kamera "menghentak" mendekat sebentar (tidak di panel: tokoh ada di bubble)
    if (r.karaoke && !panelGerak.aktif()) for (const s of karaoke.kunciSaat) {
      const e = lokal - s;
      if (e >= 0) kamera.fov *= 1 - 0.17 * (e < 0.75 ? 1 : Math.exp(-(e - 0.75) * 6));
    }
    // bingkai penjelasan menutup bagian atas layar: gambar 3D digeser turun supaya tokoh tetap terlihat di bawahnya
    bingkai.gerak(w);
    const turun = bingkai.turun(w);
    // (digeser utuh lewat CSS, bukan lewat proyeksi kamera: proyeksi miring membuat tokoh tampak lonjong)
    petaEl.style.translate = turun > 0.001 ? `0 ${(turun * 34).toFixed(2)}%` : ''; // properti terpisah dari transform efek zoom
    kamera.updateProjectionMatrix();

    // Penanda "Mbah Kunci bercerita" saat ada narasi, berdenyut pelan
    const bicaraNarator = a.suara && a.gaya !== 'akhir' && !r.karaoke ? batas(lokal / 0.3) * batas(sisa / 0.3) : 0;
    if (r.karaoke && lokasi === 'podcast' && a.gaya !== 'akhir' && siapaBicara) { // label podcast: siapa yang bicara + gelombang suara
      const nama = (NAMA[siapaBicara] ?? siapaBicara).toUpperCase();
      if (narator.dataset.siapa !== nama) { narator.dataset.siapa = nama; narator.innerHTML = `🎙️ ${nama}<span class="gel">${'<i></i>'.repeat(6)}</span>`; }
      narator.className = 'podcast';
      narator.querySelectorAll<HTMLElement>('.gel i').forEach((g, k) => { g.style.height = `${(4 + Math.abs(Math.sin(t * (9 + k * 2.3) + k)) * 12).toFixed(1)}px`; });
      narator.style.opacity = '1'; narator.style.transform = '';
    } else {
      if (narator.dataset.siapa) { delete narator.dataset.siapa; narator.className = ''; narator.textContent = '🎙️ Mbah Kunci bercerita'; }
      narator.style.opacity = bicaraNarator.toFixed(3);
      narator.style.transform = `scale(${(1 + Math.sin(t * 9) * 0.03 * bicaraNarator).toFixed(4)})`;
    }

    // Timelapse saat arwah tukang membangun: lencana "dipercepat", jarum jam berputar kencang, warna sedikit berkedip seperti video dipercepat
    const cepat = (a.pemain ?? []).some(q => q.siapa === 'tukang' && q.aksi === 'bangun') && !siang ? batas((lokal - 0.15) / 0.3) * batas(sisa / 0.25) : 0;
    timelapse.style.opacity = cepat.toFixed(3);
    if (cepat > 0) {
      const kali = Math.min(16, 2 + Math.floor(lokal * 6)) ; // angka kecepatan naik: x2 → x16
      timelapse.querySelector('b')!.textContent = `⏩ x${kali}`;
      jarumJam.setAttribute('transform', `rotate(${(lokal * 1440) % 360} 20 20)`);
      jarumPendek.setAttribute('transform', `rotate(${(lokal * 120) % 360} 20 20)`);
    }
    const filterBeku = lapisKuis.gerak(lokalAsli, sisaAsli, t);
    efekLayar.gerak(lokal, sisa, t, [cepat > 0.5 ? `brightness(${(1 + Math.max(0, Math.sin(t * 40)) * 0.12).toFixed(3)}) saturate(1.15)` : '', filterBeku].filter(Boolean).join(' '));
    if (!komenEl.hidden) { // kartu komentar meletup masuk lalu sedikit mengambang
      const k = Math.min(1, Math.max(0, (w - komenMulai) / 0.4));
      const pantul = k < 1 ? 1.08 - 0.08 * Math.cos(k * Math.PI * 2.5) * (1 - k) : 1;
      komenEl.style.opacity = String(Math.min(1, k * 2));
      komenEl.style.transform = `translateY(${(1 - k) * -40 + Math.sin(w * 2) * 2}px) scale(${(0.6 + 0.4 * k) * pantul})`;
    }
    karaoke.gerak(lokal, sisa, (!!a.teks && a.gaya !== 'besar') || !ucapEl.hidden || !!a.hitung || (!!a.cap && !!a.teks) || tBeku !== null || (a.transisi === 'mundur' && lokal < 1.5));
    layarHP.gerak(lokal, sisa, a.detik);
    deretHantu.gerak(lokal, sisa, a.detik);

    // Bintik film bergeser tiap gambar
    bintik.style.backgroundPosition = `${Math.floor(Math.random() * 200)}px ${Math.floor(Math.random() * 200)}px`;

    if (b && panggung) {
      // Kamera film: bergerak mulus sepanjang adegan, mengikuti tokoh yang bergerak
      const k = a.kamera === 'kaget' ? keluarHalus(batas(lokal / 0.22)) : a.kamera === 'dorong' || a.kamera === 'tarik' ? halus(p) : halus(p) * 0.85 + p * 0.15;
      titikBidik(a, b, bidikTitik);
      posisiKamera(b, k, bidikTitik, cam.depan, cam.putar, kamPos);
      if (cam.diam) kamPos.copy(cam.diam);
      // Bingkai tegak: tokoh di bagian atas (teks di bawah), dan bergeser ke samping bila ada stiker
      const jarak = kamPos.distanceTo(bidikTitik), tinggiLayar = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2)) * jarak;
      const lihat = bantu.copy(bidikTitik).addScaledVector(ATAS, -tinggiLayar * (b.naik ?? 0.3));
      if (cam.geser) {
        const kanan = new THREE.Vector3().subVectors(bidikTitik, kamPos).cross(ATAS).normalize();
        const muncul = batas((lokal - cam.mulaiStiker + 0.3) / 0.6);
        lihat.addScaledVector(kanan, -cam.geser * tinggiLayar * kamera.aspect * 0.32 * halus(muncul));
      }
      if (!cam.sudahPotong) { cam.pos.copy(kamPos); cam.lihat.copy(lihat); cam.sudahPotong = true; }
      else {
        const lunak = 1 - Math.exp(-dt * (a.kamera === 'kaget' ? 30 : 7));
        cam.pos.lerp(kamPos, lunak);
        cam.lihat.lerp(lihat, lunak);
      }
      const kuat = 0.02 * jarak / 6 + (kaget ? 0.22 * Math.exp(-lokal * 3) : 0);
      const cepat = kaget && lokal < 1 ? 9 : 0.8;
      getar.set(goyang(t * cepat, 1), goyang(t * cepat, 2), goyang(t * cepat, 3)).multiplyScalar(kuat);
      kamera.position.copy(cam.pos).add(getar);
      target.copy(cam.lihat).addScaledVector(getar, 0.4);
      // Arwah warga yang lewat terlalu dekat ke tokoh atau ke garis pandang kamera disembunyikan
      const garis = new THREE.Line3(cam.pos, bidikTitik), titik = new THREE.Vector3();
      for (const o of pemeran.warga()) {
        garis.closestPointToPoint(o.position, true, titik);
        // barisan arwah memang sengaja di depan kamera: hanya yang menempel ke kamera yang disembunyikan
        o.visible = barisAktif ? o.position.distanceTo(cam.pos) > 2.5 : titik.distanceTo(o.position) > 1.6 && o.position.distanceTo(bidikTitik) > 2.6;
      }
    } else {
      const s = SOROT[a.kamera] ?? SOROT.desa, k = halus(p);
      const pusat = s.pusat(tokoh);
      const sudut = THREE.MathUtils.lerp(s.sudut[0], s.sudut[1], k);
      const jarak = THREE.MathUtils.lerp(s.jarak[0], s.jarak[1], k);
      const tinggi = THREE.MathUtils.lerp(s.tinggi[0], s.tinggi[1], k);
      kamPos.set(pusat.x + Math.sin(sudut) * jarak, pusat.y + tinggi, pusat.z + Math.cos(sudut) * jarak);
      // Kamera tangan: goyang kecil terus-menerus, guncangan keras saat kaget
      const kuat = 0.035 * jarak / 8 + (kaget ? 0.32 * Math.exp(-lokal * 2.6) : 0);
      const cepat = kaget && lokal < 1 ? 9 : 1;
      getar.set(goyang(t * cepat, 1), goyang(t * cepat, 2), goyang(t * cepat, 3)).multiplyScalar(kuat);
      kamera.position.copy(kamPos).add(getar);
      target.copy(pusat).addScaledVector(getar, 0.5);
      if (beradegan) for (const o of pemeran.warga()) o.visible = true;
    }

    // Stiker dan foto (sesudah kamera diatur, supaya letaknya pas dengan tokoh di layar)
    if (a.gaya !== 'akhir') {
      kamera.updateMatrixWorld();
      let tuju: { x: number; y: number } | null = null, jangkar: { x: number; y: number } | null = null;
      const f = panggung ? fokusDari(a) : null;
      const pusatTokoh = panggung && f && f !== 'dua' ? keLayar(panggung.kepala(f, new THREE.Vector3()), kamera) : null;
      if (beradegan && a.gambar) {
        const W = innerWidth, H = innerHeight;
        const tempel = a.gambar.tempel && panggung?.tampil(a.gambar.tempel) ? a.gambar.tempel : null;
        if (tempel) {
          jangkar = keLayar(panggung!.kepala(tempel, new THREE.Vector3()), kamera);
        }
        const acuan = jangkar ?? pusatTokoh;
        const sisi = acuan ? (acuan.x < W / 2 ? 1 : -1) : sisiStiker;
        const x = acuan ? acuan.x + sisi * W * 0.33 : W / 2 + sisi * W * 0.25;
        const y = acuan ? acuan.y - H * 0.06 : H * 0.24;
        tuju = { x: THREE.MathUtils.clamp(x, W * 0.2, W * 0.8), y: THREE.MathUtils.clamp(y, H * 0.17, H * 0.47) };
      }
      stiker.gerak(lokal - cam.mulaiStiker, sisa, t, tuju, jangkar);
      foto.gerak(lokal, sisa, pemeran, pusatTokoh);
    } else foto.gerak(0, 0, pemeran, null);

    // Panel ilustrasi 2D: gambar 3D mengecil dan dipotong bulat menjadi bubble di pojok kiri bawah panel
    const ciut = panelGerak.ciut(lokal);
    panelGerak.gerak(lokal, sisa, t, !!siapaBicara);
    if (ciut > 0) {
      const W = innerWidth, H = innerHeight, B = bubbleTempat(W, H);
      const f = panggung ? fokusDari(a) : null;
      kamera.updateMatrixWorld();
      const wajah = (panggung ? keLayar(panggung.kepala(f && f !== 'dua' ? f : 'mbah', new THREE.Vector3()), kamera) : null) ?? { x: W / 2, y: H * 0.4 };
      wajah.y += H * 0.03; // sedikit di bawah kepala: wajah dan bahu
      const s = 1 - 0.5 * ciut, rLokal = THREE.MathUtils.lerp(Math.hypot(W, H), B.r / 0.5, ciut);
      petaEl.style.transformOrigin = `${wajah.x.toFixed(1)}px ${wajah.y.toFixed(1)}px`;
      petaEl.style.scale = s.toFixed(4);
      petaEl.style.translate = `${((B.x - wajah.x) * ciut).toFixed(1)}px ${((B.y - wajah.y) * ciut).toFixed(1)}px`;
      petaEl.style.clipPath = `circle(${rLokal.toFixed(1)}px at ${wajah.x.toFixed(1)}px ${wajah.y.toFixed(1)}px)`;
      bubbleAktif = true;
    } else if (bubbleAktif) { petaEl.style.transformOrigin = petaEl.style.scale = petaEl.style.clipPath = ''; if (!a.bingkai) petaEl.style.translate = ''; bubbleAktif = false; }
  });
  return total;
}
const LOKASI_TABEL = LOKASI as Record<string, { pusat: readonly [number, number]; depan: number }>;

declare global {
  interface Window {
    rekam: (r: Rencana) => number; siapRekam?: boolean;
    /** tangkapan layar web dari rekam.mjs (data URL per halaman) */
    pasangLayar: (g: Partial<Record<Layar, string>>) => void;
    /** tampilkan/sembunyikan lapisan sampul untuk dipotret */
    sampul: (aktif: boolean) => void;
  }
}
window.rekam = mulai;
window.pasangLayar = g => { layarHP.gambar = g; };
window.sampul = aktif => {
  const r = rencanaKini;
  if (!aktif || !r) return pasangSampul(null);
  const dariJudul = r.judul.replace(/[^\p{L}\p{N} !?]/gu, '').trim().toUpperCase().split(/\s+/).slice(0, 5);
  const teks = r.sampul?.teks?.trim() || (dariJudul.length > 2 ? `${dariJudul.slice(0, Math.ceil(dariJudul.length / 2)).join(' ')}\n${dariJudul.slice(Math.ceil(dariJudul.length / 2)).join(' ')}` : dariJudul.join(' '));
  pasangSampul({ teks, emoji: r.sampul?.emoji ?? '👻', day: desa.day });
  if (r.akun) (document.querySelector('.sampul-day') as HTMLElement).hidden = true; // channel lain: tanpa DAY desa
};
// Huruf harus sudah termuat sebelum gambar pertama dipotret
Promise.all([document.fonts.load('48px "Luckiest Guy"'), document.fonts.load('700 30px "Fredoka"')])
  .catch(() => {})
  .then(() => { window.siapRekam = true; });

// Pratinjau di browser biasa: /rekam.html?video=001-asal-usul
const nama = new URLSearchParams(location.search).get('video');
if (nama && /^[\w-]+$/.test(nama)) {
  fetch(`/rekam/rencana/${nama}.json`).then(r => r.json()).then((r: Rencana) => mulai(r)).catch(() => {});
}
