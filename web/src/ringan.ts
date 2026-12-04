// Versi ringan model hantu untuk pengunjung lain: puluhan bagian digabung jadi satu-dua mesh dan dipakai bersama.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { HantuId } from './hantu';
import { buatHantu } from './hantu3d';
import { buatArwah, samaranArwah } from './arwah';
import { buatSamaran } from './samaran';

export interface Ringan { biasa: THREE.BufferGeometry | null; terang: THREE.BufferGeometry | null; tinggi: number }
const cache = new Map<string, Ringan>();
export const bahanBiasa = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
export const bahanTerang = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Yang belum memilih wujud tampil sebagai roh kabut kebiruan sesuai levelnya. */
export type Bentuk = HantuId | 'arwah1' | 'arwah2';

export function ringan(id: Bentuk, siang: boolean): Ringan {
  const kunci = `${id}-${siang}`;
  const ada = cache.get(kunci);
  if (ada) return ada;
  const arwah = id === 'arwah1' ? 1 : id === 'arwah2' ? 2 : null;
  const s = !siang ? null : arwah ? samaranArwah({ lain: true }) : buatSamaran(id as HantuId);
  const model = s ?? (arwah ? buatArwah({ level: arwah, lain: true }) : buatHantu(id as HantuId));
  if (!s) model.animate(0.5);
  model.group.updateMatrixWorld(true);
  const biasa: THREE.BufferGeometry[] = [], terang: THREE.BufferGeometry[] = [];
  model.group.traverse(o => {
    const x = o as THREE.Mesh;
    if (!x.isMesh) return;
    const b = x.material as THREE.MeshStandardMaterial;
    const g = x.geometry.index ? x.geometry.toNonIndexed() : x.geometry.clone();
    const asal = b.vertexColors ? g.attributes.color : null; // gradasi badan arwah
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    g.applyMatrix4(x.matrixWorld);
    if (b.flatShading) g.computeVertexNormals();
    const w = b.color.clone();
    const n = g.attributes.position.count, warna = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      if (asal) w.setRGB(asal.getX(i), asal.getY(i), asal.getZ(i)).multiply(b.color);
      w.toArray(warna, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(warna, 3));
    (b.isMeshStandardMaterial && (arwah || b.emissiveIntensity * b.emissive.getHSL({ h: 0, s: 0, l: 0 }).l < 0.25) ? biasa : terang).push(g);
    x.geometry.dispose();
    b.dispose();
  });
  const hasil = { biasa: biasa.length ? mergeGeometries(biasa) : null, terang: terang.length ? mergeGeometries(terang) : null, tinggi: s?.tinggi ?? (arwah ? 3.2 : 3) };
  [...biasa, ...terang].forEach(g => g.dispose());
  cache.set(kunci, hasil);
  return hasil;
}
