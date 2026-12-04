// Hewan desa. Siang: ayam, kambing, burung, kupu-kupu. Malam: burung hantu dan kelelawar. Kucing hitam selalu ada.
import * as THREE from 'three';
import { bola, glow, lengan, m, mesh } from './hantu3d';

type Waktu = 'siang' | 'malam' | 'selalu';
interface Hewan { group: THREE.Group; waktu: Waktu; animate: (t: number) => void }

const mataHitam = () => new THREE.MeshBasicMaterial({ color: 0x161214 });

function ayam(x: number, z: number, f: number, warna: number): Hewan {
  const g = new THREE.Group(), b = new THREE.Group(), k = new THREE.Group();
  const bulu = m(warna), merah = m(0xd8402f), kuning = m(0xf0b030);
  mesh(b, bola(0.3), bulu, [0, 0.42, 0], [0.85, 0.9, 1.15]);
  for (const s of [-1, 0, 1]) mesh(b, new THREE.ConeGeometry(0.09, 0.36, 8), m(0x3f5c4a), [s * 0.08, 0.64, -0.34], [1, 1, 0.6], [-0.7, 0, -s * 0.25]);
  for (const s of [-1, 1]) {
    mesh(b, bola(0.17), bulu, [s * 0.25, 0.43, -0.02], [0.35, 0.8, 1.2]);
    mesh(g, new THREE.CylinderGeometry(0.022, 0.022, 0.2, 6), kuning, [s * 0.1, 0.1, 0]);
  }
  k.position.set(0, 0.66, 0.24);
  mesh(k, bola(0.17), bulu, [0, 0.08, 0]);
  mesh(k, new THREE.ConeGeometry(0.06, 0.14, 8), kuning, [0, 0.06, 0.2], [1, 1, 1], [Math.PI / 2, 0, 0]);
  for (const i of [-1, 0, 1]) mesh(k, bola(0.05), merah, [0, 0.26 - Math.abs(i) * 0.02, i * 0.07]);
  mesh(k, bola(0.045), merah, [0, -0.04, 0.15], [0.7, 1.3, 0.7]);
  for (const s of [-1, 1]) mesh(k, bola(0.026), mataHitam(), [s * 0.12, 0.11, 0.1]);
  b.add(k);
  g.add(b);
  return { group: g, waktu: 'siang', animate: t => {
    const a = t * 0.22 + f;
    g.position.set(x + Math.cos(a) * 1.1, 0, z + Math.sin(a * 1.3) * 0.9);
    g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a * 1.3) * 1.06);
    k.rotation.x = Math.sin(t * 1.1 + f) > 0.2 ? 0.9 + Math.sin(t * 11) * 0.35 : 0; // mematuk
  } };
}

function kambing(): Hewan {
  const g = new THREE.Group(), k = new THREE.Group();
  const bulu = m(0xf0e6d4), coklat = m(0x8d6240);
  mesh(g, bola(0.48), bulu, [0, 0.82, 0], [0.82, 0.85, 1.25]);
  mesh(g, bola(0.3), coklat, [0.12, 0.95, -0.3], [0.95, 0.8, 0.9]);
  for (const x of [-0.22, 0.22]) for (const z of [-0.34, 0.34]) mesh(g, new THREE.CylinderGeometry(0.075, 0.06, 0.55, 8), coklat, [x, 0.27, z]);
  k.position.set(0, 1.15, 0.6);
  mesh(k, bola(0.26), bulu, [0, 0.08, 0.06], [0.85, 0.95, 1.1]);
  mesh(k, bola(0.16), coklat, [0, -0.02, 0.28], [0.9, 0.8, 0.9]);
  mesh(k, new THREE.ConeGeometry(0.05, 0.2, 8), bulu, [0, -0.2, 0.26], [1, 1, 1], [Math.PI, 0, 0]);
  for (const s of [-1, 1]) {
    mesh(k, new THREE.ConeGeometry(0.05, 0.3, 8), m(0x5a4a3a), [s * 0.1, 0.4, -0.05], [1, 1, 1], [-0.45, 0, -s * 0.15]);
    mesh(k, bola(0.1), coklat, [s * 0.28, 0.12, -0.02], [1.4, 0.45, 0.8], [0, 0, -s * 0.5]);
    mesh(k, bola(0.04), mataHitam(), [s * 0.17, 0.13, 0.23]);
  }
  g.add(k);
  g.position.set(-3.5, 0, 12.5);
  g.rotation.y = 1;
  return { group: g, waktu: 'siang', animate: t => {
    k.rotation.x = Math.sin(t * 0.4) > 0 ? 0.75 + Math.sin(t * 5) * 0.06 : Math.sin(t * 5) * 0.04;
  } };
}

