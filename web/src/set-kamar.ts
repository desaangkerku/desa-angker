// Set video "kamar tidur": ruangan tiga dinding (sisi depan terbuka untuk kamera, seperti set sinetron) yang letaknya
// jauh dari desa, hanya dipasang saat merekam video. Isinya kasur, jendela dengan bulan, jam dinding pukul 3,
// meja dengan lampu tidur, pintu, dan seekor kucing hitam yang bisa tampil sebagai "bayangan hantu" di dada tokoh.
import * as THREE from 'three';
import { glow, m, mesh, bola } from './hantu3d';

/** Titik pusat lantai kamar di dunia (jauh di barat desa). */
export const KAMAR = { x: -700, z: 0 };
/** Tempat tokoh rebahan di kasur (relatif pusat kamar): titik ujung kaki, arah hadap, dan tinggi punggung. */
export const KASUR = { x: 1.3, z: -1.3, hadap: Math.PI / 2, tinggi: 0.74 };
/** Pintu di dinding belakang kanan, tempat tokoh masuk. */
export const PINTU = { x: 2.9, z: -2.2 };

export interface AturKamar {
  /** lampu tidur: padam = hanya cahaya bulan dari jendela */
  lampu?: 'nyala' | 'padam';
  /** yang duduk di dada tokoh yang rebahan: bayangan hantu besar bermata merah, atau ternyata kucing */
  tindih?: 'bayangan' | 'kucing';
}

const halus = (x: number) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };

function buatKucing() {
  const g = new THREE.Group();
  const bulu = m(0x2a2633, { roughness: 1 });
  const badan = mesh(g, bola(0.32), bulu, [0, 0.3, 0], [0.85, 0.9, 1.2]);
  const kepala = new THREE.Group();
  kepala.position.set(0, 0.62, 0.3);
  g.add(kepala);
  mesh(kepala, bola(0.22), bulu, [0, 0, 0], [1.1, 0.95, 1]);
  for (const s of [-1, 1]) {
    mesh(kepala, new THREE.ConeGeometry(0.08, 0.17, 4), bulu, [s * 0.13, 0.2, -0.02], [1, 1, 0.6], [0, 0, s * -0.25]);
  }
  const mata = [-1, 1].map(s => mesh(kepala, bola(0.055), glow(0xffd23f, 1.4), [s * 0.085, 0.03, 0.19], [1, 1.25, 0.5]));
  const pupil = [-1, 1].map(s => mesh(kepala, bola(0.03), m(0x0b0b0b), [s * 0.085, 0.03, 0.215], [0.45, 1.3, 0.4]));
  mesh(kepala, bola(0.025), m(0xff8fa3), [0, -0.04, 0.215]);
  const ekor = new THREE.Group();
  ekor.position.set(0, 0.2, -0.36);
  g.add(ekor);
  const ruas = Array.from({ length: 6 }, (_, i) => mesh(ekor, bola(0.055 - i * 0.004), bulu, [0, i * 0.09, -i * 0.04]));
  return { g, badan, kepala, mata, pupil, ekor, ruas, bulu };
}

