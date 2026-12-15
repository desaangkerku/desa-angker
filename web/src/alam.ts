// Pemandangan tetap desa: jalan raya berlumut, danau, kuburan kecil, rumput, batu, dan jamur.
// Bukan spot pilihan netizen; bagian tengah desa (kira-kira -12..12) sengaja dibiarkan lapang untuk usulan mereka.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tulisan } from './papan';
import { GAPURA, STUDIO, diJalur, diSungai } from './tataletak';

const batu = (c: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.95, ...extra });

export const DANAU = { x: 17, z: -1.5, r: 5.6 };
export const KUBURAN = [{ x: -12.5, z: 11, n: 8 }, { x: -5.5, z: -7.6, n: 3 }];
export const RAMBU = { x: -5.2, z: 14 };
/** letak buluh di tepi danau (diisi buatAlam), supaya kamera video tidak membidik dari balik buluh */
export const BULUH: { x: number; z: number; h: number }[] = [];
const LEBAR = 5.4;
/** garis tengah jalan raya di depan gerbang desa */
const tengahJalan = (x: number) => 17.8 - Math.sin(x * 0.07) * 1.2;
/** tepi danau yang tidak bulat sempurna */
const tepi = (a: number) => DANAU.r + Math.sin(a * 2 + 0.6) * 0.55 + Math.sin(a * 5) * 0.3;

/** true bila titik ini dipakai jalan raya, danau, sungai, atau kuburan */
export function terpakai(x: number, z: number, jarak = 0) {
  return Math.abs(z - tengahJalan(x)) < LEBAR / 2 + jarak
    || diSungai(x, z, 0.6 + jarak)
    || Math.hypot(x - DANAU.x, z - DANAU.z) < DANAU.r + 0.9 + jarak
    || KUBURAN.some(k => Math.hypot(x - k.x, z - k.z) < (k.n > 4 ? 3.8 : 1.9) + jarak)
    || Math.hypot(x - GAPURA.x, z - GAPURA.z) < 3 + jarak
    || Math.hypot(x - STUDIO.x, z - STUDIO.z) < STUDIO.r + jarak;
}

