// Ciri khas tiap blok di peta, plus hiasan sesuai peringkat klasemen.
//  Beringin: pohon beringin tua berakar gantung, berkain poleng, dengan sesajen.
//  Sumur   : sumur tua beratap dengan timba yang bergoyang sendiri, cahaya hijau dari dalam.
//  Rawa    : kubangan rawa dengan teratai, ilalang, dan patung katak bermata menyala.
// Peringkat: juara = mahkota emas melayang, kedua = dua obor menyala, ketiga = patok survei Pak Bono.
// Letaknya dipilih di tanah kosong yang tidak dipakai kavling rumah warga (nomor rumah tidak berubah).
import * as THREE from 'three';
import { DUSUN, arahKeAlun } from './tataletak';

export type BlokId = 'beringin' | 'sumur' | 'rawa';
interface PetaScene {
  tambahan: (o: THREE.Object3D, tiapGambar?: (t: number, dt: number, malam: number) => void) => void;
  label: (el: HTMLElement, induk: THREE.Object3D, tinggi: number) => void;
  halangi: (o: { x: number; z: number; r: number }) => void;
}

export const CIRI_BLOK: Record<BlokId, { lambang: string; warna: string; julukan: string; semboyan: string; nama: string }> = {
  beringin: { nama: 'Blok Beringin', lambang: '🌳', warna: '#6fbf73', julukan: 'Si Tua Keramat', semboyan: 'Akar kami lebih tua dari sertifikat tanah.' },
  sumur: { nama: 'Blok Sumur', lambang: '🪣', warna: '#6aa8e8', julukan: 'Penghuni Dasar Sumur', semboyan: 'Makin dalam, makin seram.' },
  rawa: { nama: 'Blok Rawa', lambang: '🐸', warna: '#7fd3b4', julukan: 'Kabut Rawa', semboyan: 'Masuk gampang, keluar susah.' },
};
export const GELAR_BLOK = [
  { ikon: '👑', nama: 'Blok Terangker', ket: 'Paling ramai arwahnya. Pertahankan!' },
  { ikon: '🔥', nama: 'Penantang', ket: 'Tinggal sedikit lagi menyalip juara.' },
  { ikon: '🫣', nama: 'Paling Sepi', ket: 'Pak Bono ngincer blok ini duluan. Ajak temanmu pindah!' },
];

/** Titik ciri khas tiap blok = pusat dusunnya; papan menghadap alun-alun (lihat tataletak.ts). */
const LETAK: Record<BlokId, { x: number; z: number; hadap: number }> = {
  beringin: { x: DUSUN.beringin.x, z: DUSUN.beringin.z, hadap: -arahKeAlun('beringin') },
  sumur: { x: DUSUN.sumur.x, z: DUSUN.sumur.z, hadap: -arahKeAlun('sumur') },
  rawa: { x: DUSUN.rawa.x, z: DUSUN.rawa.z, hadap: -arahKeAlun('rawa') },
};

const mat = (color: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...o });
function taruh(induk: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  o.castShadow = true;
  induk.add(o);
  return o;
}

/** Kain poleng (kotak hitam-putih) untuk dililit di batang beringin. */
function teksturPoleng() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#1b1b1b' : '#efefe6'; g.fillRect(i * 8, j * 8, 8, 8); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  t.magFilter = THREE.NearestFilter;
  return t;
}

