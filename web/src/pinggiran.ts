// Wilayah luar desa: jalan setapak, sawah, rumpun bambu, pos ronda, dan hutan tipis. Latar tetap, bukan spot netizen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { terpakai } from './alam';
import { tulisan } from './papan';
import { ALUN, DUSUN, JALUR } from './tataletak';

/** Jarak terjauh dari tengah desa yang bisa didatangi arwah. */
export const LUAS = 60;
/** Bukit tidak bisa didaki: x, z, jari-jari kaki, tinggi, jari-jari puncak. */
export const BUKIT: [number, number, number, number, number][] = [[-33, -40, 15, 9, 0], [10, -58, 15, 11, 4.5], [44, -34, 13, 7, 0]];
export const SAWAH = { x: -34, z: 36 }, BAMBU = { x: 40, z: 33 }, POS = { x: -11, z: 27.5 };

const SETAPAK = JALUR;
const jalur = SETAPAK.map(p => new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z))));
const titik = jalur.flatMap(k => k.getSpacedPoints(Math.ceil(k.getLength() / 1.2)));
const diSetapak = (x: number, z: number, jarak: number) => titik.some(q => Math.hypot(q.x - x, q.z - z) < jarak);
const diTempat = (x: number, z: number) =>
  (Math.abs(x - SAWAH.x) < 9 && Math.abs(z - SAWAH.z) < 8) || Math.hypot(x - BAMBU.x, z - BAMBU.z) < 6 || Math.hypot(x - POS.x, z - POS.z) < 4.5;

/** Beberapa bentuk berwarna jadi satu mesh. */
function satukan(bagian: [THREE.BufferGeometry, number][]) {
  const g = mergeGeometries(bagian.map(([asal, hex]) => {
    const b = asal.index ? asal.toNonIndexed() : asal, n = b.attributes.position.count, w = new THREE.Color(hex), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) w.toArray(a, i * 3);
    b.deleteAttribute('uv');
    b.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return b;
  }));
  g.computeVertexNormals();
  return g;
}
const bahan = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });

