// Gambar Kartu Arwah ukuran Story Instagram (1080x1920), dibuat di HP pengunjung (tanpa server).
// Dimuat hanya saat tombol "Bagikan ke Story" ditekan, supaya halaman utama tetap ringan.
// Username Instagram sengaja TIDAK ditaruh di gambar: yang tampil hanya nama arwah, nomor, wujud, blok, dan poin.
import '@fontsource/luckiest-guy/400.css';
import '@fontsource/fredoka/700.css';
import * as THREE from 'three';
import type { KartuArwah } from './types';
import { HANTU, hantuById, levelOf, type HantuId } from './hantu';
import { buatHantu } from './hantu3d';
import { buatArwah } from './arwah';

const L = 1080, T = 1920;
const JUDUL = '"Luckiest Guy", "Fredoka", sans-serif', HURUF = '"Fredoka", system-ui, sans-serif';

export interface DataStory { kartu: KartuArwah; blok: string; akun: string; web: string }

/** Potret 3D wujud hantu (latar transparan), lebih besar dari foto kartu biasa. */
function potret(id: HantuId | 'arwah1' | 'arwah2', px: number): HTMLCanvasElement | null {
  try {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(px, px, false);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(1.2, 1.85, 5.6);
    camera.lookAt(0, 1.3, 0);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xb4cdf0, 0x2a3a30, 2));
    const depan = new THREE.DirectionalLight(0xfff0dc, 2.1);
    depan.position.set(2.5, 4, 5);
    const bulan = new THREE.DirectionalLight(0x8fc0ff, 3);
    bulan.position.set(-3, 4, -4);
    const model = id === 'arwah1' || id === 'arwah2' ? buatArwah({ level: id === 'arwah2' ? 2 : 1 }) : buatHantu(id);
    model.animate(0.5);
    scene.add(depan, bulan, model.group);
    renderer.render(scene, camera);
    const c = document.createElement('canvas');
    c.width = c.height = px;
    c.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
    model.group.traverse(o => {
      const x = o as THREE.Mesh;
      if (x.isMesh) { x.geometry.dispose(); (x.material as THREE.Material).dispose(); }
    });
    renderer.dispose();
    renderer.forceContextLoss();
    return c;
  } catch {
    return null;
  }
}

/** Angka acak yang sama untuk nomor kartu yang sama, supaya bintang dan kabutnya tidak berubah tiap dibuat. */
function acakTetap(benih: string) {
  let h = 2166136261;
  for (const c of benih) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
}

function teksTepi(g: CanvasRenderingContext2D, teks: string, x: number, y: number, isi: string, tepi = '#140b1f', tebal = 16) {
  g.lineJoin = 'round';
  g.lineWidth = tebal;
  g.strokeStyle = tepi;
  g.strokeText(teks, x, y);
  g.fillStyle = isi;
  g.fillText(teks, x, y);
}

/** Perkecil huruf sampai teks muat di lebar tertentu. */
function pasUkuran(g: CanvasRenderingContext2D, teks: string, maks: number, besar: number, keluarga: string) {
  let u = besar;
  do { g.font = `${keluarga.startsWith('"Fredoka') ? '700 ' : ''}${u}px ${keluarga}`; u -= 2; } while (g.measureText(teks).width > maks && u > 20);
}

