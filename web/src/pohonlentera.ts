// Lentera Pohon di tengah alun-alun (Update #10): pohon randu alas tua yang meranggas, batangnya berpilin
// dengan akar banir besar, dahan bengkok hampir tanpa daun, lentera tua bergelantungan, kain merah lusuh
// yang berkibar pelan, burung gagak bertengger, dan sesajen di kakinya. Lentera berkedip di malam hari.
import * as THREE from 'three';

const bahan = (color: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95, ...o });

/** Bagian yang bergerak tiap gambar (lentera, kain, gagak). */
const hidup: ((t: number) => void)[] = [];
export const animasiPohonLentera = (t: number) => { for (const f of hidup) f(t); };

export function buatPohonLentera(g: THREE.Group) {
  let seed = 53;
  const acak = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const kulit = bahan(0x3a2c22), kulitTua = bahan(0x2c221b), daun = bahan(0x1c2a22), kainMerah = bahan(0x7a1f1b, { side: THREE.DoubleSide });
  const pasang = (geo: THREE.BufferGeometry, m: THREE.Material, induk: THREE.Object3D = g) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = true;
    induk.add(o);
    return o;
  };
  /** Silinder dari titik a ke titik b (dahan, ruas batang). */
  const ruas = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, m = kulit) => {
    const d = b.clone().sub(a), o = pasang(new THREE.CylinderGeometry(r1, r0, d.length(), 6), m);
    o.position.copy(a).addScaledVector(d, 0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return o;
  };

  // batang berpilin: ruas-ruas yang bergeser sedikit
  const batang = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.15, 1.4, 0.1), new THREE.Vector3(-0.1, 2.7, -0.05), new THREE.Vector3(0.2, 3.9, 0.15), new THREE.Vector3(0, 4.8, 0)];
  const tebal = [0.95, 0.75, 0.62, 0.5, 0.38];
  for (let i = 0; i < batang.length - 1; i++) ruas(batang[i], batang[i + 1], tebal[i], tebal[i + 1]);
  // akar banir (sirip besar di kaki batang)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, o = pasang(new THREE.BoxGeometry(2.2, 1.4, 0.22), kulitTua);
    o.position.set(Math.cos(a) * 0.9, 0.45, Math.sin(a) * 0.9);
    o.rotation.y = -a;
    o.scale.set(1, 0.8 + acak() * 0.4, 1);
    // ujung luarnya direndahkan supaya sirip meruncing ke tanah
    const p = o.geometry.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) if (p.getX(k) > 0 && p.getY(k) > 0) p.setY(k, -0.5);
    p.needsUpdate = true;
    o.geometry.computeVertexNormals();
  }
  // kain merah lusuh melilit batang
  const lilit = pasang(new THREE.CylinderGeometry(0.72, 0.78, 0.45, 8, 1, true), kainMerah);
  lilit.position.set(0.05, 1.5, 0.05);

  // dahan bengkok hampir gundul
  const ujung: THREE.Vector3[] = [];
  const DAHAN = 6;
  for (let i = 0; i < DAHAN; i++) {
    const a = (i / DAHAN) * Math.PI * 2 + acak() * 0.5, mulai = batang[3 + (i % 2)].clone();
    const tengah = mulai.clone().add(new THREE.Vector3(Math.cos(a) * 1.5, 0.9 + acak() * 0.6, Math.sin(a) * 1.5));
    const akhir = tengah.clone().add(new THREE.Vector3(Math.cos(a + 0.5) * 1.5, 0.2 + acak() * 0.9, Math.sin(a + 0.5) * 1.5));
    ruas(mulai, tengah, 0.26, 0.17);
    ruas(tengah, akhir, 0.17, 0.06);
    // ranting kecil seperti jari
    for (let k = 0; k < 2; k++) {
      const b = (k ? 1 : -1) * 0.8, ranting = akhir.clone().add(new THREE.Vector3(Math.cos(a + b) * 0.8, 0.4 + acak() * 0.5, Math.sin(a + b) * 0.8));
      ruas(akhir, ranting, 0.06, 0.02, kulitTua);
    }
    ujung.push(tengah, akhir);
  }
  // sedikit daun gelap, sisanya meranggas
  for (const k of [1, 4, 9, 11]) for (let j = 0; j < 3; j++) {
    const o = pasang(new THREE.IcosahedronGeometry(0.28 + acak() * 0.18, 0), daun);
    o.position.copy(ujung[k]).add(new THREE.Vector3((acak() - 0.5) * 0.9, 0.15 + acak() * 0.4, (acak() - 0.5) * 0.9));
  }

  // lentera tua yang bergelantungan dan berayun
  const lenteraMat: THREE.MeshStandardMaterial[] = [];
  const tali = bahan(0x1f1a16), rangka = bahan(0x2a211a);
  [0, 2, 3, 6, 7, 10, 11].forEach((k, n) => {
    const titik = ujung[k], panjang = 0.7 + acak() * 1.1, ayun = new THREE.Group();
    ayun.position.copy(titik);
    g.add(ayun);
    const t = pasang(new THREE.CylinderGeometry(0.015, 0.015, panjang, 3), tali, ayun);
    t.position.y = -panjang / 2;
    const m = new THREE.MeshStandardMaterial({ color: 0x9a2f22, emissive: 0xff6a2a, emissiveIntensity: 0.8, roughness: 0.6 });
    lenteraMat.push(m);
    const badan = pasang(new THREE.CylinderGeometry(0.17, 0.2, 0.42, 6), m, ayun);
    badan.position.y = -panjang - 0.21;
    for (const y of [-panjang, -panjang - 0.42]) { const c = pasang(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 6), rangka, ayun); c.position.y = y; }
    const fase = acak() * 6, laju = 1.1 + acak() * 0.6;
    hidup.push(t => {
      ayun.rotation.z = Math.sin(t * laju + fase) * 0.09;
      ayun.rotation.x = Math.sin(t * laju * 0.7 + fase * 2) * 0.06;
      // nyala lilin yang tidak rata: sesekali hampir padam
      const kedip = 0.75 + Math.sin(t * 9 + n * 3) * 0.12 + Math.sin(t * 23 + n) * 0.08 - (Math.sin(t * 0.8 + n * 1.7) > 0.96 ? 0.6 : 0);
      m.emissiveIntensity = 0.8 * kedip;
    });
  });

  // kain merah sobek yang menggantung dari dahan dan berkibar
  [1, 5, 8, 9].forEach(k => {
    const ayun = new THREE.Group(), panjang = 1 + acak() * 0.8;
    ayun.position.copy(ujung[k]);
    ayun.rotation.y = acak() * 6;
    g.add(ayun);
    const kain = pasang(new THREE.PlaneGeometry(0.22, panjang, 1, 4), kainMerah, ayun);
    kain.position.y = -panjang / 2;
    const fase = acak() * 6;
    hidup.push(t => { ayun.rotation.z = Math.sin(t * 1.6 + fase) * 0.22; ayun.rotation.x = Math.sin(t * 1.1 + fase) * 0.12; });
  });

  // dua gagak bertengger, kepalanya menoleh
  const hitam = bahan(0x111214), paruh = bahan(0x3a3a3a);
  [5, 2].forEach((k, n) => {
    const gagak = new THREE.Group();
    gagak.position.copy(ujung[k]).add(new THREE.Vector3(0, 0.18, 0));
    gagak.rotation.y = n * 2.4;
    g.add(gagak);
    const badan = pasang(new THREE.SphereGeometry(0.2, 6, 5), hitam, gagak);
    badan.scale.set(0.9, 0.85, 1.5);
    badan.position.y = 0.15;
    const ekor = pasang(new THREE.BoxGeometry(0.14, 0.04, 0.3), hitam, gagak);
    ekor.position.set(0, 0.12, -0.38);
    ekor.rotation.x = -0.4;
    const kepala = new THREE.Group();
    kepala.position.set(0, 0.36, 0.22);
    gagak.add(kepala);
    pasang(new THREE.SphereGeometry(0.12, 6, 5), hitam, kepala);
    const p = pasang(new THREE.ConeGeometry(0.04, 0.16, 4), paruh, kepala);
    p.rotation.x = Math.PI / 2;
    p.position.z = 0.14;
    const mata = pasang(new THREE.SphereGeometry(0.022, 4, 3), new THREE.MeshBasicMaterial({ color: 0xd94a2a }), kepala);
    mata.position.set(0.07, 0.03, 0.07);
    hidup.push(t => { kepala.rotation.y = Math.sin(t * 0.7 + n * 3) > 0.3 ? 0.9 : Math.sin(t * 0.7 + n * 3) < -0.5 ? -0.8 : 0; });
  });

  // sesajen di kaki pohon: tampah bunga dan dupa
  const tampah = pasang(new THREE.CylinderGeometry(0.42, 0.38, 0.06, 10), bahan(0x9a7b4f));
  tampah.position.set(0.4, 0.08, 1.75);
  for (let i = 0; i < 7; i++) {
    const b = pasang(new THREE.SphereGeometry(0.07, 5, 4), bahan([0xf3efe2, 0xd8443a, 0xf0c24a][i % 3]));
    b.position.set(0.4 + Math.cos(i) * 0.22, 0.14, 1.75 + Math.sin(i) * 0.22);
  }
  const dupa = pasang(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 3), bahan(0x5a3d2a));
  dupa.position.set(-0.15, 0.25, 1.85);
  const bara = pasang(new THREE.SphereGeometry(0.03, 4, 3), new THREE.MeshBasicMaterial({ color: 0xff6a2a }));
  bara.position.set(-0.15, 0.5, 1.85);

  // satu lampu sungguhan saja (ringan untuk HP), di tengah gugus lentera
  return new THREE.Vector3(0.3, 3.6, 0.3);
}