export function buatPinggiran() {
  const group = new THREE.Group();
  const rintangan: { x: number; z: number; r: number }[] = BUKIT.map(([x, z, r]) => ({ x, z, r: r - 0.3 }));
  /** benda tinggi yang perlu memudar bila menutupi arwah */
  const tinggi: THREE.Group[] = [];
  let seed = 97;
  const acak = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pasang = (geo: THREE.BufferGeometry, x: number, z: number, s = 1, putar = 0) => {
    const g = new THREE.Group(), o = new THREE.Mesh(geo, bahan());
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    g.rotation.y = putar;
    group.add(g);
    tinggi.push(g);
    return g;
  };

  // Jalan setapak: pita tanah dengan tepi tidak rata
  const tanahMat = new THREE.MeshStandardMaterial({ color: 0x5a4c38, roughness: 1 });
  jalur.forEach((k, j) => {
    const n = Math.ceil(k.getLength() / 0.9), pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const q = k.getPointAt(i / n), a = k.getTangentAt(i / n), l = 0.95 + Math.sin(i * 1.9 + j) * 0.14;
      pos.push(q.x + a.z * l, 0.012 + j * 0.002, q.z - a.x * l, q.x - a.z * l, 0.012 + j * 0.002, q.z + a.x * l);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, tanahMat);
    o.receiveShadow = true;
    group.add(o);
  });

  // Sawah: enam petak berair dengan padi, pematang, dan orang-orangan
  const airMat = new THREE.MeshStandardMaterial({ color: 0x3f7f8a, roughness: 0.25, metalness: 0.1 });
  const padiMat = new THREE.MeshStandardMaterial({ color: 0x9fbf4a, flatShading: true, roughness: 0.95 });
  {
    const pematang = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.16, 11.6), new THREE.MeshStandardMaterial({ color: 0x6b5a3a, roughness: 1 }));
    pematang.position.set(SAWAH.x, 0.08, SAWAH.z);
    pematang.receiveShadow = true;
    group.add(pematang);
    const rumpun: THREE.Vector3[] = [];
    for (let i = 0; i < 6; i++) {
      const px = SAWAH.x - 5 + (i % 3) * 5, pz = SAWAH.z + (i < 3 ? -2.8 : 2.8);
      const air = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.9).rotateX(-Math.PI / 2), airMat);
      air.position.set(px, 0.18, pz);
      group.add(air);
      if (i === 4) continue; // satu petak belum ditanami
      for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) rumpun.push(new THREE.Vector3(px - 1.8 + a * 0.72 + acak() * 0.16, 0.16, pz - 2 + b * 0.8 + acak() * 0.16));
    }
    const helai = mergeGeometries([-0.3, 0, 0.3].map(m => new THREE.ConeGeometry(0.05, 0.6, 4).translate(0, 0.3, 0).rotateZ(m).rotateY(m * 4)));
    const padi = new THREE.InstancedMesh(helai, padiMat, rumpun.length), d = new THREE.Object3D();
    rumpun.forEach((q, i) => {
      d.position.copy(q);
      d.rotation.y = acak() * 6;
      d.scale.setScalar(0.8 + acak() * 0.5);
      d.updateMatrix();
      padi.setMatrixAt(i, d.matrix);
    });
    padi.computeBoundingSphere();
    group.add(padi);
    const orang = satukan([
      [new THREE.CylinderGeometry(0.06, 0.07, 2.2, 6).translate(0, 1.1, 0), 0x6e5540],
      [new THREE.CylinderGeometry(0.05, 0.05, 1.9, 6).rotateZ(Math.PI / 2).translate(0, 1.5, 0), 0x6e5540],
      [new THREE.BoxGeometry(0.75, 0.8, 0.3).translate(0, 1.35, 0), 0x9a4b3c],
      [new THREE.SphereGeometry(0.26, 9, 7).translate(0, 2.05, 0), 0xe0cfa0],
      [new THREE.ConeGeometry(0.55, 0.36, 10).translate(0, 2.4, 0), 0xc9a65a],
    ]);
    pasang(orang, SAWAH.x, SAWAH.z + 2.8, 1, 0.6);
  }

  // Rumpun bambu
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.5, r = i % 2 ? 4.2 : 2.6, bagian: [THREE.BufferGeometry, number][] = [];
    if (Math.cos(a + 0.6) < -0.8) continue; // pintu masuk
    for (let k = 0; k < 6; k++) {
      const h = 4 + acak() * 2.2, m = (acak() - 0.5) * 0.24, x = (acak() - 0.5) * 1.1, z = (acak() - 0.5) * 1.1;
      bagian.push([new THREE.CylinderGeometry(0.06, 0.09, h, 6).translate(0, h / 2, 0).rotateZ(m).translate(x, 0, z), k % 2 ? 0x7f9c4a : 0x92ad58]);
      bagian.push([new THREE.IcosahedronGeometry(0.6, 0).scale(1, 0.6, 1).translate(0, h, 0).rotateZ(m).translate(x, 0, z), 0x55803f]);
    }
    const x = BAMBU.x + Math.cos(a) * r, z = BAMBU.z + Math.sin(a) * r;
    pasang(satukan(bagian), x, z);
    rintangan.push({ x, z, r: 0.8 });
  }

  // Pos ronda dengan kentongan
  {
    const b: [THREE.BufferGeometry, number][] = [
      [new THREE.BoxGeometry(3, 0.3, 2.2).translate(0, 0.45, 0), 0x7a5d42], [new THREE.BoxGeometry(3, 1.1, 0.1).translate(0, 1.1, -1), 0x8a6a4a],
      [new THREE.ConeGeometry(2.5, 1.1, 4).rotateY(Math.PI / 4).scale(1, 1, 0.8).translate(0, 3, 0), 0x7c3f30],
      [new THREE.CylinderGeometry(0.16, 0.16, 0.8, 8).translate(1.1, 1.9, 1), 0xa47b4c],
    ];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.push([new THREE.BoxGeometry(0.14, 2.6, 0.14).translate(sx * 1.4, 1.3, sz), 0x5a4331]);
    const g = pasang(satukan(b), POS.x, POS.z, 1, 0.5);
    const papan = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 0.08), bahan());
    papan.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(papan.geometry.attributes.position.count * 3).fill(0.4), 3));
    papan.position.set(-0.2, 2.35, 1.08);
    tulisan(papan, 1.84, 0.46, 0.045, '#4a3626', [
      { teks: 'POS RONDA', y: 0.36, besar: 0.42, warna: '#f6e3b4' },
      { teks: 'yang jaga sudah meninggal', y: 0.78, besar: 0.22, warna: '#d8c08c' },
    ]);
    g.add(papan);
    rintangan.push({ x: POS.x, z: POS.z, r: 1.9 });
  }

  // Hutan tipis di luar desa, makin rapat ke tepi
  const rimbun = satukan([[new THREE.CylinderGeometry(0.15, 0.25, 1.6, 6).translate(0, 0.8, 0), 0x4a3626], [new THREE.ConeGeometry(1.05, 2, 6).translate(0, 2.2, 0), 0x2c5440], [new THREE.ConeGeometry(0.75, 1.5, 6).translate(0, 3.3, 0), 0x356349]]);
  const bulat = satukan([[new THREE.CylinderGeometry(0.16, 0.26, 1.9, 6).translate(0, 0.95, 0), 0x4a3626], [new THREE.IcosahedronGeometry(1.15, 0).translate(0, 2.6, 0), 0x3a6a42]]);
  const kering = satukan([[new THREE.CylinderGeometry(0.12, 0.25, 2, 6).translate(0, 1, 0), 0x4a3a2c], ...[0, 1, 2].map(i => [new THREE.CylinderGeometry(0.03, 0.08, 1.1, 5).translate(0, 0.5, 0).rotateZ(0.75).rotateY(i * 2.1).translate(0, 1.7, 0), 0x4a3a2c] as [THREE.BufferGeometry, number])]);
  const pohon: { x: number; z: number; g: THREE.Group; r: { x: number; z: number; r: number } }[] = [];
  for (let i = 0; i < 1400 && pohon.length < 170; i++) {
    const a = acak() * Math.PI * 2, d = 24 + Math.sqrt(acak()) * 46, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (terpakai(x, z, 1.2) || diSetapak(x, z, 2.4) || diTempat(x, z) || Math.hypot(x - 18, z - 30) < 12) continue;
    if (Object.values(DUSUN).some(q => Math.hypot(x - q.x, z - q.z) < q.r0 + 5) || Math.hypot(x - ALUN.x, z - ALUN.z) < ALUN.r + 3) continue;
    if (BUKIT.some(([bx, bz, r]) => Math.hypot(x - bx, z - bz) < r + 1) || pohon.some(q => Math.hypot(q.x - x, q.z - z) < 4)) continue;
    const s = 0.9 + acak() * 0.8, j = acak();
    const g = pasang(j < 0.5 ? rimbun : j < 0.8 ? bulat : kering, x, z, s, acak() * 6), r = { x, z, r: 0.6 };
    pohon.push({ x, z, g, r });
    rintangan.push(r);
  }

  const gelap = new THREE.Color(0x5a4c38), terang = new THREE.Color(0xa98a5f), airG = new THREE.Color(0x1d4a5e), airT = new THREE.Color(0x6fb3bd), padiG = new THREE.Color(0x56713a), padiT = new THREE.Color(0xa8c84e);
  return {
    group, rintangan, tinggi, pohon,
    setMalam(malam: number) {
      tanahMat.color.copy(terang).lerp(gelap, malam);
      airMat.color.copy(airT).lerp(airG, malam);
      padiMat.color.copy(padiT).lerp(padiG, malam);
    },
    /** jalan setapak tertutup salju tipis (musim Natal); dipanggil sesudah setMalam */
    setSalju(putih: THREE.Color, k: number) { tanahMat.color.lerp(putih, k); },
  };
}