function buatBeringin() {
  const g = new THREE.Group(), kayu = mat(0x5a4632), daun = mat(0x2f5f34), daun2 = mat(0x3c7440);
  // batang utama dari beberapa sulur yang memilin
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    taruh(g, new THREE.CylinderGeometry(0.16, 0.3, 3.2, 6), kayu, Math.cos(a) * 0.28, 1.6, Math.sin(a) * 0.28, Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1);
  }
  taruh(g, new THREE.CylinderGeometry(0.5, 0.62, 0.8, 10, 1, true), mat(0xffffff, { map: teksturPoleng(), side: THREE.DoubleSide }), 0, 1.05, 0);
  // akar di tanah
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    taruh(g, new THREE.CylinderGeometry(0.06, 0.16, 1.3, 5), kayu, Math.cos(a) * 0.75, 0.18, Math.sin(a) * 0.75, 0, -a, Math.PI / 2 - 0.25);
  }
  // tajuk lebar
  for (const [x, y, z, s, m] of [[0, 4, 0, 2.1, daun], [1.5, 3.6, 0.4, 1.4, daun2], [-1.4, 3.7, -0.3, 1.5, daun2], [0.3, 3.5, 1.4, 1.3, daun], [-0.2, 3.6, -1.4, 1.4, daun]] as const) {
    const o = taruh(g, new THREE.IcosahedronGeometry(1, 0), m, x, y, z);
    o.scale.set(s, s * 0.6, s);
  }
  // akar gantung yang bergoyang
  const sulur: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, r = 1.2 + (i % 3) * 0.45, p = 1.2 + (i % 4) * 0.35;
    const o = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, p, 4).translate(0, -p / 2, 0), kayu);
    o.position.set(Math.cos(a) * r, 3.25, Math.sin(a) * r);
    g.add(o); sulur.push(o);
  }
  // sesajen: nampan kecil dengan bunga dan dupa yang menyala di malam hari
  const nampan = new THREE.Group();
  nampan.position.set(0, 0, 0.95);
  taruh(nampan, new THREE.CylinderGeometry(0.28, 0.24, 0.06, 10), mat(0x8a6a3a), 0, 0.05, 0);
  for (let i = 0; i < 5; i++) taruh(nampan, new THREE.SphereGeometry(0.05, 6, 4), mat([0xff5a7a, 0xffffff, 0xffd24a][i % 3]), Math.cos(i * 1.3) * 0.15, 0.11, Math.sin(i * 1.3) * 0.15);
  const bara = taruh(nampan, new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), mat(0x6b3a1a, { emissive: 0xff6a2a, emissiveIntensity: 0 }), 0.08, 0.22, -0.05);
  g.add(nampan);
  return {
    g, r: 1.3, tinggi: 5.3, papan: 3.1,
    gerak(t: number, malam: number) {
      sulur.forEach((o, i) => { o.rotation.x = Math.sin(t * 0.9 + i) * 0.06; o.rotation.z = Math.cos(t * 0.7 + i * 1.7) * 0.06; });
      (bara.material as THREE.MeshStandardMaterial).emissiveIntensity = malam * (1.2 + Math.sin(t * 6) * 0.3);
    },
  };
}

function buatSumur() {
  const g = new THREE.Group(), batu = mat(0x8a8f86), kayu = mat(0x6a4a2e), atap = mat(0x7a3a2a);
  taruh(g, new THREE.CylinderGeometry(0.95, 1.02, 0.85, 12, 1, true), mat(0x8a8f86, { side: THREE.DoubleSide }), 0, 0.42, 0);
  taruh(g, new THREE.TorusGeometry(0.97, 0.1, 6, 14), batu, 0, 0.86, 0, Math.PI / 2);
  // air gelap dan cahaya hijau dari dalam sumur
  const cahaya = taruh(g, new THREE.CircleGeometry(0.9, 16), new THREE.MeshStandardMaterial({ color: 0x0b1a16, emissive: 0x3dffb0, emissiveIntensity: 0 }), 0, 0.55, 0, -Math.PI / 2);
  for (const s of [-1, 1]) taruh(g, new THREE.BoxGeometry(0.14, 2.2, 0.14), kayu, s * 0.95, 1.1, 0);
  taruh(g, new THREE.BoxGeometry(2.1, 0.1, 0.1), kayu, 0, 1.75, 0);
  for (const s of [-1, 1]) taruh(g, new THREE.BoxGeometry(2.5, 0.08, 0.95), atap, 0, 2.38 - 0.0, s * 0.36, s * 0.62);
  // tali dan timba yang naik-turun sendiri
  const timba = new THREE.Group();
  timba.position.set(0, 1.75, 0);
  const tali = taruh(timba, new THREE.CylinderGeometry(0.015, 0.015, 1, 4).translate(0, -0.5, 0), mat(0xc9b28a), 0, 0, 0);
  const ember = taruh(timba, new THREE.CylinderGeometry(0.2, 0.15, 0.28, 8), mat(0x4a6a8a), 0, -1, 0);
  g.add(timba);
  // papan kecil "jangan ditengok"
  const papan = taruh(g, new THREE.BoxGeometry(0.7, 0.32, 0.04), mat(0xc9a06a), 0.9, 0.55, 0.95, 0, -0.3, 0.12);
  papan.castShadow = false;
  return {
    g, r: 1.2, tinggi: 3.3, papan: 2.1,
    gerak(t: number, malam: number) {
      const p = 0.7 + (Math.sin(t * 0.6) * 0.5 + 0.5) * 0.55;
      tali.scale.y = p; ember.position.y = -p - 0.12;
      timba.rotation.z = Math.sin(t * 1.3) * 0.08;
      (cahaya.material as THREE.MeshStandardMaterial).emissiveIntensity = malam * (0.8 + Math.sin(t * 1.7) * 0.25);
    },
  };
}

