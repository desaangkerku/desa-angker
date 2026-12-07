// Versi ringan model hantu untuk pengunjung lain: puluhan bagian digabung jadi satu-dua mesh dan dipakai bersama.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { HantuId } from './hantu';
import { buatHantu, type NamaSendi } from './hantu3d';
import { buatArwah, samaranArwah } from './arwah';
import { buatSamaran } from './samaran';

export interface Potongan { biasa: THREE.BufferGeometry | null; terang: THREE.BufferGeometry | null }
/** Sendi yang bisa diayun (kaki, tangan, api): geometrinya dalam koordinat sendi, letak & arah sendi dalam koordinat model. */
export interface SendiRingan extends Potongan { nama: NamaSendi; pos: THREE.Vector3; arah: THREE.Quaternion }
export interface Ringan extends Potongan {
  tinggi: number;
  /** tinggi badan model saat diam (gerak jalan dihitung dari sini) */
  dasarY: number;
  /** versi terpisah untuk gerak jalan natural (hanya malam, hanya wujud yang punya sendi): badan + tiap sendi */
  badan?: Potongan;
  sendi?: SendiRingan[];
}
const cache = new Map<string, Ringan>();
export const bahanBiasa = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
export const bahanTerang = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Yang belum memilih wujud tampil sebagai roh kabut kebiruan sesuai levelnya. */
export type Bentuk = HantuId | 'arwah1' | 'arwah2';

const gabung = (daftar: THREE.BufferGeometry[]) => (daftar.length ? mergeGeometries(daftar) : null);

export function ringan(id: Bentuk, siang: boolean): Ringan {
  const kunci = `${id}-${siang}`;
  const ada = cache.get(kunci);
  if (ada) return ada;
  const arwah = id === 'arwah1' ? 1 : id === 'arwah2' ? 2 : null;
  const s = !siang ? null : arwah ? samaranArwah({ lain: true }) : buatSamaran(id as HantuId);
  const model = s ?? (arwah ? buatArwah({ level: arwah, lain: true }) : buatHantu(id as HantuId));
  if (!s) model.animate(0.5);
  model.group.updateMatrixWorld(true);
  const dasarY = s ? 0 : model.group.children[0]?.position.y ?? 0;

  /** Satu bagian jadi geometri berwarna per titik, dipindah dengan matriks yang diberikan. */
  const siapkan = (x: THREE.Mesh, matriks: THREE.Matrix4) => {
    const b = x.material as THREE.MeshStandardMaterial;
    const g = x.geometry.index ? x.geometry.toNonIndexed() : x.geometry.clone();
    const asal = b.vertexColors ? g.attributes.color : null; // gradasi badan arwah
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    g.applyMatrix4(matriks);
    if (b.flatShading) g.computeVertexNormals();
    const w = b.color.clone();
    const n = g.attributes.position.count, warna = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      if (asal) w.setRGB(asal.getX(i), asal.getY(i), asal.getZ(i)).multiply(b.color);
      w.toArray(warna, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(warna, 3));
    const terang = !(b.isMeshStandardMaterial && (arwah || b.emissiveIntensity * b.emissive.getHSL({ h: 0, s: 0, l: 0 }).l < 0.25));
    return { g, terang };
  };

  const mesh: THREE.Mesh[] = [];
  model.group.traverse(o => { if ((o as THREE.Mesh).isMesh) mesh.push(o as THREE.Mesh); });
  const pakai: THREE.BufferGeometry[] = [];
  const kumpul = (daftar: { g: THREE.BufferGeometry; terang: boolean }[]): Potongan => {
    daftar.forEach(d => pakai.push(d.g));
    return { biasa: gabung(daftar.filter(d => !d.terang).map(d => d.g)), terang: gabung(daftar.filter(d => d.terang).map(d => d.g)) };
  };
  const utuh = kumpul(mesh.map(x => siapkan(x, x.matrixWorld)));

  // Versi terpisah: tiap bagian masuk ke sendi terdekat di atasnya (kalau ada), sisanya ke badan
  let badan: Potongan | undefined, sendi: SendiRingan[] | undefined;
  const sendiOf = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p && p !== model.group; p = p.parent) if (p.userData.sendi) return p; return null; };
  if (!s && mesh.some(sendiOf)) {
    const per = new Map<THREE.Object3D | null, { g: THREE.BufferGeometry; terang: boolean }[]>();
    for (const x of mesh) {
      const j = sendiOf(x);
      const matriks = j ? new THREE.Matrix4().copy(j.matrixWorld).invert().multiply(x.matrixWorld) : x.matrixWorld;
      per.set(j, [...(per.get(j) ?? []), siapkan(x, matriks)]);
    }
    badan = kumpul(per.get(null) ?? []);
    sendi = [...per.entries()].filter(([j]) => j).map(([j, d]) => {
      const pos = new THREE.Vector3(), arah = new THREE.Quaternion();
      j!.matrixWorld.decompose(pos, arah, new THREE.Vector3());
      return { nama: j!.userData.sendi as NamaSendi, pos, arah, ...kumpul(d) };
    });
  }
  mesh.forEach(x => { x.geometry.dispose(); (x.material as THREE.Material).dispose(); });
  pakai.forEach(g => g.dispose());
  const hasil: Ringan = { ...utuh, tinggi: s?.tinggi ?? (arwah ? 3.2 : 3), dasarY, badan, sendi };
  cache.set(kunci, hasil);
  return hasil;
}
