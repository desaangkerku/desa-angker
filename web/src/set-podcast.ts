// Set video "podcast Kumpul Arwah": ruang siaran kecil (sisi depan terbuka untuk kamera) jauh dari desa, hanya dipasang
// saat merekam video. Mbah (tuan rumah, kursi kiri) dan tamunya (kursi kanan) duduk di balik meja siaran dengan mic
// bertiang, dinding peredam suara, papan neon "KUMPUL ARWAH PODCAST", lampu ON AIR, rak lilin, dan tanaman.
import * as THREE from 'three';
import { glow, m, mesh, bola } from './hantu3d';
import { tulisan } from './papan';

/** Titik tengah lantai set podcast di dunia (jauh di barat desa, di sebelah set kamar). */
export const PODCAST = { x: -760, z: 0 };
/** Tempat duduk [ke kanan, ke depan] relatif pusat set: kursi tuan rumah (kiri) dan tamu (kanan). */
export const KURSI_PODCAST: [number, number][] = [[-1.2, -0.45], [1.2, -0.45]];
/** Tokoh "duduk" = diturunkan sejauh ini; badan bawahnya tertutup meja. */
export const TURUN_PODCAST = 0.35;

const halus = (x: number) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };

export function buatPodcast() {
  const g = new THREE.Group();
  g.position.set(PODCAST.x, 0, PODCAST.z);
  // lantai kayu gelap dan karpet bundar
  mesh(g, new THREE.BoxGeometry(9.4, 0.12, 6.4), m(0x3b2a22), [0, -0.06, 0.4]);
  mesh(g, new THREE.CylinderGeometry(2.4, 2.4, 0.02, 48), m(0x5b2a4a), [0, 0.01, 0.1], [1.15, 1, 0.75]);
  mesh(g, new THREE.TorusGeometry(2.25, 0.05, 6, 64), m(0xd9a441), [0, 0.025, 0.1], [1.15, 0.75, 1], [Math.PI / 2, 0, 0]);
  // dinding belakang ungu tua + dinding samping yang menyerong ke depan
  const dinding = m(0x2b2140);
  mesh(g, new THREE.BoxGeometry(9.4, 5.2, 0.15), dinding, [0, 2.6, -2.4]);
  for (const s of [-1, 1]) mesh(g, new THREE.BoxGeometry(0.15, 5.2, 3.6), dinding, [s * 4.55, 2.6, -0.7], [1, 1, 1], [0, s * 0.35, 0]);
  mesh(g, new THREE.BoxGeometry(9.4, 0.16, 0.2), m(0x1a1426), [0, 0.08, -2.3]);
  // busa peredam suara: kotak-kotak bergelombang di kiri dan kanan papan neon
  const busaA = m(0x3d2d5c, { roughness: 1 }), busaB = m(0x352650, { roughness: 1 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++)
    mesh(g, new THREE.BoxGeometry(0.42, 0.42, 0.1), (i + j) % 2 ? busaA : busaB, [s * (2.15 + i * 0.47), 1.35 + j * 0.47, -2.28], [1, 1, 1], [0, 0, (i + j) % 2 ? 0 : Math.PI / 2]);
  // papan neon nama acara
  const neon = new THREE.Group();
  neon.position.set(0, 2.85, -2.3);
  g.add(neon);
  mesh(neon, new THREE.BoxGeometry(3.3, 1.25, 0.06), m(0x140f20));
  const papanNama = mesh(neon, new THREE.BoxGeometry(3.1, 1.05, 0.02), m(0x140f20), [0, 0, 0.04]);
  tulisan(papanNama, 3.1, 1.05, 0.012, '#140f20', [
    { teks: 'KUMPUL ARWAH', y: 0.38, besar: 0.36, warna: '#b98cff' },
    { teks: '🎙 PODCAST', y: 0.76, besar: 0.26, warna: '#fac775' },
  ]);
  const bingkaiNeon = glow(0xb98cff, 2.2);
  for (const [w, h, x, y] of [[3.3, 0.04, 0, 0.64], [3.3, 0.04, 0, -0.64], [0.04, 1.3, 1.66, 0], [0.04, 1.3, -1.66, 0]] as const)
    mesh(neon, new THREE.BoxGeometry(w, h, 0.05), bingkaiNeon, [x, y, 0.05]);
  const cahayaNeon = new THREE.PointLight(0xa070ff, 6, 5, 1.6);
  cahayaNeon.position.set(0, 2.8, -1.6);
  g.add(cahayaNeon);
  // lampu ON AIR di atas papan neon
  const onAir = mesh(g, new THREE.BoxGeometry(0.9, 0.3, 0.08), m(0x222222), [0, 4.0, -2.28]);
  tulisan(onAir, 0.9, 0.3, 0.041, '#e0322b', [{ teks: 'ON AIR', y: 0.58, besar: 0.62, warna: '#ffffff' }]);
  const cahayaOnAir = new THREE.PointLight(0xff3030, 2, 3, 2);
  cahayaOnAir.position.set(0, 4.0, -1.9);
  g.add(cahayaOnAir);
  // rak dinding dengan lilin, toples, dan buku di kedua sisi
  const kayu = m(0x6b4a2e), lilin = glow(0xffd28a, 1.6), apiLilin: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    for (const y of [0.95, 3.4]) {
      mesh(g, new THREE.BoxGeometry(1.5, 0.07, 0.35), kayu, [s * 3.3, y, -2.15]);
      for (let k = 0; k < 3; k++) {
        const x = s * 3.3 + (k - 1) * 0.45;
        if ((k + (y > 2 ? 1 : 0)) % 2) {
          mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.22 + k * 0.05, 10), m(0xf1e6cc), [x, y + 0.14 + k * 0.025, -2.12]);
          apiLilin.push(mesh(g, bola(0.04), lilin, [x, y + 0.3 + k * 0.05, -2.12], [1, 1.6, 1]));
        } else mesh(g, new THREE.BoxGeometry(0.12, 0.34, 0.25), m([0x8e3b5a, 0x3b6e8e, 0xc79a3a][k]), [x, y + 0.2, -2.12]);
      }
    }
  }
  // tanaman di pojok
  for (const s of [-1, 1]) {
    mesh(g, new THREE.CylinderGeometry(0.28, 0.22, 0.5, 14), m(0x8a5a3c), [s * 3.6, 0.25, -1.4]);
    for (let k = 0; k < 6; k++) mesh(g, bola(0.22), m(0x2f6b3a), [s * 3.6 + Math.sin(k * 2.1) * 0.22, 0.75 + (k % 3) * 0.22, -1.4 + Math.cos(k * 2.1) * 0.18], [0.7, 1.4, 0.5], [0, k, 0.3 * Math.sin(k)]);
  }
  // kursi: sandaran tinggi berwarna di belakang tiap tempat duduk
  for (const [i, [x, z]] of KURSI_PODCAST.entries()) {
    const k = new THREE.Group();
    k.position.set(x, 0, z - 0.45);
    k.rotation.y = -Math.sign(x) * 0.25;
    g.add(k);
    const jok = m(i ? 0x7b2d3f : 0x2d4f7b);
    mesh(k, new THREE.BoxGeometry(1.0, 1.7, 0.16), jok, [0, 1.15, 0]);
    mesh(k, new THREE.BoxGeometry(1.06, 0.1, 0.2), m(0x1a1a1a), [0, 2.02, 0]);
    mesh(k, new THREE.CylinderGeometry(0.05, 0.05, 0.4, 8), m(0x1a1a1a), [0, 0.2, 0.2]);
  }
  // meja siaran: papan atas melengkung + panel depan (menutupi badan bawah tokoh yang duduk)
  const meja = new THREE.Group();
  meja.position.set(0, 0, 0.45);
  g.add(meja);
  const kayuMeja = m(0x4a3324, { roughness: 0.6 }), panel = m(0x231a2e), garis = glow(0xb98cff, 1.6);
  for (const [x, z, r, w] of [[0, 0, 0, 1.7], [-1.62, -0.2, 0.25, 1.6], [1.62, -0.2, -0.25, 1.6]] as const) {
    const b = new THREE.Group();
    b.position.set(x, 0, z);
    b.rotation.y = r;
    meja.add(b);
    mesh(b, new THREE.BoxGeometry(w + 0.04, 0.08, 0.95), kayuMeja, [0, 0.8, 0]);
    mesh(b, new THREE.BoxGeometry(w, 0.76, 0.06), panel, [0, 0.39, 0.4]);
    mesh(b, new THREE.BoxGeometry(w, 0.04, 0.07), garis, [0, 0.72, 0.41]);
  }
  const logo = mesh(meja, new THREE.BoxGeometry(1.4, 0.36, 0.02), m(0x231a2e), [0, 0.4, 0.44], [1, 1, 1]);
  tulisan(logo, 1.4, 0.36, 0.011, '#231a2e', [{ teks: 'KUMPUL ARWAH', y: 0.55, besar: 0.5, warna: '#fac775' }]);
  // di atas meja: mic bertiang ke arah mulut tiap tokoh, cangkir teh, headphone tamu
  const besi = m(0x1b1b1f, { metalness: 0.5, roughness: 0.4 }), kepalaMic = m(0x2a2a30, { metalness: 0.3, roughness: 0.5 });
  for (const [x] of KURSI_PODCAST) {
    const s = Math.sign(x), mic = new THREE.Group();
    mic.position.set(x - s * 0.95, 0.84, 0.55);
    g.add(mic);
    mesh(mic, new THREE.CylinderGeometry(0.11, 0.13, 0.05, 16), besi);
    mesh(mic, new THREE.CylinderGeometry(0.025, 0.025, 0.15, 8), besi, [0, 0.075, 0]);
    const lengan = new THREE.Group();
    lengan.position.set(0, 0.15, 0);
    lengan.rotation.set(0, 0, -s * 1.15);
    mic.add(lengan);
    mesh(lengan, new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), besi, [0, 0.21, 0]);
    mesh(lengan, new THREE.CylinderGeometry(0.075, 0.07, 0.24, 14), kepalaMic, [0, 0.48, 0], [1, 1, 1], [0, 0, 0]);
    mesh(lengan, bola(0.075), m(0x3a3a44, { roughness: 0.9 }), [0, 0.6, 0]);
    mesh(g, new THREE.CylinderGeometry(0.09, 0.07, 0.16, 14), m(0xf4ead2), [x + s * 0.5, 0.92, 0.75]);
  }
  const hp = new THREE.Group();
  hp.position.set(2.0, 0.85, 0.7);
  hp.rotation.set(-Math.PI / 2 + 0.3, 0, 0.4);
  g.add(hp);
  mesh(hp, new THREE.TorusGeometry(0.2, 0.03, 8, 24, Math.PI), besi);
  for (const s of [-1, 1]) mesh(hp, new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16), m(0x7b2d3f), [s * 0.2, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
  // tata cahaya studio: dua lampu kunci hangat dari depan, isi lembut, cahaya pinggir ungu dari belakang
  for (const s of [-1, 1]) {
    const kunci = new THREE.SpotLight(0xffe3bf, 34, 12, 0.6, 0.6, 1.3);
    kunci.position.set(s * 2.2, 3.6, 4.2);
    kunci.target.position.set(s * 0.9, 1.2, -0.4);
    g.add(kunci, kunci.target);
  }
  g.add(new THREE.HemisphereLight(0x8a7fb8, 0x221a2a, 0.7));
  const pinggir = new THREE.PointLight(0x7f5cff, 5, 6, 1.5);
  pinggir.position.set(0, 3.2, -1.4);
  g.add(pinggir);

  return {
    group: g,
    /** tiap gambar: lilin berkedip, neon bernapas, ON AIR berdenyut */
    gerak(t: number) {
      apiLilin.forEach((o, i) => { o.scale.y = 1.6 + Math.sin(t * 11 + i * 1.7) * 0.25; });
      (bingkaiNeon as THREE.MeshStandardMaterial).emissiveIntensity = 2 + Math.sin(t * 1.3) * 0.25 + (Math.sin(t * 23) > 0.985 ? -1.2 : 0);
      cahayaNeon.intensity = 6 + Math.sin(t * 1.3) * 0.6;
      cahayaOnAir.intensity = 1.6 + halus(Math.sin(t * 2) * 0.5 + 0.5) * 0.8;
    },
  };
}