function buatRawa() {
  const g = new THREE.Group();
  const air = taruh(g, new THREE.CircleGeometry(1.9, 18), new THREE.MeshStandardMaterial({ color: 0x1d3a34, roughness: 0.25, emissive: 0x2fb89a, emissiveIntensity: 0 }), 0, 0.03, 0, -Math.PI / 2);
  air.castShadow = false; air.receiveShadow = true;
  taruh(g, new THREE.TorusGeometry(1.9, 0.12, 5, 18), mat(0x3a3a28), 0, 0.03, 0, Math.PI / 2);
  const teratai: THREE.Mesh[] = [];
  for (const [x, z, s] of [[0.6, 0.4, 0.32], [-0.7, -0.5, 0.26], [0.2, -0.9, 0.22], [-0.9, 0.7, 0.28]]) {
    const o = taruh(g, new THREE.CylinderGeometry(s, s, 0.03, 9, 1, false, 0.4, Math.PI * 1.8), mat(0x4f9a4a), x, 0.06, z);
    teratai.push(o);
  }
  taruh(g, new THREE.SphereGeometry(0.09, 6, 4), mat(0xffb0d0, { emissive: 0xff7ab0, emissiveIntensity: 0.3 }), 0.6, 0.13, 0.4);
  // ilalang dan bunga lembing di pinggir
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, r = 1.95 + (i % 2) * 0.25, h = 0.7 + (i % 3) * 0.3;
    taruh(g, new THREE.ConeGeometry(0.05, h, 4), mat(0x5d7a3a), Math.cos(a) * r, h / 2, Math.sin(a) * r, (i % 2 ? 0.1 : -0.1), 0, 0.08);
    if (i % 3 === 0) taruh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.22, 5), mat(0x5a3a22), Math.cos(a) * r, h + 0.05, Math.sin(a) * r);
  }
  // patung katak batu, matanya menyala di malam hari
  const katak = new THREE.Group();
  katak.position.set(-1.1, 0, 1.25);
  const batu = mat(0x6f7a68);
  taruh(katak, new THREE.SphereGeometry(0.45, 8, 6), batu, 0, 0.35, 0).scale.set(1, 0.75, 1.1);
  taruh(katak, new THREE.SphereGeometry(0.3, 8, 6), batu, 0, 0.7, 0.18);
  const mataMat = new THREE.MeshStandardMaterial({ color: 0xd8ff7a, emissive: 0xb8ff4a, emissiveIntensity: 0 });
  for (const s of [-1, 1]) taruh(katak, new THREE.SphereGeometry(0.09, 6, 4), mataMat, s * 0.14, 0.9, 0.3);
  katak.rotation.y = 0.6;
  g.add(katak);
  // kunang-kunang di atas rawa
  const kunang = Array.from({ length: 6 }, () => taruh(g, new THREE.SphereGeometry(0.04, 4, 3), new THREE.MeshBasicMaterial({ color: 0xd9ff8a, transparent: true }), 0, 1, 0));
  return {
    g, r: 1.9, tinggi: 2.6, papan: 2.8,
    gerak(t: number, malam: number) {
      teratai.forEach((o, i) => { o.position.y = 0.06 + Math.sin(t * 1.2 + i) * 0.015; o.rotation.y = t * 0.05 * (i % 2 ? 1 : -1); });
      (air.material as THREE.MeshStandardMaterial).emissiveIntensity = malam * 0.25;
      mataMat.emissiveIntensity = malam * (1 + Math.sin(t * 3) * 0.3);
      kunang.forEach((o, i) => {
        o.visible = malam > 0.3;
        o.position.set(Math.cos(t * 0.4 + i * 1.1) * 1.4, 0.6 + Math.sin(t * 0.9 + i) * 0.35, Math.sin(t * 0.5 + i * 1.7) * 1.4);
        (o.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(t * 4 + i) * 0.5;
      });
    },
  };
}