/** Aspal retak dengan marka pudar dan bercak lumut; gambar ini berulang sepanjang jalan. */
function aspal(acak: () => number) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = '#6a6d68';
  x.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = acak() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)';
    x.fillRect(acak() * 1024, acak() * 256, 2 + acak() * 3, 2 + acak() * 3);
  }
  x.fillStyle = 'rgba(236,231,205,.75)';
  for (let i = 0; i < 8; i++) if (i !== 2 && i !== 6) x.fillRect(i * 128 + 20, 122, i === 4 ? 40 : 76, 11);
  x.fillStyle = 'rgba(236,231,205,.4)';
  x.fillRect(0, 26, 1024, 5);
  x.fillRect(0, 225, 1024, 5);
  x.strokeStyle = 'rgba(28,30,28,.85)';
  for (let i = 0; i < 16; i++) { // retakan
    let px = acak() * 1024, py = acak() * 256;
    x.lineWidth = 1.5 + acak() * 2.5;
    x.beginPath();
    x.moveTo(px, py);
    for (let k = 0; k < 7; k++) x.lineTo((px += (acak() - 0.4) * 46), (py += (acak() - 0.5) * 50));
    x.stroke();
  }
  const bercak = (px: number, py: number, r: number, w: string) => {
    x.fillStyle = w;
    x.beginPath();
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2, d = r * (0.65 + acak() * 0.5);
      x.lineTo(px + Math.cos(a) * d * 1.5, py + Math.sin(a) * d);
    }
    x.fill();
  };
  for (let i = 0; i < 46; i++) { // lumut paling tebal di kedua tepi
    const pinggir = i % 3 !== 0, atas = acak() > 0.5, r = 8 + acak() * 24;
    const px = 50 + acak() * 924, py = pinggir ? (atas ? acak() * 46 : 256 - acak() * 46) : 60 + acak() * 136;
    bercak(px, py, r, 'rgba(82,112,48,.7)');
    bercak(px, py, r * 0.6, 'rgba(118,150,62,.75)');
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function buatAlam() {
  const group = new THREE.Group();
  const rintangan: { x: number; z: number; r: number }[] = [];
  /** benda tinggi yang perlu memudar bila menutupi arwah */
  const tinggi: THREE.Group[] = [];
  let seed = 41;
  const acak = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const tambah = (p: THREE.Object3D, geo: THREE.BufferGeometry, bahan: THREE.Material, x = 0, y = 0, z = 0, bayang = true) => {
    const o = new THREE.Mesh(geo, bahan);
    o.position.set(x, y, z);
    o.castShadow = bayang;
    o.receiveShadow = true;
    p.add(o);
    return o;
  };
  /** Banyak benda kembar dalam satu kali gambar, supaya tetap ringan di HP. */
  const tabur = (geo: THREE.BufferGeometry, bahan: THREE.Material, daftar: { x: number; y?: number; z: number; s?: number | [number, number, number]; r?: [number, number, number] }[], bayang = true) => {
    const o = new THREE.InstancedMesh(geo, bahan, daftar.length), d = new THREE.Object3D();
    daftar.forEach((t, i) => {
      d.position.set(t.x, t.y ?? 0, t.z);
      d.rotation.set(...(t.r ?? [0, 0, 0]));
      if (Array.isArray(t.s)) d.scale.set(...t.s); else d.scale.setScalar(t.s ?? 1);
      d.updateMatrix();
      o.setMatrixAt(i, d.matrix);
    });
    o.castShadow = bayang;
    o.receiveShadow = true;
    o.computeBoundingSphere();
    group.add(o);
    return o;
  };
  const datar = (geo: THREE.BufferGeometry) => geo.rotateX(-Math.PI / 2);
  const lumut = batu(0x6f9440), besi = batu(0x7d6a58), kayu = batu(0x6e5540);

  // ---------- Jalan raya ----------
  {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], N = 206;
    for (let i = 0; i <= N; i++) {
      const x = -154.5 + (309 * i) / N, z = tengahJalan(x);
      for (const s of [-1, 1]) {
        pos.push(x, 0.035, z + s * (LEBAR / 2 + Math.sin(i * 2.3 + s) * 0.16));
        uv.push(x / 21.6, s < 0 ? 1 : 0);
      }
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    tambah(group, geo, new THREE.MeshStandardMaterial({ map: aspal(acak), roughness: 0.95 }), 0, 0, 0, false);

    const gumpal = [];
    for (let i = 0; i < 190; i++) {
      const x = -40 + acak() * 80, s = acak() > 0.5 ? 1 : -1, pinggir = i % 4 !== 0, u = 0.16 + acak() * 0.34;
      if (s < 0 && Math.abs(x) < 2.2) continue; // mulut jalan desa tetap terbuka
      gumpal.push({ x, y: 0.02, z: tengahJalan(x) + s * (pinggir ? LEBAR / 2 - 0.1 + acak() * 0.5 : acak() * 2), s: [u * 1.5, u * 0.3, u] as [number, number, number], r: [0, acak() * 3, 0] as [number, number, number] });
    }
    tabur(new THREE.IcosahedronGeometry(1, 1), lumut, gumpal, false);

    // pagar pembatas berkarat di seberang desa, sebagian rebah
    const tiang = [], palang = [];
    for (let x = -24; x <= 26; x += 2.6) {
      if (acak() < 0.12) continue;
      const bukaan = Math.abs(x) < 2.2; // jalan setapak menyeberang di sini
      const z = tengahJalan(x) + LEBAR / 2 + 0.5, miring = acak() < 0.25 ? 0.5 : (acak() - 0.5) * 0.16;
      if (!bukaan) tiang.push({ x, y: 0.35, z, r: [miring, 0, 0] as [number, number, number] });
      const serong = (acak() - 0.5) * 0.1;
      if (!bukaan) palang.push({ x: x + 1.2, y: 0.58 - Math.abs(miring) * 0.3, z: z + miring * 0.4, r: [miring, 0.084 * Math.cos(x * 0.07), serong] as [number, number, number] });
    }
    tabur(new THREE.BoxGeometry(0.12, 0.8, 0.12), besi, tiang);
    tabur(new THREE.BoxGeometry(2.5, 0.24, 0.07), batu(0x9a8f82), palang);

    // rambu miring
    const rambu = new THREE.Group();
    rambu.position.set(RAMBU.x, 0, RAMBU.z);
    rambu.rotation.set(0, 0.45, 0.09);
    for (const s of [-1, 1]) tambah(rambu, new THREE.CylinderGeometry(0.06, 0.06, 2.7, 6), besi, s * 0.95, 1.35, 0);
    const muka = tambah(rambu, new THREE.BoxGeometry(2.7, 1.15, 0.08), batu(0x2f6b4d), 0, 2.2, 0.08);
    tulisan(muka, 2.6, 1.06, 0.045, '#2c6a4b', [
      { teks: 'KOTA  13 km  →', y: 0.27, besar: 0.25, warna: '#eef3e6' },
      { teks: 'DESA ANGKER  ↑', y: 0.58, besar: 0.25, warna: '#eef3e6' },
      { teks: 'putar balik kalau masih hidup', y: 0.85, besar: 0.13, warna: '#cfe0b0' },
    ]);
    tambah(rambu, new THREE.IcosahedronGeometry(0.3, 1), lumut, -1.15, 2.8, 0.08).scale.set(1.4, 0.45, 0.6);
    tambah(rambu, new THREE.IcosahedronGeometry(0.3, 1), lumut, 1, 0.08, 0).scale.set(1.5, 0.5, 1.2);
    group.add(rambu);
    tinggi.push(rambu);
    rintangan.push({ x: RAMBU.x, z: RAMBU.z, r: 0.9 });
  }

  // ---------- Danau ----------
  const airMat = new THREE.MeshStandardMaterial({ color: 0x3f8fa0, flatShading: true, roughness: 0.22, metalness: 0.1 });
  const cincin = 9, ruas = 34, titikAir: number[] = [0, 0, 0], idxAir: number[] = [];
  for (let r = 1; r <= cincin; r++) for (let i = 0; i < ruas; i++) {
    const a = (i / ruas) * Math.PI * 2, d = (tepi(a) * r) / cincin;
    titikAir.push(Math.cos(a) * d, 0, Math.sin(a) * d);
    const j = (i + 1) % ruas, b = 1 + (r - 1) * ruas;
    if (r === 1) idxAir.push(0, b + j, b + i);
    else idxAir.push(b - ruas + i, b - ruas + j, b + i, b - ruas + j, b + j, b + i);
  }
  const airGeo = new THREE.BufferGeometry();
  airGeo.setAttribute('position', new THREE.Float32BufferAttribute(titikAir, 3));
  airGeo.setIndex(idxAir);
  airGeo.computeVertexNormals();
  const riak: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  const teratai = new THREE.Group(), perahu = new THREE.Group();
  {
    const danau = new THREE.Group();
    danau.position.set(DANAU.x, 0, DANAU.z);
    group.add(danau);
    const lumpur = new THREE.Shape();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2, d = tepi(a) + 0.6 + Math.sin(a * 7) * 0.12;
      if (i) lumpur.lineTo(Math.cos(a) * d, -Math.sin(a) * d); else lumpur.moveTo(Math.cos(a) * d, -Math.sin(a) * d);
    }
    tambah(danau, datar(new THREE.ShapeGeometry(lumpur)), batu(0x7a6a4c), 0, 0.03, 0, false);
    tambah(danau, airGeo, airMat, 0, 0.14, 0, false); // di atas lumpur walau ombak sedang rendah

    for (let i = 0; i < 4; i++) {
      const o = new THREE.Mesh(datar(new THREE.RingGeometry(0.9, 1, 28)), new THREE.MeshBasicMaterial({ color: 0xd8f4f2, transparent: true, depthWrite: false }));
      const a = i * 2.2 + 0.4, d = 1.2 + (i % 3) * 1.1;
      o.position.set(Math.cos(a) * d, 0.21, Math.sin(a) * d);
      danau.add(o);
      riak.push(o);
    }
    // daun teratai, sebagian berbunga
    teratai.position.y = 0.21;
    danau.add(teratai);
    const daun = batu(0x5f9a4a, { side: THREE.DoubleSide }), bunga = batu(0xf3b7cf);
    for (let i = 0; i < 11; i++) {
      const a = 1.5 + i * 0.36 + acak() * 0.2, d = 3.2 + acak() * 1.5, r = 0.28 + acak() * 0.24;
      tambah(teratai, datar(new THREE.CircleGeometry(r, 14, 0.3, 5.7)), daun, Math.cos(a) * d, 0.01 * i * 0.2, Math.sin(a) * d, false).rotation.y = acak() * 6;
      if (i % 4 === 0) tambah(teratai, new THREE.ConeGeometry(0.16, 0.22, 7, 1, true).rotateX(Math.PI), bunga, Math.cos(a) * d, 0.15, Math.sin(a) * d);
    }
    // dermaga lapuk menghadap desa
    const dermaga = new THREE.Group();
    dermaga.position.set(-DANAU.r - 0.9, 0, 1);
    for (let i = 0; i < 9; i++) if (i !== 5) tambah(dermaga, new THREE.BoxGeometry(0.36, 0.08, 1.15), kayu, i * 0.43, 0.42 - (i > 6 ? (i - 6) * 0.07 : 0), 0).rotation.set((acak() - 0.5) * 0.09, (acak() - 0.5) * 0.12, 0);
    for (const x of [0.1, 1.7, 3.2]) for (const s of [-1, 1]) tambah(dermaga, new THREE.CylinderGeometry(0.07, 0.08, 0.9, 6), batu(0x4c3a2c), x, 0.28, s * 0.55);
    danau.add(dermaga);
    // perahu kecil setengah karam
    perahu.position.set(1.4, 0.2, 2.1);
    perahu.rotation.set(0.12, 0.7, 0.16);
    const lambung = new THREE.Shape([[-1.15, 0], [-0.7, 0.42], [0.6, 0.42], [1.3, 0], [0.6, -0.42], [-0.7, -0.42]].map(([a, b]) => new THREE.Vector2(a, b)));
    lambung.holes.push(new THREE.Path([[-0.9, 0], [-0.58, 0.3], [0.52, 0.3], [1.02, 0], [0.52, -0.3], [-0.58, -0.3]].map(([a, b]) => new THREE.Vector2(a, b))));
    tambah(perahu, datar(new THREE.ExtrudeGeometry(lambung, { depth: 0.36, bevelEnabled: false })), batu(0x8a5d3c), 0, -0.08, 0);
    tambah(perahu, new THREE.BoxGeometry(0.22, 0.05, 0.7), kayu, -0.1, 0.2, 0);
    danau.add(perahu);

    const tepian = [], buluh = [], ekor = [];
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + acak() * 0.15, d = tepi(a) + 0.45;
      if (Math.cos(a) < -0.9) continue; // jalan masuk dermaga
      const u = 0.16 + acak() * 0.3;
      tepian.push({ x: DANAU.x + Math.cos(a) * d, y: u * 0.3, z: DANAU.z + Math.sin(a) * d, s: [u * 1.3, u * 0.8, u] as [number, number, number], r: [acak(), acak() * 3, acak()] as [number, number, number] });
    }
    for (const pusat of [0.4, 2.4, 4.1, 5.3]) for (let i = 0; i < 8; i++) {
      const a = pusat + (acak() - 0.5) * 0.42, d = tepi(a) - 0.1 + acak() * 0.5, h = 0.8 + acak() * 0.7, x = DANAU.x + Math.cos(a) * d, z = DANAU.z + Math.sin(a) * d;
      buluh.push({ x, y: h / 2, z, s: [1, h, 1] as [number, number, number] });
      ekor.push({ x, y: h, z });
      BULUH.push({ x, z, h });
    }
    tabur(new THREE.DodecahedronGeometry(1), batu(0x8b928c), tepian);
    tabur(new THREE.CylinderGeometry(0.02, 0.035, 1, 5), batu(0x6d8f47), buluh);
    tabur(new THREE.CapsuleGeometry(0.055, 0.2, 3, 7), batu(0x6b4526), ekor);
    rintangan.push({ x: DANAU.x, z: DANAU.z, r: DANAU.r + 0.35 });
  }

  // ---------- Kuburan kecil (polos: tanpa nama dan tanpa simbol agama) ----------
  // Makamnya bukan rintangan: arwah boleh melayang di atasnya, supaya tidak tersangkut di sela-selanya.
  const lilin: THREE.MeshBasicMaterial[] = [];
  {
    const gundukan = [], bingkai = [], nisan = [], nisanKecil = [], hijau = [], badanLilin = [], api = [];
    for (const k of KUBURAN) for (let i = 0; i < k.n; i++) {
      const kolom = k.n > 4 ? 4 : k.n, x = k.x + ((i % kolom) - (kolom - 1) / 2) * 1.45 + (acak() - 0.5) * 0.22, z = k.z + (k.n > 4 ? (Math.floor(i / 4) - 0.5) * 2.5 : 0) + (acak() - 0.5) * 0.3;
      const condong = (acak() - 0.5) * 0.3, u = 0.8 + acak() * 0.25;
      bingkai.push({ x, y: 0.07, z, s: u });
      gundukan.push({ x, y: 0.1, z, s: [0.36 * u, 0.2, 0.72 * u] as [number, number, number] });
      nisan.push({ x, y: 0.36 * u, z: z - 0.82 * u, s: u, r: [condong * 0.5, 0, condong] as [number, number, number] });
      nisanKecil.push({ x, y: 0.2 * u, z: z + 0.8 * u, s: u * 0.55, r: [0, 0, -condong] as [number, number, number] });
      hijau.push({ x: x + 0.12, y: 0.7 * u, z: z - 0.82 * u, s: [0.2, 0.07, 0.11] as [number, number, number] }, { x: x - 0.3, y: 0.08, z: z + 0.4, s: [0.22, 0.08, 0.3] as [number, number, number] });
      if (i % 3 === 0) { badanLilin.push({ x: x + 0.3, y: 0.2, z: z - 0.5 }); api.push({ x: x + 0.3, y: 0.38, z: z - 0.5 }); }
    }
    const papanNisan = mergeGeometries([new THREE.BoxGeometry(0.46, 0.5, 0.13).translate(0, -0.1, 0), new THREE.CylinderGeometry(0.23, 0.23, 0.13, 14).rotateX(Math.PI / 2).translate(0, 0.15, 0)].map(g => g.toNonIndexed()));
    tabur(new THREE.BoxGeometry(0.92, 0.16, 1.72), batu(0x8f9690), bingkai);
    tabur(new THREE.SphereGeometry(1, 12, 8), batu(0x6a5138), gundukan);
    tabur(papanNisan, batu(0xa9b0aa), nisan);
    tabur(papanNisan, batu(0xa9b0aa), nisanKecil);
    tabur(new THREE.IcosahedronGeometry(1, 1), lumut, hijau, false);
    tabur(new THREE.CylinderGeometry(0.05, 0.06, 0.24, 8), batu(0xf1ead6), badanLilin);
    const apiMat = new THREE.MeshBasicMaterial({ color: 0xffb84a });
    lilin.push(apiMat);
    tabur(new THREE.ConeGeometry(0.05, 0.16, 8), apiMat, api, false);

    // pagar kayu patah-patah di belakang dan samping kuburan besar
    const k = KUBURAN[0], bilah = [], mendatar = [];
    for (let i = 0; i < 13; i++) if (i !== 4 && i !== 9) bilah.push({ x: k.x - 3.6 + i * 0.6, y: 0.35, z: k.z - 2.9, r: [(acak() - 0.5) * 0.2, 0, (acak() - 0.5) * 0.25] as [number, number, number] });
    for (let i = 1; i < 9; i++) if (i !== 5) bilah.push({ x: k.x - 3.6, y: 0.35, z: k.z - 2.9 + i * 0.6, r: [(acak() - 0.5) * 0.25, Math.PI / 2, (acak() - 0.5) * 0.2] as [number, number, number] });
    mendatar.push({ x: k.x - 2.2, y: 0.45, z: k.z - 2.9, s: [2.9, 1, 1] as [number, number, number], r: [0, 0, 0.03] as [number, number, number] }, { x: k.x + 2.1, y: 0.4, z: k.z - 2.9, s: [3, 1, 1] as [number, number, number], r: [0, 0, -0.06] as [number, number, number] }, { x: k.x - 3.6, y: 0.42, z: k.z - 0.6, s: [4.4, 1, 1] as [number, number, number], r: [0, Math.PI / 2, 0.03] as [number, number, number] });
    tabur(new THREE.BoxGeometry(0.16, 0.8, 0.05), kayu, bilah);
    tabur(new THREE.BoxGeometry(1, 0.09, 0.05), kayu, mendatar);

    const plang = new THREE.Group();
    plang.position.set(k.x - 3.2, 0, k.z + 2.6);
    plang.rotation.set(0, 0.5, -0.07);
    tambah(plang, new THREE.BoxGeometry(0.12, 1.3, 0.1), kayu, 0, 0.65, 0);
    const muka = tambah(plang, new THREE.BoxGeometry(1.6, 0.66, 0.08), kayu, 0, 1.2, 0.06);
    tulisan(muka, 1.52, 0.6, 0.045, '#5a4331', [
      { teks: 'JANGAN BERISIK', y: 0.36, besar: 0.3, warna: '#f6e3b4' },
      { teks: 'Lagi pada tidur', y: 0.72, besar: 0.2, warna: '#d8c08c' },
    ]);
    group.add(plang);
    rintangan.push({ x: plang.position.x, z: plang.position.z, r: 0.4 });

    // pohon kamboja
    const pohon = new THREE.Group(), kulit = batu(0x9a8a74);
    pohon.position.set(k.x - 2.6, 0, k.z - 3.9);
    const dahan = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, r: number) => {
      const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2), o = tambah(pohon, new THREE.CylinderGeometry(r * 0.7, r, a.distanceTo(b), 7), kulit);
      o.position.copy(a).lerp(b, 0.5);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    };
    dahan(0, 0, 0, 0.15, 1.4, 0, 0.24);
    for (const [x, y, z] of [[1.1, 2.4, 0.3], [-0.9, 2.5, 0.4], [0.2, 2.8, -0.7], [0.1, 2.6, 0.9]]) {
      dahan(0.15, 1.3, 0, x, y, z, 0.14);
      tambah(pohon, new THREE.IcosahedronGeometry(0.62, 0), batu(0x5d8a4a), x, y + 0.2, z).scale.y = 0.65;
      for (let i = 0; i < 4; i++) tambah(pohon, new THREE.IcosahedronGeometry(0.11, 0), batu(i % 2 ? 0xfff6dc : 0xffe3a1), x + Math.cos(i * 1.7) * 0.45, y + 0.5, z + Math.sin(i * 1.7) * 0.45);
    }
    group.add(pohon);
    tinggi.push(pohon);
    rintangan.push({ x: pohon.position.x, z: pohon.position.z, r: 0.6 });
  }

  // ---------- Rumput, batu, bunga, jamur ----------
  const lapang = (x: number, z: number, jarak: number) => !terpakai(x, z, jarak) && !diJalur(x, z, jarak) && !(Math.abs(x) < 1.4 + jarak && z > -9 && z < 17);
  const sebar = (n: number, rMaks: number, jarak: number) => {
    const hasil: { x: number; z: number }[] = [];
    for (let i = 0; i < n * 3 && hasil.length < n; i++) {
      const a = acak() * Math.PI * 2, d = Math.sqrt(acak()) * rMaks, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (lapang(x, z, jarak)) hasil.push({ x, z });
    }
    return hasil;
  };
  const helai = mergeGeometries([[-0.1, 0.35, 0.25], [0, 0.5, -0.05], [0.1, 0.38, -0.3]].map(([x, h, m]) => new THREE.ConeGeometry(0.045, h, 4).translate(0, h / 2, 0).rotateZ(m).translate(x, 0, x * 0.6)));
  const rumputMat = batu(0x7fae55);
  tabur(helai, rumputMat, sebar(1100, 60, 0.1).map(t => ({ ...t, s: 0.7 + acak() * 0.8, r: [0, acak() * 6, 0] as [number, number, number] })), false);
  tabur(new THREE.DodecahedronGeometry(1), batu(0x868e88), sebar(110, 58, 0.4).map(t => { const u = 0.12 + acak() * 0.26; return { ...t, y: u * 0.35, s: [u * 1.3, u * 0.8, u] as [number, number, number], r: [acak(), acak() * 6, acak()] as [number, number, number] }; }));
  for (const c of [0xf4e27a, 0xe9a3c9, 0xf5f1e4]) tabur(new THREE.IcosahedronGeometry(0.075, 0), batu(c), sebar(60, 52, 0.2).map(t => ({ ...t, y: 0.2 })), false);
  // jamur bergerombol; topinya berpendar di malam hari
  const topiMat = batu(0x58c9a8, { emissive: 0x3fe0b0, emissiveIntensity: 0 });
  const jamur = sebar(34, 50, 0.5).flatMap(p => [0, 1, 2].map(i => ({ x: p.x + Math.cos(i * 2.1) * 0.22, z: p.z + Math.sin(i * 2.1) * 0.22, s: 0.65 + i * 0.25 })));
  tabur(new THREE.CylinderGeometry(0.035, 0.05, 0.22, 6).translate(0, 0.11, 0), batu(0xeae3cf), jamur, false);
  tabur(new THREE.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.2, 0), topiMat, jamur, false);

  const airSiang = new THREE.Color(0x4fa3b5), airMalam = new THREE.Color(0x1d4a5e), rSiang = new THREE.Color(0x86b55a), rMalam = new THREE.Color(0x3d6a48);
  const p = airGeo.attributes.position as THREE.BufferAttribute;
  return {
    group, rintangan, tinggi,
    setMalam(malam: number) {
      airMat.color.copy(airSiang).lerp(airMalam, malam);
      rumputMat.color.copy(rSiang).lerp(rMalam, malam);
      topiMat.emissiveIntensity = malam * 0.9;
      lilin.forEach(x => x.color.setHex(0x8a6a3a).lerp(new THREE.Color(0xffb84a), malam));
    },
    animate(t: number) {
      for (let i = 0; i < p.count - ruas; i++) p.setY(i, Math.sin(p.getX(i) * 1.3 + t * 1.1) * 0.025 + Math.cos(p.getZ(i) * 1.7 + t * 0.9) * 0.025);
      p.needsUpdate = true; // flatShading menghitung arah pantulan sendiri di GPU
      riak.forEach((o, i) => {
        const k = (t * 0.22 + i * 0.27) % 1;
        o.scale.setScalar(0.1 + k * 1.1);
        o.material.opacity = (1 - k) * 0.5;
      });
      teratai.position.y = 0.21 + Math.sin(t * 0.9) * 0.015;
      perahu.rotation.z = 0.16 + Math.sin(t * 0.8) * 0.04;
      perahu.position.y = 0.2 + Math.sin(t * 1.1) * 0.03;
    },
  };
}
