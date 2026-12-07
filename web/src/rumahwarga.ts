// Rumah ghaib warga di peta: satu rumah untuk tiap Kartu Arwah terverifikasi, di kavling bloknya.
// Malam: rumah kecil hijau bercahaya. Siang: hanya tanda keramat (batu berbalut kain + bunga sesajen).
// Digambar dengan InstancedMesh (satu panggilan gambar per bagian), jadi ratusan rumah tetap ringan di HP.
import * as THREE from 'three';
import type { DesaScene } from './scene';
import type { BarisRumah } from './db';
import { hitungKavling, kavlingCadangan, alamatRumah, type BlokId, type Kavling } from './kavling';
import { hantuById } from './hantu';

interface Bagian { geo: THREE.BufferGeometry; mat: THREE.Material; pos: [number, number, number]; skala?: [number, number, number]; putar?: [number, number, number] }

const kaca = (warna: number, op: number) => new THREE.MeshStandardMaterial({ color: warna, emissive: warna, emissiveIntensity: 0.65, transparent: true, opacity: op, roughness: 0.4, depthWrite: false });
const biasa = (warna: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: warna, roughness: 0.85, ...o });

const BAGIAN_RUMAH: Bagian[] = [
  { geo: new THREE.BoxGeometry(1.5, 1.05, 1.2), mat: kaca(0x7affd0, 0.55), pos: [0, 0.74, 0] },
  { geo: new THREE.ConeGeometry(1.25, 0.8, 4), mat: biasa(0x23302c), pos: [0, 1.67, 0], skala: [1, 1, 0.82], putar: [0, Math.PI / 4, 0] },
  { geo: new THREE.BoxGeometry(0.34, 0.6, 0.04), mat: biasa(0x1b2a24), pos: [0.25, 0.52, 0.62] },
  { geo: new THREE.BoxGeometry(0.3, 0.26, 0.04), mat: new THREE.MeshBasicMaterial({ color: 0xffd27a }), pos: [-0.38, 0.9, 0.62] },
  { geo: new THREE.BoxGeometry(1.7, 0.08, 1.4), mat: biasa(0x2b4a3f, { emissive: 0x0c2a20, emissiveIntensity: 0.5 }), pos: [0, 0.2, 0] },
];
const BAGIAN_TANDA: Bagian[] = [
  { geo: new THREE.DodecahedronGeometry(0.42), mat: biasa(0x8b928c), pos: [0, 0.32, 0], skala: [1, 1.25, 0.9] },
  { geo: new THREE.TorusGeometry(0.4, 0.06, 8, 24), mat: biasa(0xf6f2e4), pos: [0, 0.38, 0], skala: [1, 1, 0.85], putar: [Math.PI / 2, 0, 0] },
  { geo: new THREE.TorusGeometry(0.36, 0.05, 8, 24), mat: biasa(0xf2c94c), pos: [0, 0.52, 0], skala: [1, 1, 0.85], putar: [Math.PI / 2 + 0.1, 0, 0] },
  { geo: new THREE.CylinderGeometry(0.16, 0.12, 0.06, 12), mat: biasa(0x7a5a3a), pos: [0, 0.03, 0.48] },
  { geo: new THREE.SphereGeometry(0.07, 8, 6), mat: biasa(0xe84a5f), pos: [-0.08, 0.08, 0.48] },
  { geo: new THREE.SphereGeometry(0.07, 8, 6), mat: biasa(0xf2c94c), pos: [0.08, 0.08, 0.5] },
];

export interface RumahWarga {
  /** ganti daftar rumah (dari database); `saya` = id kartu pemilik perangkat ini */
  isi: (daftar: BarisRumah[], saya?: string | null) => void;
  /** letak rumah milik kartu ini, null kalau belum punya */
  letak: (id: string) => (Kavling & { alamat: string }) | null;
}