/** Hiasan peringkat di atas/di samping papan blok. */
function buatHiasan() {
  const g = new THREE.Group();
  // juara: mahkota emas melayang
  const emas = mat(0xffc84a, { metalness: 0.6, roughness: 0.35, emissive: 0xffa31a, emissiveIntensity: 0.25 });
  const mahkota = new THREE.Group();
  taruh(mahkota, new THREE.CylinderGeometry(0.42, 0.38, 0.22, 10, 1, true), mat(0xffc84a, { metalness: 0.6, roughness: 0.35, emissive: 0xffa31a, emissiveIntensity: 0.25, side: THREE.DoubleSide }), 0, 0, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    taruh(mahkota, new THREE.ConeGeometry(0.1, 0.32, 4), emas, Math.cos(a) * 0.4, 0.25, Math.sin(a) * 0.4);
    taruh(mahkota, new THREE.SphereGeometry(0.05, 6, 4), mat(0xff3a5a, { emissive: 0xff2244, emissiveIntensity: 0.5 }), Math.cos(a) * 0.4, 0.45, Math.sin(a) * 0.4);
  }
  g.add(mahkota);
  // kedua: dua obor
  const obor = new THREE.Group(), api: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    taruh(obor, new THREE.CylinderGeometry(0.05, 0.07, 1.5, 5), mat(0x5a3a22), s * 0.95, 0.75, 0);
    api.push(taruh(obor, new THREE.ConeGeometry(0.13, 0.4, 6), new THREE.MeshStandardMaterial({ color: 0xffa04a, emissive: 0xff6a1a, emissiveIntensity: 1.4 }), s * 0.95, 1.7, 0));
  }
  g.add(obor);
  // ketiga: patok survei Pak Bono dengan bendera oranye
  const patok = new THREE.Group();
  const loreng = new THREE.Group();
  for (let i = 0; i < 5; i++) taruh(loreng, new THREE.BoxGeometry(0.09, 0.26, 0.09), mat(i % 2 ? 0xffffff : 0xff6a1a), 0, 0.13 + i * 0.26, 0);
  patok.add(loreng);
  const bendera = taruh(patok, new THREE.PlaneGeometry(0.5, 0.3).translate(0.25, 0, 0), mat(0xff6a1a, { side: THREE.DoubleSide }), 0.05, 1.18, 0);
  patok.position.set(1.05, 0, 0.1);
  g.add(patok);
  return {
    g,
    atur(peringkat: number) { mahkota.visible = peringkat === 0; obor.visible = peringkat === 1; patok.visible = peringkat >= 2; },
    gerak(t: number) {
      mahkota.position.y = 2.5 + Math.sin(t * 1.6) * 0.12; mahkota.rotation.y = t * 0.8;
      api.forEach((o, i) => o.scale.set(1, 0.85 + Math.sin(t * 11 + i * 2) * 0.15, 1));
      bendera.rotation.y = Math.sin(t * 2.4) * 0.35;
    },
  };
}

/** Papan nama blok (tiang + papan berwarna khas blok). */
function buatPapan(warna: string) {
  const g = new THREE.Group();
  taruh(g, new THREE.BoxGeometry(0.12, 1.7, 0.12), mat(0x5a3a22), 0, 0.85, 0);
  taruh(g, new THREE.BoxGeometry(1.25, 0.5, 0.08), mat(new THREE.Color(warna).getHex(), { emissive: new THREE.Color(warna).getHex(), emissiveIntensity: 0.12 }), 0, 1.6, 0);
  return g;
}

export function pasangCiriBlok(scene: PetaScene) {
  const pembuat: Record<BlokId, () => { g: THREE.Group; r: number; tinggi: number; papan: number; gerak: (t: number, malam: number) => void }> = { beringin: buatBeringin, sumur: buatSumur, rawa: buatRawa };
  const daftar = (Object.keys(LETAK) as BlokId[]).map(id => {
    const L = LETAK[id], c = CIRI_BLOK[id], ciri = pembuat[id]();
    const akar = new THREE.Group();
    akar.position.set(L.x, 0, L.z);
    akar.rotation.y = L.hadap;
    akar.add(ciri.g);
    // papan dan hiasan peringkat di depan ciri khas (arah tengah desa)
    const depan = new THREE.Group();
    depan.position.set(ciri.papan, 0, 1.9); // di samping jalan masuk dusun (letakPapan di tataletak.ts)
    depan.rotation.y = -Math.PI / 2;
    depan.add(buatPapan(c.warna));
    const hiasan = buatHiasan();
    depan.add(hiasan.g);
    akar.add(depan);
    scene.halangi({ x: L.x, z: L.z, r: ciri.r });
    // label nama blok + gelar peringkat
    const el = document.createElement('div');
    el.className = 'label-blok';
    el.style.setProperty('--warna', c.warna);
    el.innerHTML = `<b>${c.lambang} ${c.nama}</b><span>“${c.julukan}”</span><i></i>`;
    scene.label(el, akar, ciri.tinggi + 0.6);
    scene.tambahan(akar, (t, _dt, malam) => { ciri.gerak(t, malam); hiasan.gerak(t); });
    return { id, el, hiasan };
  });
  daftar.forEach((d, i) => d.hiasan.atur(i));
  return {
    /** urutan blok dari yang paling ramai (hasil klasemen) */
    setKlasemen(urut: string[]) {
      for (const d of daftar) {
        const i = Math.max(0, urut.indexOf(d.id)), gelar = GELAR_BLOK[Math.min(i, GELAR_BLOK.length - 1)];
        d.hiasan.atur(i);
        d.el.classList.toggle('juara', i === 0);
        d.el.querySelector('i')!.textContent = `${gelar.ikon} ${gelar.nama}`;
      }
    },
  };
}