export function kucing(): Hewan {
  const g = new THREE.Group(), k = new THREE.Group(), e = new THREE.Group();
  const bulu = m(0x24212b, { roughness: 0.6 }), mata = glow(0xf6d04a, 0.9);
  mesh(g, bola(0.3), bulu, [0, 0.32, 0], [0.85, 1.15, 0.95]);
  for (const s of [-1, 1]) mesh(g, bola(0.09), bulu, [s * 0.12, 0.07, 0.24], [1, 0.7, 1.3]);
  k.position.set(0, 0.8, 0.08);
  mesh(k, bola(0.29), bulu, [0, 0, 0], [1.1, 0.95, 0.95]);
  const bolaMata: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    mesh(k, new THREE.ConeGeometry(0.1, 0.2, 4), bulu, [s * 0.18, 0.28, 0], [1, 1, 0.6], [0, 0, -s * 0.2]);
    bolaMata.push(mesh(k, bola(0.07), mata, [s * 0.12, 0.03, 0.24], [1, 1.15, 0.5]));
    mesh(k, bola(0.03), mataHitam(), [s * 0.12, 0.03, 0.275], [0.6, 1.7, 0.5]);
  }
  mesh(k, bola(0.026), m(0xe58f95), [0, -0.06, 0.28]);
  g.add(k);
  e.position.set(0, 0.12, -0.26);
  lengan(e, [0, 0, 0], [0.22, 0.14, -0.2], 0.055, bulu);
  lengan(e, [0.22, 0.14, -0.2], [0.24, 0.48, -0.24], 0.05, bulu);
  g.add(e);
  g.position.set(-2.8, 0, 8.2);
  g.rotation.y = 0.7;
  return { group: g, waktu: 'selalu', animate: t => {
    e.rotation.y = Math.sin(t * 1.4) * 0.5;
    k.rotation.y = Math.sin(t * 0.5) * 0.5;
    bolaMata.forEach(o => (o.scale.y = t % 4.3 < 0.14 ? 0.1 : 1.15));
  } };
}

function burungHantu(): Hewan {
  const g = new THREE.Group(), k = new THREE.Group();
  const bulu = m(0x80603f), muda = m(0xd9bd91);
  mesh(g, new THREE.CylinderGeometry(0.13, 0.19, 2, 7), m(0x3b2a1e, { flatShading: true }), [0, 1, 0]); // tunggul tempat bertengger
  mesh(g, bola(0.28), bulu, [0, 2.26, 0], [0.95, 1.2, 0.9]);
  mesh(g, bola(0.2), muda, [0, 2.22, 0.13], [0.9, 1.2, 0.7]);
  for (const s of [-1, 1]) mesh(g, bola(0.17), bulu, [s * 0.24, 2.24, -0.02], [0.4, 1.35, 0.8]);
  k.position.y = 2.68;
  mesh(k, bola(0.27), bulu, [0, 0, 0], [1.1, 0.9, 0.95]);
  for (const s of [-1, 1]) {
    mesh(k, bola(0.12), muda, [s * 0.12, 0.02, 0.19], [1, 1, 0.5]);
    mesh(k, bola(0.085), glow(0xffc63a, 0.9), [s * 0.12, 0.02, 0.23], [1, 1, 0.5]);
    mesh(k, bola(0.042), mataHitam(), [s * 0.12, 0.02, 0.27], [1, 1, 0.5]);
    mesh(k, new THREE.ConeGeometry(0.06, 0.17, 6), bulu, [s * 0.19, 0.25, 0], [1, 1, 1], [0, 0, -s * 0.35]);
  }
  mesh(k, new THREE.ConeGeometry(0.04, 0.1, 6), m(0xe0a040), [0, -0.06, 0.28], [1, 1, 1], [Math.PI, 0, 0]);
  g.add(k);
  g.position.set(-3.2, 0, 4.8);
  g.rotation.y = 0.6;
  return { group: g, waktu: 'malam', animate: t => {
    k.rotation.y = Math.sin(t * 0.6) > 0.3 ? 1.1 : Math.sin(t * 0.6) < -0.3 ? -1.1 : 0;
  } };
}

