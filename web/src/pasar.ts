// Pasar Ghaib di Lapangan Gentayangan (lewat Gapura Gaib): dua lapak berdampingan di depan panggung
// (aksesoris kepala dan aksesoris sekitar badan); lampion lapangan menyala karena pasar terdaftar sebagai acara lapangan.
// Lapaknya selalu ada. Di luar malam pasar tertutup terpal; malam Selasa, Jumat, dan Sabtu lenteranya menyala,
// pedagangnya muncul, dan dagangan malam itu dipajang di meja.
import * as THREE from 'three';
import { buatHantu, glow, m, mesh, bola } from './hantu3d';
import { buatAksesori, pasarBuka, pasarBerikutnya, stokPasar, type Barang } from './aksesori';
import { hariIni } from './hantu';
import type { DesaScene } from './scene';
import { PUSAT_LAPANGAN } from './lapangan';

const PX = PUSAT_LAPANGAN.x, PZ = PUSAT_LAPANGAN.z;
/** Letak lapak (dunia) dan arah hadapnya: berdampingan di depan panggung, menghadap gapura tempat arwah datang. */
export const LAPAK = [
  { x: PX - 1.9, z: PZ - 5, hadap: 0.18, slot: 'kepala' as const, kain: 0x7d3ab8, pedagang: 'tuyul' as const, nama: 'Tuyul Juragan' },
  { x: PX + 1.9, z: PZ - 5, hadap: -0.18, slot: 'sekitar' as const, kain: 0xc0392b, pedagang: 'kuntilanak' as const, nama: 'Mbak Kunti' },
];
/** Tengah jalan pasar (dunia). */
export const PUSAT_PASAR = { x: PX, z: PZ - 4.4 };

function buatLapak(kain: number) {
  const g = new THREE.Group(), kayu = m(0x6b4a2e), kainM = m(kain, { side: THREE.DoubleSide });
  for (const [x, z] of [[-1, -0.55], [1, -0.55], [-1, 0.55], [1, 0.55]]) mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8), kayu, [x, 1.05, z]);
  mesh(g, new THREE.BoxGeometry(2.1, 0.1, 1.1), kayu, [0, 0.8, 0.05]); // meja
  mesh(g, new THREE.BoxGeometry(2.1, 0.6, 0.04), m(kain), [0, 0.5, 0.6]); // kain depan meja
  const atap = mesh(g, new THREE.ConeGeometry(1.75, 0.7, 4, 1, true), kainM, [0, 2.45, 0], [1, 1, 0.75], [0, Math.PI / 4, 0]);
  // jumbai di tepi atap
  const jumbai: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) jumbai.push(mesh(g, new THREE.ConeGeometry(0.1, 0.22, 3), m(0xf2c53d), [-1 + i * 0.25, 2.0, 0.92], [1, 1, 1], [Math.PI, 0, 0]));
  // terpal saat tutup
  const terpal = mesh(g, new THREE.BoxGeometry(2.15, 0.35, 1.15), m(0x5b5f52), [0, 1.0, 0.05]);
  // lentera menggantung
  const lentera = mesh(g, bola(0.16), glow(0xffa040, 1.2), [0.75, 1.8, 0.65], [1, 1.25, 1]);
  const lentera2 = mesh(g, bola(0.16), glow(0xffa040, 1.2), [-0.75, 1.8, 0.65], [1, 1.25, 1]);
  const meja = new THREE.Group();
  meja.position.set(0, 0.86, 0.15);
  g.add(meja);
  return { g, atap, terpal, lentera: [lentera, lentera2], meja, jumbai };
}

export function pasangPasar(scene: DesaScene, buka: () => void) {
  const akar = new THREE.Group();
  const lapak = LAPAK.map(L => {
    const l = buatLapak(L.kain);
    l.g.position.set(L.x, 0, L.z);
    l.g.rotation.y = L.hadap;
    akar.add(l.g);
    const p = buatHantu(L.pedagang);
    p.group.scale.setScalar(0.8); // anak lapak: ikut menghadap jalan
    p.group.position.set(0, 0, -0.95);
    l.g.add(p.group);
    scene.halangi({ x: L.x, z: L.z, r: 1.3 });
    const el = document.createElement('div');
    el.className = 'name-label';
    el.textContent = L.nama;
    scene.label(el, p.group, 3.2);
    return { ...L, ...l, pedagangM: p, labelP: el, hiasan: [] as ((t: number) => void)[] };
  });
  // papan nama
  const jangkar = new THREE.Object3D();
  jangkar.position.set(PUSAT_PASAR.x, 0, PUSAT_PASAR.z);
  akar.add(jangkar);
  const papan = document.createElement('button');
  papan.className = 'label-pasar';
  papan.addEventListener('click', buka);
  papan.addEventListener('pointerdown', e => e.stopPropagation()); // jangan sampai ditangkap kontrol kamera peta
  scene.label(papan, jangkar, 3.1);

  let bukaKini: boolean | null = null, hariStok = '', paksa: boolean | null = null;
  function aturDagangan() {
    const hari = hariIni();
    if (hari === hariStok) return;
    hariStok = hari;
    const stok = stokPasar(hari);
    isiMeja(stok);
  }
  /** Pajang barang di meja (dipakai juga saat daftar dari server berbeda dengan hitungan lokal). */
  function isiMeja(stok: Pick<Barang, 'id' | 'slot'>[]) {
    for (const l of lapak) {
      l.meja.clear();
      l.hiasan = [];
      stok.filter(b => b.slot === l.slot).forEach((b, i) => {
        const a = buatAksesori(b.id, 'arwah1', 1.6);
        if (!a) return;
        const tatak = new THREE.Group();
        tatak.position.set(-0.65 + i * 0.65, 0, 0);
        tatak.scale.setScalar(l.slot === 'kepala' ? 0.9 : 0.45);
        a.group.position.y -= l.slot === 'kepala' ? 2.2 : 0; // topi diletakkan di meja, bukan di atas kepala
        tatak.add(a.group);
        l.meja.add(tatak);
        l.hiasan.push(a.animate);
      });
    }
  }
  function atur(ya: boolean) {
    if (ya === bukaKini) return;
    bukaKini = ya;
    for (const l of lapak) {
      l.terpal.visible = !ya;
      l.meja.visible = ya;
      l.pedagangM.group.visible = ya;
      l.labelP.style.display = ya ? '' : 'none';
      for (const o of l.lentera) o.visible = ya;
    }
    const n = pasarBerikutnya();
    papan.innerHTML = ya
      ? '<b>🏮 Pasar Ghaib</b><span>BUKA · ketuk untuk belanja</span>'
      : `<b>🏮 Pasar Ghaib</b><span>${n.selisih === 0 ? 'buka jam 18.00' : `buka ${n.nama}`}</span>`;
    papan.classList.toggle('buka', ya);
  }

  scene.tambahan(akar, t => {
    const ya = paksa ?? pasarBuka();
    atur(ya);
    if (!ya) return;
    aturDagangan();
    for (const l of lapak) {
      l.pedagangM.animate(t, 0);
      l.hiasan.forEach(f => f(t));
      l.meja.children.forEach((o, i) => { o.rotation.y = t * 0.6 + i; });
      l.jumbai.forEach((o, i) => { o.rotation.z = Math.sin(t * 2 + i) * 0.12; });
    }
  });
  setInterval(() => { bukaKini = null; }, 60_000); // tulisan papan ikut berganti hari

  return {
    /** demo/rekam: paksa buka (true), tutup (false), atau ikut jam (null) */
    paksa(v: boolean | null) { paksa = v; bukaKini = null; },
    isiMeja,
  };
}
