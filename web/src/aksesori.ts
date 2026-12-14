// Aksesoris arwah dari Pasar Ghaib: satu di kepala dan satu di sekitar badan.
// Katalog dan harga sama dengan tabel public.aksesori (supabase/update-15.sql); harga yang berlaku tetap dari server.
import * as THREE from 'three';
import { m, glow, mesh, bola } from './hantu3d';
import type { HantuId } from './hantu';

export type Slot = 'kepala' | 'sekitar';
export interface Barang { id: string; nama: string; slot: Slot; harga: number; emoji: string; ket: string }
export const KATALOG: Barang[] = [
  { id: 'kamboja', nama: 'Bunga Kamboja', slot: 'kepala', harga: 15, emoji: '🌸', ket: 'Diselipkan di kepala, wangi kuburan' },
  { id: 'caping', nama: 'Caping Sawah', slot: 'kepala', harga: 25, emoji: '👒', ket: 'Biar nggak kepanasan… padahal keluarnya malam' },
  { id: 'blangkon', nama: 'Blangkon', slot: 'kepala', harga: 30, emoji: '🎩', ket: 'Biar kelihatan sesepuh desa' },
  { id: 'tanduk', nama: 'Tanduk Setan Lucu', slot: 'kepala', harga: 40, emoji: '😈', ket: 'Seram, tapi imut' },
  { id: 'mahkota', nama: 'Mahkota Kertas Emas', slot: 'kepala', harga: 50, emoji: '👑', ket: 'Raja (atau ratu) hantu se-desa' },
  { id: 'kunang', nama: 'Kunang-kunang', slot: 'sekitar', harga: 20, emoji: '✨', ket: 'Lima kunang-kunang setia mengitarimu' },
  { id: 'lentera', nama: 'Lentera Melayang', slot: 'sekitar', harga: 30, emoji: '🏮', ket: 'Lentera merah yang ikut ke mana pun' },
  { id: 'payung', nama: 'Payung Kertas', slot: 'sekitar', harga: 35, emoji: '⛱️', ket: 'Melayang di atas kepala, berputar pelan' },
  { id: 'kelelawar', nama: 'Kelelawar Peliharaan', slot: 'sekitar', harga: 45, emoji: '🦇', ket: 'Terbang berputar-putar di dekatmu' },
  { id: 'aura', nama: 'Aura Api Ungu', slot: 'sekitar', harga: 60, emoji: '🔮', ket: 'Lingkaran api gaib di kakimu' },
];
/** Aksesoris yang sedang dipakai satu arwah (id barang, null = kosong) */
export interface Pakai { kepala: string | null; sekitar: string | null }
export const barangById = (id: string | null | undefined) => KATALOG.find(b => b.id === id) ?? null;