/** Kawanan terbang: burung (siang) atau kelelawar (malam), masing-masing dua sayap yang mengepak. */
function kawanan(waktu: Waktu, warna: number, jumlah: number, tinggi: number, jari: number, cepat: number): Hewan {
  const g = new THREE.Group();
  const bahan = m(warna, { side: THREE.DoubleSide, flatShading: true });
  const sayap = new THREE.BufferGeometry();
  sayap.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.16, 0, 0, -0.16, 0.62, 0, -0.14], 3));
  sayap.computeVertexNormals();
  const anggota = Array.from({ length: jumlah }, () => {
    const o = new THREE.Group();
    mesh(o, bola(0.09), bahan, [0, 0, 0], [0.8, 0.8, 2]);
    const kn = mesh(o, sayap, bahan), kr = mesh(o, sayap, bahan, [0, 0, 0], [-1, 1, 1]);
    g.add(o);
    return { o, kn, kr };
  });
  return { group: g, waktu, animate: t => anggota.forEach(({ o, kn, kr }, i) => {
    const a = t * cepat + i * 0.35 + (i % 2) * 0.2;
    const r = jari + (i % 3) * 1.4;
    o.position.set(Math.cos(a) * r, tinggi + Math.sin(t * 1.2 + i) * 0.7 + (i % 3) * 0.5, Math.sin(a) * r);
    o.rotation.y = -a;
    const kepak = Math.sin(t * (waktu === 'malam' ? 17 : 9) + i) * 0.75;
    kn.rotation.z = kepak;
    kr.rotation.z = -kepak;
  }) };
}

function kupu(x: number, z: number, warna: number, f: number): Hewan {
  const g = new THREE.Group();
  const bahan = m(warna, { side: THREE.DoubleSide, emissive: warna, emissiveIntensity: 0.25 });
  const geo = new THREE.CircleGeometry(0.15, 12);
  const sisi = [-1, 1].map(s => {
    const p = new THREE.Group();
    mesh(p, geo, bahan, [s * 0.14, 0, 0], [1, 1.2, 1], [-Math.PI / 2, 0, 0]);
    g.add(p);
    return p;
  });
  return { group: g, waktu: 'siang', animate: t => {
    g.position.set(x + Math.sin(t * 0.5 + f) * 2, 1 + Math.sin(t * 1.7 + f) * 0.35, z + Math.cos(t * 0.37 + f) * 2);
    g.rotation.y = t * 0.5 + f;
    sisi.forEach((p, i) => (p.rotation.z = (i ? 1 : -1) * Math.abs(Math.sin(t * 9 + f)) * 1.2));
  } };
}

export function buatHewan() {
  const semua: Hewan[] = [
    ayam(11.5, 7.5, 0, 0xf6efe0), ayam(12.5, 6.5, 2.2, 0xc9763a), ayam(10.6, 8.6, 4.1, 0x5a4636),
    kambing(), kucing(), burungHantu(),
    kupu(1, 12, 0xffa24d, 0), kupu(9, 4, 0x8fc7ff, 2), kupu(-2, 6, 0xf7e27a, 4),
    kawanan('siang', 0x4a5a66, 7, 10, 13, 0.16),
    kawanan('malam', 0x2c2838, 6, 5.5, 8, 0.42),
  ];
  const group = new THREE.Group();
  semua.forEach(h => group.add(h.group));
  return {
    group,
    kucing: semua[4].group,
    /** malam = 0 (terang) sampai 1 (gelap) */
    setMalam: (malam: number) => semua.forEach(h => (h.group.visible = h.waktu === 'selalu' || (h.waktu === 'malam') === malam > 0.5)),
    animate: (t: number) => semua.forEach(h => { if (h.group.visible) h.animate(t); }),
  };
}