function kotak(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

export async function buatGambarStory(d: DataStory): Promise<Blob> {
  await Promise.all([document.fonts.load(`80px ${JUDUL}`), document.fonts.load(`700 40px ${HURUF}`)]).catch(() => {});
  const k = d.kartu, lv = levelOf(k), wujud = hantuById(k.wujud);
  const warna = wujud?.warna ?? '#7affd0';
  const c = document.createElement('canvas');
  c.width = L; c.height = T;
  const g = c.getContext('2d')!;
  const acak = acakTetap(k.nomor);

  // Langit malam
  const langit = g.createLinearGradient(0, 0, 0, T);
  langit.addColorStop(0, '#071019'); langit.addColorStop(0.45, '#13233a'); langit.addColorStop(1, '#1d0f2e');
  g.fillStyle = langit; g.fillRect(0, 0, L, T);
  for (let i = 0; i < 90; i++) {
    g.globalAlpha = 0.25 + acak() * 0.6;
    g.fillStyle = '#e8f4ff';
    g.beginPath(); g.arc(acak() * L, acak() * T * 0.55, 1 + acak() * 2.6, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  // Bulan dengan cahaya
  const cahaya = g.createRadialGradient(820, 300, 60, 820, 300, 360);
  cahaya.addColorStop(0, 'rgba(246,227,166,0.45)'); cahaya.addColorStop(1, 'rgba(246,227,166,0)');
  g.fillStyle = cahaya; g.fillRect(400, 0, 680, 700);
  g.fillStyle = '#f6e3a6'; g.beginPath(); g.arc(820, 300, 120, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(200,180,120,0.35)';
  [[780, 270, 22], [860, 330, 16], [835, 250, 10]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });

  // Siluet bukit, pohon, dan rumah desa
  g.fillStyle = '#0d1a1f';
  g.beginPath(); g.moveTo(0, 1250);
  for (let x = 0; x <= L; x += 60) g.lineTo(x, 1200 + Math.sin(x / 170) * 50 + Math.sin(x / 61) * 14);
  g.lineTo(L, T); g.lineTo(0, T); g.fill();
  g.fillStyle = '#081217';
  for (let i = 0; i < 9; i++) {
    const x = i * 135 + acak() * 50, h = 180 + acak() * 160, b = 1260 + acak() * 40;
    g.beginPath(); g.moveTo(x, b - h); g.lineTo(x - 55, b); g.lineTo(x + 55, b); g.fill();
  }
  g.fillRect(0, 1290, L, T - 1290);
  // Kabut tipis di bawah
  const kabut = g.createLinearGradient(0, 1150, 0, 1500);
  kabut.addColorStop(0, 'rgba(160,220,200,0)'); kabut.addColorStop(0.5, 'rgba(160,220,200,0.16)'); kabut.addColorStop(1, 'rgba(160,220,200,0)');
  g.fillStyle = kabut; g.fillRect(0, 1150, L, 350);

  // Judul (di bawah area profil Story Instagram)
  g.textAlign = 'center';
  g.font = `700 46px ${HURUF}`;
  teksTepi(g, 'AKU RESMI JADI WARGA', L / 2, 290, '#ffffff', '#140b1f', 12);
  g.font = `128px ${JUDUL}`;
  teksTepi(g, 'DESA ANGKER', L / 2, 430, '#ffe066', '#1a0a14', 26);

  // Potret wujud hantu dengan lingkaran warna
  const lingkar = g.createRadialGradient(L / 2, 760, 40, L / 2, 760, 330);
  lingkar.addColorStop(0, `${warna}66`); lingkar.addColorStop(1, `${warna}00`);
  g.fillStyle = lingkar; g.fillRect(0, 420, L, 680);
  const foto = potret((k.wujud as HantuId) ?? (lv.nomor >= 2 ? 'arwah2' : 'arwah1'), 640);
  if (foto) g.drawImage(foto, L / 2 - 320, 450, 640, 640);
  else { g.font = '300px serif'; g.fillText('👻', L / 2, 900); }

  // Kartu identitas
  const kx = 90, ky = 1060, kw = L - 180, kh = 420;
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 40; g.shadowOffsetY = 16;
  kotak(g, kx, ky, kw, kh, 34); g.fillStyle = '#1c1430'; g.fill();
  g.restore();
  kotak(g, kx, ky, kw, kh, 34); g.lineWidth = 8; g.strokeStyle = warna; g.stroke();
  kotak(g, kx, ky, kw, 78, 34); g.fillStyle = warna; g.fill();
  g.fillRect(kx, ky + 44, kw, 34);
  g.textAlign = 'left'; g.font = `700 32px ${HURUF}`; g.fillStyle = '#140b1f';
  g.fillText('KARTU ARWAH', kx + 36, ky + 52);
  g.textAlign = 'right'; g.fillText(`No. ${k.nomor}`, kx + kw - 36, ky + 52);

  g.textAlign = 'center';
  // Nama arwah: satu baris kalau muat, kalau terlalu panjang dibagi dua baris
  g.font = `84px ${JUDUL}`;
  const nama = k.namaArwah.trim();
  let baris = [nama];
  if (g.measureText(nama).width > kw - 80 && nama.includes(' ')) {
    const kata = nama.split(/\s+/);
    let terbaik = 1, selisih = Infinity;
    for (let i = 1; i < kata.length; i++) {
      const d = Math.abs(g.measureText(kata.slice(0, i).join(' ')).width - g.measureText(kata.slice(i).join(' ')).width);
      if (d < selisih) { selisih = d; terbaik = i; }
    }
    baris = [kata.slice(0, terbaik).join(' '), kata.slice(terbaik).join(' ')];
  }
  const ukuran = Math.min(...baris.map(b => { pasUkuran(g, b, kw - 80, baris.length > 1 ? 62 : 84, JUDUL); return Number(g.font.match(/(\d+)px/)![1]); }));
  g.font = `${ukuran}px ${JUDUL}`;
  baris.forEach((b, i) => teksTepi(g, b, L / 2, ky + (baris.length > 1 ? 150 + i * 64 : 180), '#ffffff', '#140b1f', 14));
  g.font = `700 38px ${HURUF}`; g.fillStyle = warna;
  g.fillText(lv.nama, L / 2, ky + (baris.length > 1 ? 262 : 238));

  // Tiga angka: blok, poin, hari beruntun
  const kolom = [
    { atas: 'BLOK', isi: d.blok },
    { atas: 'POIN SERAM', isi: new Intl.NumberFormat('id-ID').format(k.poin) },
    { atas: 'BERUNTUN', isi: `${k.beruntun} hari` },
  ];
  kolom.forEach((kol, i) => {
    const x = kx + (kw / 3) * (i + 0.5);
    g.font = `700 24px ${HURUF}`; g.fillStyle = '#a99cc8';
    g.fillText(kol.atas, x, ky + 312);
    pasUkuran(g, kol.isi, kw / 3 - 30, 40, HURUF);
    g.fillStyle = '#ffffff';
    g.fillText(kol.isi, x, ky + 362);
  });
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.fillRect(kx + kw / 3, ky + 284, 3, 96); g.fillRect(kx + (kw / 3) * 2, ky + 284, 3, 96);

  // Ajakan dan nama akun (di atas kolom balas Story)
  g.font = `700 50px ${HURUF}`;
  teksTepi(g, 'Berani masuk?', L / 2, 1590, '#ffffff', '#140b1f', 12);
  g.font = `700 38px ${HURUF}`;
  teksTepi(g, 'DM "MASUK" ke', L / 2, 1648, '#d9d0f0', '#140b1f', 10);
  const akun = `@${d.akun}`;
  g.font = `66px ${JUDUL}`;
  const lebar = g.measureText(akun).width + 80;
  kotak(g, L / 2 - lebar / 2, 1672, lebar, 100, 50); g.fillStyle = '#7affd0'; g.fill();
  g.lineWidth = 7; g.strokeStyle = '#140b1f'; g.stroke();
  g.fillStyle = '#14211b'; g.fillText(akun, L / 2, 1746);
  g.font = `700 28px ${HURUF}`; g.fillStyle = 'rgba(255,255,255,0.6)';
  g.fillText(d.web.replace(/^https?:\/\//, '').replace(/\/$/, ''), L / 2, 1822);

  return new Promise((ok, gagal) => c.toBlob(b => (b ? ok(b) : gagal(new Error('Gambar gagal dibuat.'))), 'image/png'));
}

/** Pilihan wujud yang dikenal (dipakai uji tampilan). */
export const WUJUD = HANTU.map(h => h.id);
