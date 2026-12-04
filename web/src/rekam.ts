// Mode rekam: desa 3D tanpa tombol, kamera dan teks diatur oleh rencana video.
// Dipakai oleh perekam otomatis (rekam/rekam.mjs): waktu di halaman dijalankan per gambar, jadi hasilnya mulus
// walau komputernya lambat. Bisa juga dibuka biasa di browser untuk pratinjau: /rekam.html?video=nama-berkas
import './style.css';
import '@fontsource/luckiest-guy/400.css';
import '@fontsource/fredoka/700.css';
import './rekam.css';
import * as THREE from 'three';
import desaJson from './data/desa.json';
import { createScene, type Tokoh } from './scene';
import type { Desa } from './types';
import type { Penghuni } from './penghuni';
import { HANTU, type HantuId } from './hantu';
import { acaraKini } from './acara';

export interface Adegan {
  /** lama adegan dalam detik */
  detik: number;
  /** nama sorotan kamera, lihat SOROT */
  kamera: string;
  /** teks besar di layar; baris baru dengan \n */
  teks?: string;
  /** 'besar' = teks kuning di tengah (untuk hook), 'akhir' = layar penutup dengan nama akun */
  gaya?: 'biasa' | 'besar' | 'akhir';
  /** gelembung ucapan tokoh: 'ocong' atau 'mbah' */
  ucap?: { siapa: 'ocong' | 'mbah'; teks: string; jeda?: number };
  /** narasi suara Mbah Kunci untuk adegan ini (ditulis seperti diucapkan: angka dan singkatan dieja) */
  suara?: string;
  /** kejadian di desa: 'takuti' = Pak Bono ditakuti (siang saja) */
  aksi?: 'takuti';
}