export function buatKamar() {
  const g = new THREE.Group();
  g.position.set(KAMAR.x, 0, KAMAR.z);
  // lantai papan kayu dan karpet
  mesh(g, new THREE.BoxGeometry(8.4, 0.12, 6.6), m(0x5a3d2b), [0, -0.06, 0.1]);
  for (let i = -3; i <= 3; i++) mesh(g, new THREE.BoxGeometry(0.02, 0.005, 6.6), m(0x3e2a1d), [i * 1.2, 0.002, 0.1]);
  mesh(g, new THREE.CylinderGeometry(1.5, 1.5, 0.02, 40), m(0x7a3b4f), [0.4, 0.01, 0.6], [1.3, 1, 0.7]);
  // dinding: belakang dan dua samping (depan terbuka)
  const dinding = m(0x34405a);
  mesh(g, new THREE.BoxGeometry(8.4, 6.5, 0.15), dinding, [0, 3.25, -3.15]);
  mesh(g, new THREE.BoxGeometry(0.15, 6.5, 6.6), dinding, [-4.15, 3.25, 0.1]);
  mesh(g, new THREE.BoxGeometry(0.15, 6.5, 6.6), dinding, [4.15, 3.25, 0.1]);
  mesh(g, new THREE.BoxGeometry(8.4, 0.18, 0.2), m(0x2a2433), [0, 0.09, -3.05]); // plint
  // jendela dengan bulan purnama dan tirai
  const jendela = new THREE.Group();
  jendela.position.set(-1.9, 1.95, -3.06);
  g.add(jendela);
  mesh(jendela, new THREE.BoxGeometry(1.5, 1.3, 0.04), glow(0x1b2c55, 0.9));
  mesh(jendela, bola(0.22), glow(0xfff4cc, 2.2), [0.32, 0.25, 0.02], [1, 1, 0.1]);
  const kusen = m(0xd9c7a3);
  for (const [w, h, x, y] of [[1.62, 0.08, 0, 0.66], [1.62, 0.08, 0, -0.66], [0.08, 1.4, 0.77, 0], [0.08, 1.4, -0.77, 0], [0.05, 1.3, 0, 0], [1.5, 0.05, 0, 0]] as const)
    mesh(jendela, new THREE.BoxGeometry(w, h, 0.08), kusen, [x, y, 0.04]);
  const tirai = [-1, 1].map(s => mesh(jendela, new THREE.BoxGeometry(0.42, 1.6, 0.05), m(0x8e3b5a), [s * 0.95, -0.05, 0.12]));
  // cahaya bulan masuk dari jendela
  const bulan = new THREE.SpotLight(0x9db8ff, 14, 9, 0.75, 0.6, 1.2);
  bulan.position.set(-1.9, 2.4, -2.6);
  bulan.target.position.set(0.2, 0.4, -1.0);
  g.add(bulan, bulan.target);
  const isi = new THREE.HemisphereLight(0x6f7fb8, 0x1a1420, 0.55);
  g.add(isi);
  // jam dinding menunjukkan pukul 03.00
  const jam = new THREE.Group();
  jam.position.set(0.9, 2.55, -3.06);
  g.add(jam);
  mesh(jam, new THREE.CylinderGeometry(0.3, 0.3, 0.06, 32), m(0xf4ead2), [0, 0, 0.03], [1, 1, 1], [Math.PI / 2, 0, 0]);
  mesh(jam, new THREE.TorusGeometry(0.3, 0.035, 8, 32), m(0x5b3a1e), [0, 0, 0.06]);
  mesh(jam, new THREE.BoxGeometry(0.03, 0.2, 0.02), m(0x111111), [0, 0.09, 0.08]);
  mesh(jam, new THREE.BoxGeometry(0.14, 0.035, 0.02), m(0x111111), [0.07, 0, 0.08]);
  // kasur: rangka kayu, kasur, bantal, selimut terlipat
  const kasur = new THREE.Group();
  kasur.position.set(0, 0, KASUR.z);
  g.add(kasur);
  const kayu = m(0x6b4a2e);
  mesh(kasur, new THREE.BoxGeometry(3.0, 0.32, 1.5), kayu, [0, 0.26, 0]);
  mesh(kasur, new THREE.BoxGeometry(0.12, 1.2, 1.55), kayu, [-1.53, 0.6, 0]);
  mesh(kasur, new THREE.BoxGeometry(0.12, 0.62, 1.55), kayu, [1.53, 0.31, 0]);
  mesh(kasur, new THREE.BoxGeometry(2.9, 0.22, 1.42), m(0xe8e2f0), [0, 0.52, 0]);
  mesh(kasur, bola(0.3), m(0xf6f1e4), [-1.2, 0.68, 0], [1, 0.42, 1.4]);
  mesh(kasur, new THREE.BoxGeometry(0.8, 0.12, 1.46), m(0x5e7bc9), [1.0, 0.66, 0]);
  // meja kecil dan lampu tidur
  const meja = new THREE.Group();
  meja.position.set(-2.1, 0, -1.9);
  g.add(meja);
  mesh(meja, new THREE.BoxGeometry(0.7, 0.62, 0.55), kayu, [0, 0.31, 0]);
  mesh(meja, new THREE.CylinderGeometry(0.07, 0.11, 0.3, 12), m(0x9a8a6a), [0, 0.77, 0]);
  const kap = mesh(meja, new THREE.CylinderGeometry(0.14, 0.24, 0.26, 16, 1, true), glow(0xffd9a0, 0.2), [0, 1.03, 0]);
  const lampu = new THREE.PointLight(0xffb866, 0, 7, 1.4);
  lampu.position.set(0, 1.1, 0.1);
  meja.add(lampu);
  // pintu kayu di dinding belakang kanan, sedikit terbuka; lorong di baliknya gelap
  mesh(g, new THREE.BoxGeometry(1.15, 2.25, 0.05), m(0x07070c), [PINTU.x, 1.12, -3.07]);
  const daun = new THREE.Group();
  daun.position.set(PINTU.x - 0.56, 0, -3.02);
  g.add(daun);
  mesh(daun, new THREE.BoxGeometry(1.1, 2.2, 0.07), m(0x7b5636), [0.55, 1.1, 0]);
  mesh(daun, bola(0.05), m(0xd9b14a, { metalness: 0.6 }), [0.95, 1.05, 0.06]);
  daun.rotation.y = 0.45;
  // poster dan rak kecil supaya kamar terasa ditinggali
  mesh(g, new THREE.BoxGeometry(0.75, 1.0, 0.02), m(0xe0b04a), [-4.06, 1.9, -1.2], [1, 1, 1], [0, Math.PI / 2, 0]);
  mesh(g, new THREE.BoxGeometry(0.62, 0.86, 0.025), m(0x2d1f3a), [-4.05, 1.9, -1.2], [1, 1, 1], [0, Math.PI / 2, 0]);
  mesh(g, new THREE.BoxGeometry(0.3, 1.6, 1.0), kayu, [4.0, 0.8, 0.4]);

  // kucing (dan wujud bayangannya) di dada tokoh yang rebahan
  const kucing = buatKucing();
  kucing.g.visible = false;
  g.add(kucing.g);
  const asap = Array.from({ length: 7 }, (_, i) => {
    const o = mesh(kucing.g, bola(0.32), new THREE.MeshBasicMaterial({ color: 0x050308, transparent: true, opacity: 0.55, depthWrite: false }), [Math.sin(i * 2.4) * 0.3, 0.3 + (i % 3) * 0.22, Math.cos(i * 2.4) * 0.3]);
    o.visible = false;
    return o;
  });
  const hitam = new THREE.MeshStandardMaterial({ color: 0x030205, roughness: 1 });
  const mataMerah = glow(0xff2a2a, 3);
  const mataKuning = kucing.mata[0].material as THREE.Material;

  let kini: AturKamar = {}, sejak = 0, lampuDari = 0, lampuKe = 0, tindihLalu: AturKamar['tindih'];

  return {
    group: g,
    kucing: kucing.g,
    /** dipanggil saat adegan berganti */
    atur(a: AturKamar | undefined, t: number) {
      tindihLalu = kini.tindih;
      kini = a ?? {};
      sejak = t;
      lampuDari = lampu.intensity;
      lampuKe = kini.lampu === 'nyala' ? 9 : 0;
    },
    /** tiap gambar; dada = titik dada tokoh yang rebahan (atau null bila tidak ada yang rebahan) */
    gerak(t: number, dada: THREE.Vector3 | null) {
      const l = t - sejak;
      // lampu dinyalakan: berkedip dua kali lalu menyala
      const q = halus(l / 0.5), kedip = lampuKe > lampuDari && l < 0.45 ? (Math.floor(l * 14) % 2 ? 0.15 : 1) : 1;
      lampu.intensity = (lampuDari + (lampuKe - lampuDari) * q) * kedip;
      (kap.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.2 + lampu.intensity * 0.2;
      bulan.intensity = 14 - lampu.intensity * 0.6;
      tirai.forEach((o, i) => { o.rotation.z = Math.sin(t * 0.8 + i) * 0.04; });
      const ada = !!kini.tindih && !!dada;
      kucing.g.visible = ada;
      if (!ada) return;
      const bayang = kini.tindih === 'bayangan';
      // dari bayangan raksasa menyusut menjadi kucing (atau membesar saat bayangan muncul)
      const ubah = halus(l / (tindihLalu === 'bayangan' && !bayang ? 0.6 : 0.9));
      const besar = bayang ? 0.6 + 0.8 * ubah : tindihLalu === 'bayangan' ? 1.4 - 0.4 * ubah : 1;
      kucing.g.position.set(dada!.x - KAMAR.x, dada!.y, dada!.z - KAMAR.z);
      kucing.g.rotation.y = Math.PI * 0.12 + Math.sin(t * 0.7) * 0.08;
      kucing.g.scale.setScalar(besar * (1 + Math.sin(t * 2.2) * (bayang ? 0.04 : 0.015)));
      const gelap = bayang || (tindihLalu === 'bayangan' && ubah < 0.5);
      for (const o of [kucing.badan, ...kucing.ruas]) o.material = gelap ? hitam : kucing.bulu;
      kucing.kepala.children.forEach(o => { if (o instanceof THREE.Mesh && !kucing.mata.includes(o) && !kucing.pupil.includes(o)) o.material = gelap ? hitam : kucing.bulu; });
      kucing.mata.forEach(o => { o.material = gelap ? mataMerah : mataKuning; o.scale.y = gelap ? 0.7 : (t % 3.1 < 0.12 ? 0.1 : 1.25); });
      kucing.pupil.forEach(o => (o.visible = !gelap));
      asap.forEach((o, i) => {
        o.visible = gelap;
        o.position.y = 0.3 + ((t * 0.35 + i * 0.37) % 1.2);
        (o.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - ((t * 0.35 + i * 0.37) % 1.2) / 1.2);
      });
      kucing.ekor.rotation.x = -0.3 + Math.sin(t * 2.6) * 0.25;
      kucing.ekor.rotation.z = Math.sin(t * 1.9) * 0.5;
      kucing.kepala.rotation.z = gelap ? 0 : Math.sin(t * 1.3) * 0.15;
    },
  };
}