/** Pasar Ghaib buka malam Selasa, malam Jumat, malam Sabtu: Senin, Kamis, Jumat jam 18.00–24.00 WIB (sama dengan pasar_buka di server). */
export const PASAR = { hari: [1, 4, 5], mulai: 18, nama: ['malam Selasa', 'malam Jumat', 'malam Sabtu'] } as const;
export function pasarBuka(kini = new Date()) {
  const wib = new Date(kini.getTime() + 7 * 3600_000);
  return (PASAR.hari as readonly number[]).includes(wib.getUTCDay()) && wib.getUTCHours() >= PASAR.mulai;
}
/** Malam pasar berikutnya (termasuk malam ini kalau belum lewat), untuk pengumuman. */
export function pasarBerikutnya(kini = new Date()) {
  for (let i = 0; i < 8; i++) {
    const d = new Date(kini.getTime() + 7 * 3600_000 + i * 86_400_000), h = d.getUTCDay();
    if ((PASAR.hari as readonly number[]).includes(h)) return { selisih: i, nama: PASAR.nama[(PASAR.hari as readonly number[]).indexOf(h)] };
  }
  return { selisih: 0, nama: PASAR.nama[0] };
}
/** Malam pasar sebagai acara Lapangan Gentayangan (malam ini dan berikutnya), supaya spanduk, lampion, papan, dan Gapura Gaib ikut mengumumkan. */
export function jadwalPasar(kini = new Date()) {
  const daftar: { judul: string; jenis: 'pasar'; mulai: string; selesai: string; keterangan: string }[] = [];
  for (let i = 0; i < 8 && daftar.length < 2; i++) {
    const d = new Date(kini.getTime() + 7 * 3600_000 + i * 86_400_000);
    if (!(PASAR.hari as readonly number[]).includes(d.getUTCDay())) continue;
    const tgl = d.toISOString().slice(0, 10), besok = new Date(Date.parse(`${tgl}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    const selesai = `${besok}T00:00:00+07:00`;
    if (Date.parse(selesai) <= kini.getTime()) continue;
    daftar.push({ judul: 'Pasar Ghaib', jenis: 'pasar', mulai: `${tgl}T${String(PASAR.mulai).padStart(2, '0')}:00:00+07:00`, selesai, keterangan: 'Belanja aksesoris arwah pakai Poin Seram' });
  }
  return daftar;
}
/** Dagangan mode lokal/demo: 3 kepala + 3 sekitar, tetap per tanggal (di server dipilih oleh stok_pasar). */
export function stokPasar(hari: string): Barang[] {
  let h = 0;
  for (const c of hari) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const acak = (b: Barang) => ((h ^ (b.id.length * 2654435761 + b.id.charCodeAt(0) * 40503 + b.id.charCodeAt(1) * 97)) >>> 0) % 1000;
  const pilih = (slot: Slot) => KATALOG.filter(b => b.slot === slot).sort((a, b) => acak(a) - acak(b)).slice(0, 3);
  return [...pilih('kepala'), ...pilih('sekitar')];
}

/** Bentuk arwah: 6 wujud hantu, atau arwah tanpa wujud (level 1 dan 2). */
export type Bentuk = HantuId | 'arwah1' | 'arwah2';
/** Letak ubun-ubun tiap bentuk (y), besar kepala (s, pengali ukuran topi), dan maju-mundur (z). */
const KEPALA: Record<Bentuk, { y: number; s: number; z: number }> = {
  pocong: { y: 2.3, s: 1.05, z: 0 },
  kuntilanak: { y: 2.54, s: 1, z: 0.02 },
  tuyul: { y: 1.86, s: 1.05, z: 0 },
  genderuwo: { y: 2.5, s: 1.2, z: 0.05 },
  jelangkung: { y: 2.18, s: 0.9, z: 0 },
  banaspati: { y: 2.5, s: 1.2, z: 0 },
  arwah1: { y: 2.15, s: 1, z: 0 },
  arwah2: { y: 2.3, s: 1, z: 0 },
};
export const kepalaBentuk = (b: Bentuk) => KEPALA[b] ?? KEPALA.arwah1;

export interface Aksesori { group: THREE.Group; animate: (t: number) => void }

function kepala(id: string): Aksesori | null {
  const g = new THREE.Group();
  let animate = (_t: number) => {};
  if (id === 'kamboja') {
    const b = new THREE.Group();
    const kelopak = m(0xfff8ee), tengah = glow(0xffd34a, 0.4);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      mesh(b, bola(0.11), kelopak, [Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0], [1.1, 0.6, 0.35], [0, 0, a]);
    }
    mesh(b, bola(0.06), tengah, [0, 0, 0.03]);
    b.position.set(0.32, -0.12, 0.18);
    b.rotation.set(-0.3, 0.5, 0);
    g.add(b);
  } else if (id === 'caping') {
    const anyam = m(0xd9b26a, { roughness: 1 });
    mesh(g, new THREE.ConeGeometry(0.72, 0.34, 24, 1, true), anyam, [0, 0.12, 0]);
    mesh(g, new THREE.ConeGeometry(0.72, 0.34, 24), anyam, [0, 0.12, 0], [0.99, 0.99, 0.99]);
    mesh(g, new THREE.TorusGeometry(0.7, 0.025, 6, 32), m(0x8a6a35), [0, -0.04, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  } else if (id === 'blangkon') {
    const batik = m(0x6b3a1f), motif = m(0xe2b45a);
    mesh(g, new THREE.CylinderGeometry(0.36, 0.4, 0.2, 24), batik, [0, 0.05, 0]);
    mesh(g, new THREE.SphereGeometry(0.36, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), batik, [0, 0.14, 0], [1, 0.55, 1]);
    mesh(g, new THREE.TorusGeometry(0.39, 0.03, 6, 28), motif, [0, 0.02, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    mesh(g, bola(0.13), batik, [0, 0.02, -0.4], [1, 0.8, 0.9]); // mondolan di belakang
  } else if (id === 'tanduk') {
    const merah = glow(0xe0384a, 0.35);
    for (const s of [-1, 1]) mesh(g, new THREE.ConeGeometry(0.09, 0.32, 12), merah, [s * 0.22, 0.1, 0.05], [1, 1, 1], [0, 0, -s * 0.35]);
  } else if (id === 'mahkota') {
    const emas = m(0xf2c53d, { metalness: 0.4, roughness: 0.35, emissive: 0x6b4a00, emissiveIntensity: 0.35 });
    mesh(g, new THREE.CylinderGeometry(0.34, 0.34, 0.14, 24, 1, true), emas, [0, 0.04, 0]);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      mesh(g, new THREE.ConeGeometry(0.07, 0.18, 4), emas, [Math.sin(a) * 0.33, 0.19, Math.cos(a) * 0.33]);
    }
    mesh(g, bola(0.05), glow(0xff4fa0, 0.8), [0, 0.07, 0.35]);
    animate = t => { g.rotation.y = Math.sin(t * 0.8) * 0.06; };
  } else return null;
  return { group: g, animate };
}

function sekitar(id: string, tinggi: number, ubun: number): Aksesori | null {
  const g = new THREE.Group();
  let animate = (_t: number) => {};
  if (id === 'kunang') {
    const mat = glow(0xf8ff7a, 1.4);
    const k = Array.from({ length: 5 }, () => mesh(g, bola(0.05), mat));
    animate = t => k.forEach((o, i) => {
      const a = t * (0.7 + i * 0.13) + i * 1.3, r = 0.8 + Math.sin(t * 0.5 + i) * 0.15;
      o.position.set(Math.cos(a) * r, 0.6 + i * 0.32 + Math.sin(t * 2 + i) * 0.12, Math.sin(a) * r);
      o.scale.setScalar(0.7 + Math.abs(Math.sin(t * 3 + i * 2)) * 0.6);
    });
  } else if (id === 'lentera') {
    const l = new THREE.Group();
    mesh(l, new THREE.CylinderGeometry(0.15, 0.15, 0.3, 12), glow(0xd8323c, 0.9), [0, 0, 0], [1, 1, 1]);
    mesh(l, bola(0.17), glow(0xff5a3a, 0.7), [0, 0, 0], [1, 0.8, 1]);
    mesh(l, new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10), m(0x2b1c12), [0, 0.18, 0]);
    mesh(l, new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10), m(0x2b1c12), [0, -0.18, 0]);
    g.add(l);
    animate = t => { l.position.set(0.75, tinggi * 0.62 + Math.sin(t * 1.6) * 0.1, 0.15); l.rotation.z = Math.sin(t * 1.3) * 0.12; };
  } else if (id === 'payung') {
    const p = new THREE.Group();
    mesh(p, new THREE.ConeGeometry(0.6, 0.26, 12, 1, true), m(0xc8473b, { side: THREE.DoubleSide }), [0, 0, 0]);
    mesh(p, new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), m(0x5a3a22), [0, -0.4, 0]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; mesh(p, bola(0.025), m(0xf2c53d), [Math.sin(a) * 0.59, -0.13, Math.cos(a) * 0.59]); }
    g.add(p);
    animate = t => { p.position.set(0.12, ubun + 0.85 + Math.sin(t * 1.2) * 0.06, -0.05); p.rotation.set(0, t * 0.6, 0.18); };
  } else if (id === 'kelelawar') {
    const k = new THREE.Group(), hitam = m(0x2a2233), sayap: THREE.Mesh[] = [];
    mesh(k, bola(0.1), hitam, [0, 0, 0], [1, 1, 1.2]);
    mesh(k, bola(0.02), glow(0xff3344, 1.2), [-0.04, 0.03, 0.1]);
    mesh(k, bola(0.02), glow(0xff3344, 1.2), [0.04, 0.03, 0.1]);
    for (const s of [-1, 1]) {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0.05), new THREE.Vector3(s * 0.32, 0.08, 0), new THREE.Vector3(s * 0.22, -0.06, -0.08), new THREE.Vector3(0, 0, -0.06)]);
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      geo.computeVertexNormals();
      const w = new THREE.Mesh(geo, m(0x3a2f48, { side: THREE.DoubleSide }));
      k.add(w); sayap.push(w);
    }
    g.add(k);
    animate = t => {
      const a = t * 1.4;
      k.position.set(Math.cos(a) * 0.95, tinggi * 0.8 + Math.sin(t * 2.6) * 0.18, Math.sin(a) * 0.95);
      k.rotation.y = -a;
      sayap.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.sin(t * 16) * 0.7; });
    };
  } else if (id === 'aura') {
    const api = glow(0xa34dff, 1.1);
    api.transparent = true; api.opacity = 0.75; api.depthWrite = false;
    const cincin = mesh(g, new THREE.TorusGeometry(0.75, 0.06, 8, 40), api, [0, 0.06, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    const lidah = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return mesh(g, new THREE.ConeGeometry(0.08, 0.35, 6), api, [Math.sin(a) * 0.75, 0.2, Math.cos(a) * 0.75]);
    });
    animate = t => {
      cincin.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
      g.rotation.y = t * 0.5;
      lidah.forEach((o, i) => { o.scale.y = 0.7 + Math.abs(Math.sin(t * 5 + i * 1.7)) * 0.8; o.position.y = 0.12 + o.scale.y * 0.15; });
    };
  } else return null;
  return { group: g, animate };
}

/** Buat aksesoris untuk bentuk arwah ini, sudah diletakkan di tempatnya (anak dari model arwah). */
export function buatAksesori(id: string | null | undefined, bentuk: Bentuk, tinggi = 2.4): Aksesori | null {
  const b = barangById(id);
  if (!b) return null;
  if (b.slot === 'sekitar') return sekitar(b.id, tinggi, kepalaBentuk(bentuk).y);
  const a = kepala(b.id);
  if (!a) return null;
  const k = kepalaBentuk(bentuk);
  const bungkus = new THREE.Group();
  bungkus.position.set(0, k.y, k.z);
  bungkus.scale.setScalar(k.s);
  bungkus.add(a.group);
  return { group: bungkus, animate: a.animate };
}