export interface Rencana {
  judul: string;
  /** jam WIB desimal di desa, misalnya 12.5 atau 21 */
  jam: number;
  /** jumlah arwah warga (tanpa nama asli) yang berkeliaran */
  warga?: number;
  adegan: Adegan[];
  caption?: string;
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
const desa = desaJson as Desa;
const scene = createScene(document.getElementById('map')!, desa.spots);
const peta = document.getElementById('map')!;
const teksEl = document.getElementById('rekam-teks')!;
const akhirEl = document.getElementById('rekam-akhir')!;
const akhirTeks = document.getElementById('rekam-akhir-teks')!;
const akhirAkun = document.getElementById('rekam-akhir-akun')!;
const kilat = document.getElementById('rekam-kilat')!;
const bintik = document.getElementById('rekam-bintik')!;
const narator = document.getElementById('rekam-narator')!;

/**
 * Teks yang muncul kata demi kata sambil memantul. Kata di antara *bintang* atau yang ditulis HURUF BESAR
 * diberi warna sorot dan bergoyang pelan.
 */
class TeksGerak {
  private kata: { el: HTMLElement; putar: number; sorot: boolean }[] = [];
  private wadah: HTMLElement;
  constructor(wadah: HTMLElement) { this.wadah = wadah; }
  isi(teks: string) {
    this.wadah.replaceChildren();
    this.kata = [];
    teks.split('\n').forEach((baris, b) => {
      if (b) this.wadah.append(document.createElement('br'));
      for (const k of baris.split(' ').filter(Boolean)) {
        const bersih = k.replace(/\*/g, '');
        const huruf = bersih.replace(/[^A-Za-z]/g, '');
        const sorot = /^\*.*\*[.,!?…]*$/.test(k) || (huruf.length >= 3 && huruf === huruf.toUpperCase());
        const el = document.createElement('span');
        el.className = sorot ? 'kata sorot' : 'kata';
        el.textContent = bersih;
        this.wadah.append(el, ' ');
        this.kata.push({ el, putar: (Math.random() * 2 - 1) * 9, sorot });
      }
    });
  }
  /** lokal = detik sejak adegan mulai, sisa = detik sampai adegan habis */
  gerak(lokal: number, sisa: number, t: number, mulai = 0.08) {
    const n = this.kata.length, jeda = Math.min(0.11, 0.9 / Math.max(1, n));
    this.kata.forEach((k, i) => {
      const q = batas((lokal - mulai - i * jeda) / 0.34);
      const skala = q <= 0 ? 0 : 0.25 + 0.75 * pantul(q);
      const naik = (1 - keluarHalus(q)) * 26;
      let putar = k.putar * (1 - keluarHalus(q));
      let besar = 1;
      if (k.sorot && q >= 1) { putar += Math.sin(t * 5 + i) * 2.5; besar = 1 + Math.sin(t * 6 + i) * 0.04; }
      k.el.style.opacity = String(batas(q * 3));
      k.el.style.transform = `translateY(${naik.toFixed(1)}px) rotate(${putar.toFixed(2)}deg) scale(${(skala * besar).toFixed(4)})`;
    });
    // Keluar: seluruh teks mengecil dan memudar di 0,22 detik terakhir
    const habis = batas(sisa / 0.22);
    this.wadah.style.opacity = String(habis);
    this.wadah.style.filter = habis < 1 ? `blur(${((1 - habis) * 6).toFixed(1)}px)` : '';
  }
}
const teksGerak = new TeksGerak(teksEl);
const akhirGerak = new TeksGerak(akhirTeks);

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

/** Mulai memutar rencana; mengembalikan lama video dalam detik. */
function mulai(r: Rencana): number {
  const jam = ((r.jam % 24) + 24) % 24;
  scene.setAcara(acaraKini(jam));
  scene.setWaktu(jam);
  pasangWarga(r.warga ?? 6);
  const awal: number[] = [];
  let total = 0;
  for (const a of r.adegan) { awal.push(total); total += a.detik; }
  let t0: number | null = null, kini = -1;
  const kamPos = new THREE.Vector3(), getar = new THREE.Vector3();

  scene.sutradara((t, dt, kamera, target, tokoh) => {
    if (t0 === null) t0 = t;
    const w = t - t0;
    let i = awal.findIndex((s, j) => w >= s && w < s + r.adegan[j].detik);
    if (i < 0) i = r.adegan.length - 1;
    const a = r.adegan[i], lokal = w - awal[i], sisa = a.detik - lokal, p = Math.min(1, lokal / a.detik);
    const kaget = a.gaya === 'besar' || a.aksi === 'takuti';

    if (i !== kini) {
      kini = i;
      teksEl.className = a.gaya === 'besar' ? 'besar' : '';
      teksGerak.isi(a.gaya === 'akhir' ? '' : a.teks ?? '');
      akhirEl.hidden = a.gaya !== 'akhir';
      if (a.gaya === 'akhir') akhirGerak.isi(a.teks ?? '');
      if (a.aksi === 'takuti') scene.takuti();
      if (a.ucap && !a.ucap.jeda) scene.ucap(a.ucap.siapa, a.ucap.teks);
    }
    if (a.ucap?.jeda && lokal >= a.ucap.jeda && lokal - dt < a.ucap.jeda) scene.ucap(a.ucap.siapa, a.ucap.teks);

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
    const kabur = i > 0 ? (1 - batas(lokal / 0.2)) * 7 : 0;
    peta.style.filter = kabur > 0.05 ? `blur(${kabur.toFixed(1)}px)` : '';
    kamera.fov = 45 + (1 - keluarHalus(awalAdegan)) * (kaget ? 14 : 7);
    kamera.updateProjectionMatrix();

    // Penanda "Mbah Kunci bercerita" saat ada narasi, berdenyut pelan
    const bicara = a.suara && a.gaya !== 'akhir' ? batas(lokal / 0.3) * batas(sisa / 0.3) : 0;
    narator.style.opacity = bicara.toFixed(3);
    narator.style.transform = `scale(${(1 + Math.sin(t * 9) * 0.03 * bicara).toFixed(4)})`;

    // Bintik film bergeser tiap gambar
    bintik.style.backgroundPosition = `${Math.floor(Math.random() * 200)}px ${Math.floor(Math.random() * 200)}px`;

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
  });
  return total;
}

declare global {
  interface Window { rekam: (r: Rencana) => number; siapRekam?: boolean }
}
window.rekam = mulai;
// Huruf harus sudah termuat sebelum gambar pertama dipotret
Promise.all([document.fonts.load('48px "Luckiest Guy"'), document.fonts.load('700 30px "Fredoka"')])
  .catch(() => {})
  .then(() => { window.siapRekam = true; });

// Pratinjau di browser biasa: /rekam.html?video=001-asal-usul
const nama = new URLSearchParams(location.search).get('video');
if (nama && /^[\w-]+$/.test(nama)) {
  fetch(`/rekam/rencana/${nama}.json`).then(r => r.json()).then((r: Rencana) => mulai(r)).catch(() => {});
}
