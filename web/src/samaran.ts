// Samaran siang hari: hantu pura-pura jadi benda biasa saat Pak Bono survei.
import * as THREE from 'three';
import type { HantuId } from './hantu';
import { bola, buatHantu, buatOcong, lengan, m, mesh, type ModelHantu } from './hantu3d';

export interface Samaran {
  group: THREE.Group;
  animate: (t: number) => void;
  /** pura-pura jadi apa */
  jadi: string;
  /** tinggi label di atas tanah */
  tinggi: number;
  /** hantu di dalam samaran (bisa disembunyikan saat ia keluar dari samarannya) */
  isi?: ModelHantu;
}

const kayu = () => m(0x6e5038, { flatShading: true });
const daun = (c = 0x4c7a45) => m(c, { flatShading: true });

/** Guling di jemuran: pocong rebahan menempel di tali, mata terpejam. */
function guling(model: ModelHantu): Samaran {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    mesh(g, new THREE.CylinderGeometry(0.07, 0.09, 2.3, 8), kayu(), [s * 2.1, 1.15, 0]);
    mesh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8), kayu(), [s * 2.1, 2.1, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  }
  mesh(g, new THREE.CylinderGeometry(0.02, 0.02, 4.2, 6), m(0xe8e2d0), [0, 2.1, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
  mesh(g, new THREE.BoxGeometry(0.6, 0.75, 0.04), m(0xc95a4a), [1.62, 1.72, 0]);
  const ayun = new THREE.Group();
  ayun.position.y = 2.1;
  g.add(ayun);
  const w = model.group;
  w.scale.setScalar(0.9);
  w.rotation.z = Math.PI / 2; // rebahan, kepala ke kiri
  w.position.set(1.15, -0.62, 0);
  ayun.add(w);
  for (const x of [-0.75, 0.75]) { // tali penggantung + penjepit
    mesh(ayun, new THREE.TorusGeometry(x < 0 ? 0.68 : 0.46, 0.025, 6, 28), m(0xe8e2d0), [x, -0.62, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
    mesh(ayun, new THREE.BoxGeometry(0.08, 0.2, 0.1), m(0x4fa3d1), [x, 0.02, 0]);
  }
  model.kedip?.(0);
  return { group: g, jadi: 'guling', tinggi: 3, isi: model, animate: t => {
    ayun.rotation.x = Math.sin(t * 1.3) * 0.07;
    model.kedip?.(t % 6 > 5.4 ? 1 : 0); // sesekali mengintip
  } };
}

export const samaranOcong = () => guling(buatOcong());

export function buatSamaran(id: HantuId): Samaran {
  const model = buatHantu(id);
  if (id === 'pocong') return guling(model);
  const g = new THREE.Group();
  const h = model.group;
  g.add(h);
  const intip = (t: number) => model.kedip?.(t % 6 > 5.2 ? 1 : 0);
  intip(0);

  switch (id) {
    case 'kuntilanak': { // tidur di pohon, rambut dikira akar gantung
      h.scale.setScalar(0.8);
      h.position.set(0.1, 1.35, 0.55);
      mesh(g, new THREE.CylinderGeometry(0.32, 0.5, 3.4, 8), kayu(), [0, 1.7, -0.25]);
      lengan(g, [-1.1, 1.42, 0.4], [1.2, 1.5, 0.5], 0.13, kayu());
      for (const [x, y, z, r] of [[0, 4, -0.3, 1.4], [-1, 3.5, 0, 0.9], [1.05, 3.6, -0.1, 1], [0.2, 3.65, 0.6, 0.7]]) mesh(g, new THREE.IcosahedronGeometry(r, 1), daun(), [x, y, z]);
      for (let i = 0; i < 7; i++) mesh(g, new THREE.CylinderGeometry(0.03, 0.015, 1.5, 5), m(0x2a2522), [-1.4 + i * 0.47, 2.5, i % 2 ? -0.5 : 0.2]);
      return { group: g, jadi: 'akar pohon', tinggi: 5.4, animate: t => { intip(t); h.rotation.z = Math.sin(t) * 0.04; } };
    }
    case 'tuyul': { // patung taman
      const batu = m(0xaab0ae, { flatShading: true });
      h.traverse(o => { if ((o as THREE.Mesh).isMesh && !((o as THREE.Mesh).material instanceof THREE.MeshBasicMaterial)) (o as THREE.Mesh).material = batu; });
      mesh(g, new THREE.CylinderGeometry(0.62, 0.72, 0.5, 8), m(0x8b918f, { flatShading: true }), [0, 0.25, 0]);
      mesh(g, new THREE.CylinderGeometry(0.72, 0.72, 0.12, 8), m(0x9aa09e, { flatShading: true }), [0, 0.55, 0]);
      h.position.y = 0.6;
      mesh(h, bola(0.12), daun(0x5f8a4e), [-0.3, 1.9, 0.2], [1.5, 0.4, 1]); // lumut
      return { group: g, jadi: 'patung', tinggi: 3.1, animate: t => { model.kedip?.(t % 6 > 5.2 ? 0 : 1); h.rotation.y = t % 12 > 11 ? 0.35 : 0; } };
    }
    case 'genderuwo': { // semak besar
      for (let i = 0; i < 46; i++) {
        const y = 1 - (i / 45) * 1.75, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
        const px = Math.cos(a) * r, pz = Math.sin(a) * r;
        if (pz > 0.45 && y > 0.1 && y < 0.8) continue; // celah untuk mata
        mesh(g, new THREE.IcosahedronGeometry(0.42, 0), daun(i % 3 ? 0x4c7a45 : 0x649655), [px * 1.2, 1.35 + y * 1.35, pz * 0.95]);
      }
      return { group: g, jadi: 'semak', tinggi: 3.4, animate: t => { model.kedip?.(t); g.rotation.z = Math.sin(t * 9) * (t % 5 > 4.5 ? 0.03 : 0); } };
    }
    case 'jelangkung': { // orang-orangan sawah
      mesh(h, new THREE.ConeGeometry(0.85, 0.5, 24), m(0xdcb868), [0, 2.4, 0], [1, 1, 1], [0.08, 0, 0.08]);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996, r = 0.65 + (i / 26) * 0.9;
        for (const s of [-0.25, 0, 0.25]) mesh(g, new THREE.ConeGeometry(0.035, 0.6, 4), daun(i % 2 ? 0x9fb84a : 0x7fa545), [Math.cos(a) * r, 0.28, Math.sin(a) * r], [1, 1, 1], [s, 0, s]);
      }
      return { group: g, jadi: 'orang-orangan sawah', tinggi: 3.2, animate: t => { h.rotation.z = Math.sin(t * 0.9) * 0.03; } };
    }
    default: { // banaspati: api tungku Mbah Kunci
      const bata = m(0x9a5a42, { flatShading: true });
      for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.3, 0.85, 1), bata, [s * 0.62, 0.42, 0]);
      mesh(g, new THREE.BoxGeometry(1.54, 0.85, 0.25), bata, [0, 0.42, -0.5]);
      mesh(g, new THREE.CylinderGeometry(0.62, 0.42, 0.55, 20), m(0x3c4246, { metalness: 0.4, roughness: 0.5 }), [0, 1.13, -0.05]);
      mesh(g, new THREE.CylinderGeometry(0.64, 0.64, 0.06, 20), m(0x565d61), [0, 1.42, -0.05]);
      mesh(g, bola(0.08), m(0x2a2522), [0, 1.5, -0.05]);
      for (const s of [-1, 1]) lengan(g, [s * 0.3, 0.08, 0.6], [-s * 0.2, 0.08, -0.1], 0.07, kayu());
      h.scale.setScalar(0.34);
      h.position.set(0, 0.06, 0.22);
      return { group: g, jadi: 'api tungku', tinggi: 2.1, animate: t => { model.animate(t); intip(t); } };
    }
  }
}