export function pasangRumahWarga(scene: DesaScene): RumahWarga {
  const akar = new THREE.Group();
  const rumahG = new THREE.Group(), tandaG = new THREE.Group();
  akar.add(rumahG, tandaG);
  let kavling: Record<BlokId, Kavling[]> | null = null;
  let letakan: { b: BarisRumah; k: Kavling }[] = [];
  let sayaId: string | null = null;
  // penanda rumahku: cincin cahaya di tanah + label tetap
  const cincin = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.5, 40), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  cincin.rotation.x = -Math.PI / 2;
  cincin.position.y = 0.05;
  const jangkarSaya = new THREE.Group();
  jangkarSaya.add(cincin);
  jangkarSaya.visible = false;
  akar.add(jangkarSaya);
  const labelSaya = document.createElement('div');
  labelSaya.className = 'label-rumah saya';
  scene.label(labelSaya, jangkarSaya, 2.5);
  // label nama untuk rumah terdekat dari titik yang dilihat kamera
  const jangkarLabel = Array.from({ length: 8 }, () => {
    const g = new THREE.Group(), el = document.createElement('div');
    el.className = 'label-rumah';
    g.visible = false;
    akar.add(g);
    scene.label(el, g, 2.4);
    return { g, el, id: '' };
  });

  const bantu = new THREE.Object3D();
  function instans(bagian: Bagian[], posisi: Kavling[], induk: THREE.Group) {
    induk.children.forEach(c => (c as THREE.InstancedMesh).dispose?.());
    induk.clear();
    if (!posisi.length) return;
    for (const b of bagian) {
      const im = new THREE.InstancedMesh(b.geo, b.mat, posisi.length);
      im.castShadow = b.mat instanceof THREE.MeshStandardMaterial && !b.mat.transparent;
      posisi.forEach((k, i) => {
        const dasar = new THREE.Matrix4().makeRotationY(k.hadap).setPosition(k.x, 0, k.z);
        bantu.position.set(...b.pos);
        bantu.rotation.set(...(b.putar ?? [0, 0, 0]));
        bantu.scale.set(...(b.skala ?? [1, 1, 1]));
        bantu.updateMatrix();
        im.setMatrixAt(i, dasar.multiply(bantu.matrix));
      });
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      induk.add(im);
    }
  }

  function kavlingUntuk(b: BarisRumah): Kavling {
    const daftar = kavling![(b.blok as BlokId)] ?? kavling!.rawa;
    return daftar[b.nomor - 1] ?? kavlingCadangan(b.blok, b.nomor - 1 - daftar.length, scene.rintangan().rintangan);
  }

  let waktuLabel = 0;
  scene.tambahan(akar, (t, dt, malam) => {
    const siang = malam < 0.5;
    rumahG.visible = !siang;
    tandaG.visible = siang;
    (BAGIAN_RUMAH[0].mat as THREE.MeshStandardMaterial).emissiveIntensity = 0.55 + Math.sin(t * 1.3) * 0.12;
    cincin.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
    (cincin.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 3) * 0.25;
    waktuLabel -= dt;
    if (waktuLabel > 0) return;
    waktuLabel = 0.25;
    const { pos, lihat } = scene.kameraKini();
    const jauh = pos.distanceTo(lihat);
    const dekat = jauh > 45 ? [] : letakan
      .filter(l => l.b.id !== sayaId)
      .map(l => ({ l, d: Math.hypot(l.k.x - lihat.x, l.k.z - lihat.z) }))
      .filter(x => x.d < 13)
      .sort((a, b) => a.d - b.d)
      .slice(0, jangkarLabel.length);
    jangkarLabel.forEach((j, i) => {
      const x = dekat[i];
      j.g.visible = !!x;
      if (!x) return;
      if (j.id !== x.l.b.id) {
        j.id = x.l.b.id;
        const w = hantuById(x.l.b.wujud);
        j.el.textContent = '';
        const n = document.createElement('b'), a = document.createElement('span');
        n.textContent = `Rumah ${x.l.b.nama}`;
        a.textContent = alamatRumah(x.l.b.blok, x.l.b.nomor).replace('Blok ', '') + (w ? ` · ${w.nama}` : '');
        j.el.append(n, a);
      }
      j.g.position.set(x.l.k.x, siang ? -1.3 : 0, x.l.k.z);
    });
  });

  return {
    isi(daftar, saya) {
      sayaId = saya ?? null;
      if (!kavling) kavling = hitungKavling(scene.rintangan().spot);
      letakan = daftar.map(b => ({ b, k: kavlingUntuk(b) }));
      scene.babat(letakan.map(l => l.k));
      instans(BAGIAN_RUMAH, letakan.map(l => l.k), rumahG);
      instans(BAGIAN_TANDA, letakan.map(l => l.k), tandaG);
      const milik = letakan.find(l => l.b.id === sayaId);
      jangkarSaya.visible = !!milik;
      if (milik) {
        jangkarSaya.position.set(milik.k.x, 0, milik.k.z);
        labelSaya.innerHTML = '';
        const n = document.createElement('b'), a = document.createElement('span');
        n.textContent = '🏠 Rumahku';
        a.textContent = alamatRumah(milik.b.blok, milik.b.nomor);
        labelSaya.append(n, a);
      }
      jangkarLabel.forEach(j => { j.id = ''; });
    },
    letak(id) {
      const l = letakan.find(x => x.b.id === id);
      return l ? { ...l.k, alamat: alamatRumah(l.b.blok, l.b.nomor) } : null;
    },
  };
}
