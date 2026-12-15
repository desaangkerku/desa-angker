import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { Spot, SpotTipe } from './types';
import { type HantuId } from './hantu';
import type { Penghuni } from './penghuni';
import { bahanBiasa, bahanTerang, ringan } from './ringan';
import { buatGapura, buatLapangan, GAPURA_DESA, LUAS_LAPANGAN, PUSAT_LAPANGAN, type AcaraLapangan } from './lapangan';

/** desa = peta utama; lapangan = Lapangan Gentayangan (wilayah acara, lewat Gapura Gaib) */
export type Wilayah = 'desa' | 'lapangan';
import { buatAlam, DANAU, KUBURAN, RAMBU, terpakai } from './alam';
import { buatArwah, samaranArwah } from './arwah';
import { tulisan } from './papan';
import type { Acara } from './acara';
import { MANUSIA_SALJU, POHON_NATAL, SPANDUK_TAHUN, buatDekorasi } from './dekorasi';
import { BAMBU, BUKIT, LUAS, POS, SAWAH, buatPinggiran } from './pinggiran';
import { PUTAR_BUKIT_BARAT, buatSungai } from './sungai';
import { animasiPohonLentera, buatPohonLentera } from './pohonlentera';
import { DUSUN, STUDIO, diAlun, diJalur } from './tataletak';
import { buatHewan } from './hewan';
import { buatPedagangLewat } from './pedagang';
import { suasana } from './langit';
import { buatCakrawala } from './cakrawala';
import { buatHujan, buatPengaturCuaca, cuacaKini, type JenisCuaca } from './cuaca';
import { buatSamaran, samaranOcong, type Samaran } from './samaran';
import { pasangTakut } from './takut';
import { faseDari } from './waktu';
import { buatAksesori, barangById, type Pakai } from './aksesori';
import { buatHantu, buatMbahKunci, buatOcong, buatPakBono, GAYA_JALAN, type ModelBono, type ModelHantu, type Sendi } from './hantu3d';

const COL = {
  sky: 0x0b1620,
  ground: 0x2a4436,
  path: 0x5a4c38,
  leaf: 0x1f3a2c,
  leafDark: 0x1d3a2b,
  trunk: 0x3b2a1e,
  wood: 0x5a4331,
  woodDark: 0x3e2d21,
  stone: 0x55606a,
  glow: 0xffc46b,
};

const mat = (color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95, ...extra });

export interface DesaScene {
  focusSpot: (id: string) => void;
  /** tombol kamera di peta: zoom dekat, zoom jauh, kembali ke tengah desa */
  kamera: (aksi: 'dekat' | 'jauh' | 'pusat') => void;
  /** dipanggil saat pengunjung mulai menggerakkan kamera */
  onGeser: (cb: () => void) => void;
  /** wujud kosong = belum memilih, tampil sebagai roh kabut sesuai level */
  addArwah: (label: string, wujud?: HantuId | null, level?: 1 | 2, status?: string | null, pakai?: Pakai | null) => void;
  /** jam WIB desimal: mengatur langit, cahaya, dan siapa yang muncul */
  setWaktu: (jam: number) => void;
  /** paksa cuaca (mode rekam video); null = ikut jadwal cuaca desa */
  setCuaca: (j: JenisCuaca | null) => void;
  /** cuaca desa sekarang */
  cuaca: () => JenisCuaca;
  posisi: () => { x: number; z: number };
  /** posisi untuk dikirim ke arwah lain: di lapangan, relatif ke pusat lapangan dan r = 1 */
  posisiDaring: () => { x: number; z: number; r: 0 | 1 };
  /** wilayah tempat arwah pengunjung berada */
  wilayah: () => Wilayah;
  /** pindah lewat gapura (pemanggil yang memastikan boleh masuk) */
  pindahWilayah: (w: Wilayah) => void;
  /** dipanggil tiap pindah wilayah */
  onWilayah: (cb: (w: Wilayah) => void) => void;
  /** acara di Lapangan Gentayangan: yang sedang berlangsung dan yang berikutnya */
  setAcaraLapangan: (a: { jalan: AcaraLapangan | null; nanti: AcaraLapangan | null }) => void;
  /** penghuni lain: yang online di posisi aslinya, yang offline berjalan sendiri */
  setLain: (daftar: Penghuni[]) => void;
  /** arwah diketuk: penghuni, atau null untuk arwah milik pengunjung sendiri */
  onPilih: (cb: (p: Penghuni | null) => void) => void;
  /** r = 1: posisi relatif di Lapangan Gentayangan */
  gerakLain: (id: string, x: number, z: number, r?: 0 | 1) => void;
  /** mode jalan: kamera mengikuti arwah pengunjung */
  setJalan: (aktif: boolean) => void;
  /** menakuti Pak Bono; false bila ia tidak ada atau masih ketakutan */
  takuti: () => boolean;
  /** arah jalan relatif kamera, masing-masing -1..1 (y positif = maju) */
  setGerak: (x: number, y: number, lari?: boolean) => void;
  /** dipanggil saat benda/tokoh terdekat berganti: id spot, 'mbah', 'ocong', 'bono', 'kucing', 'bakso', 'sate', 'danau', 'kuburan', 'jalanraya', 'sawah', 'bambu', 'pos', 'pohonnatal', 'manusiasalju', 'spanduktahun', atau null */
  onDekat: (cb: (id: string | null) => void) => void;
  /** gelembung obrolan sebentar di atas arwah: id penghuni, 'saya', 'ocong', atau 'mbah' */
  ucap: (id: string, teks: string) => void;
  /** hiasan acara (Natal, Tahun Baru) */
  setAcara: (a: Acara) => void;
  /** gerhana bulan merah di langit (malam Jumat) */
  setGerhana: (ya: boolean) => void;
  /** dipanggil tiap kembang api meledak */
  onLetus: (cb: () => void) => void;
  /** mode rekam video: kamera diatur tiap gambar oleh fungsi ini; null = kembali ke kendali biasa */
  sutradara: (fn: Sutradara | null) => void;
  /** mode rekam video: tokoh utama untuk digerakkan sendiri (lihat panggung.ts) */
  pemeran: () => Pemeran;
  /** tambahan peta (rumah warga, bola energi): benda baru, dipanggil tiap gambar dengan t, dt, dan kadar malam (0..1) */
  tambahan: (o: THREE.Object3D, tiapGambar?: (t: number, dt: number, malam: number) => void) => void;
  /** pohon, rumah, bukit, dan spot cerita yang harus dihindari benda baru */
  rintangan: () => { rintangan: { x: number; z: number; r: number }[]; spot: { x: number; z: number }[] };
  /** label yang menempel di benda (tampil di atas peta) */
  label: (el: HTMLElement, induk: THREE.Object3D, tinggi: number) => void;
  /** benda tambahan yang tidak boleh ditembus arwah saat berjalan (tidak mengubah kavling) */
  halangi: (o: { x: number; z: number; r: number }) => void;
  /** pindahkan Mbah Kunci ke satu tempat (misalnya studio saat syuting); null = kembali berkeliling gerbang */
  mbahDi: (tempat: { x: number; z: number; hadap: number } | null) => void;
  /** pohon hutan yang tertimpa rumah warga ditebang (titik = letak rumah) */
  babat: (titik: { x: number; z: number }[]) => void;
  /** kamera meluncur ke titik ini */
  fokusKe: (x: number, z: number, dekat?: boolean) => void;
  /** Petak Umpet Ocong: Ocong berjongkok mengintip di titik ini, labelnya disembunyikan; null = kembali berkeliaran.
   *  ketahuan = Ocong berdiri melompat-lompat kesal di tempatnya, labelnya tampak lagi. */
  umpetOcong: (titik: { x: number; z: number; hadap: number } | null, ketahuan?: boolean) => void;
  /** posisi kamera dan titik yang dilihat sekarang */
  kameraKini: () => { pos: THREE.Vector3; lihat: THREE.Vector3 };
}

/**
 * Koreografi arwah warga untuk video (semua bergerak serempak mengikuti ketukan).
 * datang = berjalan ke barisan lalu berdiri; baris = berdiri rapi bernapas bareng; seirama = melompat-goyang-berputar serempak;
 * ombak = gerakan seirama yang menjalar dari kiri ke kanan; sujud = membungkuk hormat bersama; lingkar = berjalan melingkari titik tengah.
 */
export type GayaBaris = 'datang' | 'baris' | 'seirama' | 'ombak' | 'sujud' | 'lingkar';
export interface Barisan { x: number; z: number; hadap: number; gaya: GayaBaris }
/** ketukan musik barisan (sama dengan rekam/musik.mjs) */
export const KETUKAN_BARIS = 60 / 96;

/** Tokoh utama dan alat bantu untuk sutradara video. */
export interface Pemeran {
  mbah: ModelHantu; ocong: ModelHantu; bono: ModelBono; jemuran: Samaran;
  /** true = tokoh utama berhenti bergerak sendiri dan sepenuhnya diatur sutradara */
  kendali: (ya: boolean) => void;
  /** berapa benda (pohon, rumah, bangunan) yang menghalangi garis pandang dari `dari` ke `ke` */
  halangan: (dari: THREE.Vector3, ke: THREE.Vector3, catat?: (kotak: THREE.Box3) => void) => number;
  /** apakah titik itu berada di dalam pohon, rumah, atau bangunan (untuk kamera) */
  didalam: (v: THREE.Vector3, tepi?: number) => boolean;
  /** apakah lingkaran berjari-jari r di titik itu bebas dari pohon dan bangunan */
  lapang: (x: number, z: number, r: number) => boolean;
  /** arwah warga yang berkeliaran */
  warga: () => THREE.Object3D[];
  /** mode rekam: tampilkan Lapangan Gentayangan (atau kembali ke desa) tanpa memindahkan arwah pengunjung */
  wilayah: (w: Wilayah) => void;
  /** mode rekam: arwah warga berbaris dan bergerak serempak; null = kembali berkeliaran */
  barisan: (b: Barisan | null) => void;
  /** mode rekam: detik video sekarang, supaya gerak barisan pas dengan ketukan musik */
  waktuVideo: (w: number) => void;
  /** mode rekam: tampilkan pedagang (berhenti di tepi jalan depan gerbang, atau lewat di jalan raya); null = sembunyi */
  pedagang: (jenis: 'bakso' | 'sate' | null, gerak?: 'henti' | 'lewat') => void;
  /** dipanggil tepat setelah tiap gambar selesai digambar (untuk memotret kanvas) */
  setelahGambar: (fn: ((kanvas: HTMLCanvasElement) => void) | null) => void;
  /** tambahkan benda baru ke desa (tokoh/properti khusus video, misalnya arwah tukang dan rumah ghaib) */
  tambah: (o: THREE.Object3D) => void;
}

/** Posisi tokoh yang bisa disorot kamera saat merekam video. */
export interface Tokoh { ocong: THREE.Vector3; mbah: THREE.Vector3; bono: THREE.Vector3; jemuran: THREE.Vector3 }
export type Sutradara = (t: number, dt: number, kamera: THREE.PerspectiveCamera, target: THREE.Vector3, tokoh: Tokoh) => void;

export function createScene(container: HTMLElement, spots: Spot[]): DesaScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.className = 'label-layer';
  let skalaLabelKini = 0;
  container.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.sky);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300);
  camera.position.set(17.5, 19, 30);

  const controls = new OrbitControls(camera, labelRenderer.domElement);
  controls.target.set(1.5, 0, 6.5);
  controls.enableDamping = true;
  controls.minDistance = 8;
  controls.maxPolarAngle = Math.PI * 0.44;
  controls.screenSpacePanning = false; // panning slides over the ground
  /** Map: drag moves the view, right button or two fingers rotate. Walk mode: drag looks around the ghost. */
  const aturKontrol = (jalan: boolean) => {
    controls.enablePan = !jalan;
    controls.maxDistance = jalan ? 34 : 90;
    controls.mouseButtons = jalan
      ? { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }
      : { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    controls.touches = jalan ? { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE } : { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
  };
  aturKontrol(false);

  // Lights: dim blue moonlight + warm lantern glows.
  const hemi = new THREE.HemisphereLight(0x8fb0d8, 0x1a2a20, 1.25);
  scene.add(hemi);
  const moonLight = new THREE.DirectionalLight(0xb8d0ff, 1.8);
  moonLight.position.set(-20, 30, -10);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  Object.assign(moonLight.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 });
  scene.add(moonLight, moonLight.target);
  /** arah cahaya dari titik yang sedang dilihat, supaya bayangan ada di seluruh peta */
  const arahCahaya = new THREE.Vector3(-20, 30, -10);

  // Moon
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(4, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xf3edd2 }),
  );
  moon.position.set(-45, 40, -80);
  moon.visible = false; // bulan kini bagian dari cakrawala (ikut kamera, bisa gerhana)

  // Cakrawala: langit bergradasi, gunung berkabut, hutan pinus, matahari, awan, bintang, bulan
  const cakrawala = buatCakrawala();
  scene.add(cakrawala.group);

  // Ground + hills
  const ground = new THREE.Mesh(new THREE.CircleGeometry(330, 72), mat(COL.ground));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const path = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 25.5), mat(COL.path));
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.01, 3.75);
  path.receiveShadow = true;
  scene.add(path);

  // Hills; the middle one has a flat top where Pak Bono parks his bulldozer
  const bukitMat = mat(0x1a2a24);
  BUKIT.forEach(([x, z, r, h, atas], i) => {
    const hill = new THREE.Mesh(new THREE.CylinderGeometry(atas, r, h, 9), bukitMat);
    hill.position.set(x, h / 2 - 0.5, z);
    if (i === 0) hill.rotation.y = PUTAR_BUKIT_BARAT; // sisi lereng menghadap mata air, tempat air terjun
    scene.add(hill);
  });

  // Bulldozer waiting on the hill: the deadline, always visible.
  const dozer = new THREE.Group();
  const bagian = (geo: THREE.BufferGeometry, warna: number, x: number, y: number, z: number, rz = 0) => {
    const o = new THREE.Mesh(geo, mat(warna));
    o.position.set(x, y, z);
    o.rotation.z = rz;
    dozer.add(o);
  };
  for (const s of [-1, 1]) {
    bagian(new THREE.BoxGeometry(1.8, 0.56, 0.4), 0x2b2b2b, 0, 0.28, s * 0.62);
    for (const e of [-1, 1]) {
      const roda = new THREE.CylinderGeometry(0.28, 0.28, 0.4, 14).rotateX(Math.PI / 2);
      bagian(roda, 0x2b2b2b, e * 0.9, 0.28, s * 0.62);
    }
    bagian(new THREE.BoxGeometry(1, 0.12, 0.1), 0xb8871c, 1.1, 0.42, s * 0.62);
  }
  bagian(new THREE.BoxGeometry(1.9, 0.6, 0.95), 0xe0a826, 0.1, 0.8, 0);
  bagian(new THREE.BoxGeometry(0.8, 0.85, 0.95), 0x9fc4d4, -0.4, 1.5, 0);
  bagian(new THREE.BoxGeometry(1, 0.12, 1.15), 0xe0a826, -0.4, 1.98, 0);
  bagian(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8), 0x333333, 0.6, 1.35, 0.25);
  bagian(new THREE.BoxGeometry(0.14, 0.9, 2), 0x8a9196, 1.65, 0.5, 0, 0.12);
  dozer.position.set(10.5, 10.5, -55.5); // hill top = 11 - 0.5
  dozer.rotation.y = -1.1;
  dozer.scale.setScalar(1.5);
  scene.add(dozer);

  // Scattered trees (deterministic so the map looks the same every visit)
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  /** Circles the visitor cannot walk through. */
  const rintangan: { x: number; z: number; r: number }[] = [];
  /** Things that fade out while they block the view of the visitor's ghost in walk mode. */
  const penghalang: { g: THREE.Group; r: number; tinggi: number; kini: number; tuju: number; bahan: THREE.Material[]; kotak: THREE.Box3 }[] = [];
  const pohon: { x: number; z: number }[] = [];
  /** pohon yang boleh dibabat saat dusun meluas */
  const hutan: { x: number; z: number; g: THREE.Group; r: { x: number; z: number; r: number }; asal?: number }[] = [];
  const bisaPudar = (g: THREE.Group) => {
    const kotak = new THREE.Box3().setFromObject(g), bahan = new Set<THREE.Material>();
    g.traverse(o => { if ((o as THREE.Mesh).isMesh) bahan.add((o as THREE.Mesh).material as THREE.Material); });
    // Selalu "transparent" sejak awal (opacity tetap 1): kalau baru diubah saat memudar, HP harus menyusun ulang
    // shader di tengah jalan dan layar macet sesaat. Yang diganti saat memudar cukup opacity dan depthWrite.
    for (const b of bahan) b.transparent = true;
    penghalang.push({ g, r: (kotak.max.x - kotak.min.x) / 2 + 0.5, tinggi: kotak.max.y, kini: 1, tuju: 1, bahan: [...bahan], kotak });
  };
  function animasiPudar(dt: number) {
    for (const o of penghalang) {
      if (o.kini === o.tuju) continue;
      const penuh = o.kini === 1;
      o.kini += (o.tuju - o.kini) * Math.min(1, dt * 7);
      if (Math.abs(o.tuju - o.kini) < 0.01) o.kini = o.tuju;
      for (const b of o.bahan) {
        b.opacity = o.kini;
        if (penuh !== (o.kini === 1)) b.depthWrite = o.kini === 1; // masuk/keluar tembus pandang (tanpa susun ulang shader)
      }
    }
  }
  for (let i = 0; i < 160; i++) {
    const a = rand() * Math.PI * 2;
    const d = 13 + rand() * 33;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const lapang = Math.hypot(x - 16, z - 24) < 16 // keep the default camera view clear
      || terpakai(x, z, 1) || diAlun(x, z, 2) || diJalur(x, z, 1.4) // road, lake, river, graves, square, paths
      || Object.values(DUSUN).some(q => Math.hypot(x - q.x, z - q.z) < q.r0 + 4.5) // tanah lapang dusun (Gang 1-2)
      || BUKIT.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br + 1);
    if (lapang) { rand(); rand(); continue; } // burn the numbers so other trees stay put
    const g = addTree(scene, x, z, 0.8 + rand() * 0.9, rand() > 0.5), r = { x, z, r: 0.9 };
    bisaPudar(g);
    if (Math.hypot(x, z) < 27) pohon.push({ x, z });
    rintangan.push(r);
    hutan.push({ x, z, g, r });
  }
  for (const [x, z] of [[-3, -4], [6, -2], [-9, 7], [-8, -6]]) {
    bisaPudar(addTree(scene, x, z, 1, true));
    pohon.push({ x, z });
    rintangan.push({ x, z, r: 0.8 });
  }

  const alam = buatAlam();
  scene.add(alam.group);
  rintangan.push(...alam.rintangan);
  alam.tinggi.forEach(bisaPudar);

  const dekorasi = buatDekorasi();
  scene.add(dekorasi.natal, dekorasi.tahun, dekorasi.api, dekorasi.kilat);
  // Cuaca: mendung, hujan, salju. Nilai dasar cahaya disimpan setWaktu, lalu diredupkan sesuai cuaca.
  const hujan = buatHujan();
  scene.add(hujan.garis);
  const pengaturCuaca = buatPengaturCuaca();
  let cuacaAwal = false, cuacaPaksa: JenisCuaca | null = null, jenisCuaca: JenisCuaca = 'cerah', kilatPetir = 0;
  const dasarCahaya = { langit: new THREE.Color(), hemi: 1, arah: 1 };
  const KELABU = { siang: new THREE.Color(0x8d969c), malam: new THREE.Color(0x14181d) };
  const CERAH = { mendung: 0, hujan: 0, salju: 0 };
  let acara: Acara = { natal: false, tahunBaru: null, kembangApi: 0, kabar: null };
  let rintanganAcara: { x: number; z: number; r: number }[] = [];
  const rintanganTambahan: { x: number; z: number; r: number }[] = [];
  let letusCb = () => {};

  const pinggiran = buatPinggiran();
  scene.add(pinggiran.group);
  rintangan.push(...pinggiran.rintangan);
  pinggiran.tinggi.forEach(bisaPudar);
  hutan.push(...pinggiran.pohon);

  const sungai = buatSungai();
  scene.add(sungai.group);
  rintangan.push(...sungai.rintangan);
  sungai.tinggi.forEach(bisaPudar);

  // Gapura Gaib di seberang jalan lama: pintu ke Lapangan Gentayangan (lapangannya jauh dari desa, di luar jarak pandang)
  const hadapGapura = Math.atan2(1.5 - GAPURA_DESA.x, 5 - GAPURA_DESA.z); // menghadap tengah desa
  const gapuraDesa = buatGapura(0x9b6bff, GAPURA_DESA.x, GAPURA_DESA.z, hadapGapura);
  scene.add(gapuraDesa.group);
  rintangan.push(...gapuraDesa.rintangan);
  const labelGapura = document.createElement('div');
  labelGapura.className = 'label-gapura';
  const tagGapura = new CSS2DObject(labelGapura);
  tagGapura.position.set(0, 6, 0);
  gapuraDesa.group.add(tagGapura);
  const tulisLabelGapura = (acaraJalan: AcaraLapangan | null) => {
    labelGapura.textContent = '';
    const b = document.createElement('b'), i = document.createElement('span');
    b.textContent = '🌀 Gapura Gaib';
    i.textContent = acaraJalan ? `Lagi ada acara: ${acaraJalan.judul}` : 'ke Lapangan Gentayangan';
    labelGapura.classList.toggle('ramai', !!acaraJalan);
    labelGapura.append(b, i);
  };
  tulisLabelGapura(null);
  const lapangan = buatLapangan();
  lapangan.group.visible = false; // hanya digambar saat arwah ada di sana (lampunya juga, supaya desa tetap ringan)
  scene.add(lapangan.group);
  let wilayahKini: Wilayah = 'desa';
  const wilayahCb: ((w: Wilayah) => void)[] = [];
  /** posisi kiriman arwah lain → posisi di dunia */
  const keDunia = (x: number, z: number, r?: 0 | 1) => (r === 1 ? { x: PUSAT_LAPANGAN.x + x, z: PUSAT_LAPANGAN.z + z } : { x, z });
  const wilayahDi = (x: number) => (x > PUSAT_LAPANGAN.x / 2 ? 'lapangan' : 'desa');

  // Spots from data
  const labelEls = new Map<string, HTMLElement>();
  const spotPos = new Map<string, THREE.Vector3>();
  for (const s of spots) {
    const g = buildSpot(s.tipe);
    g.position.set(s.x, 0, s.z);
    g.traverse(o => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(g);
    bisaPudar(g);

    const el = document.createElement('div');
    el.className = 'spot-label' + (s.day > 0 ? ' is-new' : '');
    el.innerHTML = `<span class="spot-icon">${ICON[s.tipe]}</span>${escapeHtml(s.nama)}`;
    el.dataset.spot = s.id;
    const label = new CSS2DObject(el);
    label.position.set(0, LABEL_H[s.tipe], 0);
    g.add(label);
    labelEls.set(s.id, el);
    spotPos.set(s.id, new THREE.Vector3(s.x, 0, s.z));
    for (const [dx, r] of TUBUH[s.tipe]) rintangan.push({ x: s.x + dx, z: s.z, r });
  }

  // Mbah Kunci greets visitors inside the gate
  const mbah = buatMbahKunci();
  mbah.group.position.set(7.4, 0, 9.4);
  mbah.group.rotation.y = 0.6;
  mbah.group.scale.setScalar(1.15);
  const mbahLabel = document.createElement('div');
  mbahLabel.className = 'name-label mbah';
  mbahLabel.textContent = 'Mbah Kunci';
  const mbahTag = new CSS2DObject(mbahLabel);
  mbahTag.position.set(0, 2.65, 0);
  mbah.group.add(mbahTag, lampuWajah());
  scene.add(mbah.group);

  // Daytime cast: Pak Bono surveys while Ocong pretends to be a bolster on the clothesline
  const bono = buatPakBono();
  bono.group.scale.setScalar(1.1);
  const bonoLabel = document.createElement('div');
  bonoLabel.className = 'name-label bono';
  const bonoTag = new CSS2DObject(bonoLabel);
  bonoTag.position.set(0, 2.75, 0);
  bono.group.add(bonoTag);
  scene.add(bono.group);
  const UCAPAN = ['Pak Bono\n“Lahan kosong. Aman.”', 'Pak Bono\n“Kok ada yang lihatin?”', 'Pak Bono\n“Itu guling siapa?”', 'Pak Bono\n“Saya nggak takut.”'];
  const ruteBono = [new THREE.Vector3(8, 0, 15), new THREE.Vector3(11.5, 0, 11.5), new THREE.Vector3(12, 0, 14.8), new THREE.Vector3(9.5, 0, 13)];

  const jemuran = samaranOcong();
  jemuran.group.position.set(3.4, 0, 5.8);
  jemuran.group.rotation.y = 0.65;
  const jemuranLabel = document.createElement('div');
  jemuranLabel.className = 'name-label ocong';
  jemuranLabel.textContent = 'Guling biasa';
  const jemuranTag = new CSS2DObject(jemuranLabel);
  jemuranTag.position.set(0, jemuran.tinggi, 0);
  jemuran.group.add(jemuranTag);
  scene.add(jemuran.group);

  // Ocong
  const ocongModel = buatOcong();
  const ocong = ocongModel.group;
  scene.add(ocong);
  ocong.add(lampuWajah());
  const ocongLabel = document.createElement('div');
  ocongLabel.className = 'name-label ocong';
  ocongLabel.textContent = 'Ocong';
  const ocongTag = new CSS2DObject(ocongLabel);
  ocongTag.position.set(0, 3.15, 0);
  ocong.add(ocongTag);

  // Fireflies / wisps
  const wispGeo = new THREE.BufferGeometry();
  const N = 90;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (rand() - 0.5) * 50;
    pos[i * 3 + 1] = 0.5 + rand() * 4;
    pos[i * 3 + 2] = (rand() - 0.5) * 50;
  }
  wispGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const wispMat = new THREE.PointsMaterial({ color: 0xb9f5d0, size: 0.18, transparent: true, opacity: 0.8 });
  const wisps = new THREE.Points(wispGeo, wispMat);
  scene.add(wisps);

  // Arwah (viewer's own ghost once they have a Kartu Arwah)
  const arwahGroup = new THREE.Group();
  arwahGroup.position.set(6.5 + Math.random() * 4, 0, 1.5 + Math.random() * 5); // spread out so visitors don't stack
  arwahGroup.rotation.y = 0.55; // face the default camera
  scene.add(arwahGroup);

  let waktuBono = 0; // his rounds pause while he is busy being scared
  const takut = pasangTakut({
    scene, bono, arwah: arwahGroup, tag: bonoTag, pohon,
    mbah: () => mbah.group.position,
    tampak: p => {
      const v = new THREE.Vector3(p.x, 1.2, p.z).project(camera);
      return v.z < 1 && Math.abs(v.x) < 0.8 && v.y > -0.45 && v.y < 0.75; // clear of the buttons and the board
    },
    kata: teks => { bonoLabel.textContent = `Pak Bono\n“${teks}”`; },
    rintangan: () => [...rintangan, ...rintanganAcara, { x: mbah.group.position.x, z: mbah.group.position.z, r: 1.2 }, { x: jemuran.group.position.x, z: jemuran.group.position.z, r: 2 }],
  });

  const hewan = buatHewan();
  scene.add(hewan.group);
  // Pedagang keliling: Mas Bakso (siang) dan Pak Sate (malam) sesekali lewat
  const pedagang = buatPedagangLewat((el, tinggi, induk) => { const tag = new CSS2DObject(el); tag.position.set(0, tinggi, 0); induk.add(tag); });
  scene.add(pedagang.group);

  // Other residents: online ones mirror their owner, offline ones stroll by themselves
  const lainGroup = new THREE.Group();
  scene.add(lainGroup);
  interface Lain {
    data: Penghuni; g: THREE.Group; tubuh: THREE.Group; tujuan: THREE.Vector3; fase: number; el: HTMLElement;
    rute: Rute | null;
    /** arwah online: posisi terakhir yang diterima, kapan, dan kecepatannya (untuk menebak gerak di antara kiriman) */
    terima?: { x: number; z: number; waktu: number; vx: number; vz: number };
    /** gerak jalan natural: 0 diam .. 1 berjalan (dihaluskan) */
    laju?: number;
    /** model utuh (satu-dua mesh) untuk yang jauh, model bersendi untuk yang dekat */
    utuh?: THREE.Group; pecah?: THREE.Group | null; sendi?: Sendi; dasarY?: number;
    /** aksesoris Pasar Ghaib yang dipakai (gerakannya) */
    hiasan?: ((t: number) => void)[];
    /** arah hadap di barisan, tanpa putaran tari (mode rekam) */
    arahBaris?: number;
  }
  const lain = new Map<string, Lain>();
  const titikSpot = spots.map(s => ({ x: s.x, z: s.z, r: 1.5 }));
  const bebas = (ax: number, az: number, bx: number, bz: number) => [...rintangan, ...titikSpot, { x: 7.4, z: 9.4, r: 1.2 }].every(o => {
    const dx = bx - ax, dz = bz - az, f = Math.max(0, Math.min(1, ((o.x - ax) * dx + (o.z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(ax + dx * f - o.x, az + dz * f - o.z) > o.r + 0.7;
  });
  const hapusLabel = (g: THREE.Object3D) => g.traverse(x => { if (x instanceof CSS2DObject) x.element.remove(); });
  function rakitLain(o: Lain) {
    hapusLabel(o.g);
    o.g.clear();
    o.tubuh = new THREE.Group();
    const r = ringan(o.data.wujud ?? (o.data.level === 2 ? 'arwah2' : 'arwah1'), !!siang);
    const isi = (induk: THREE.Group, p: { biasa: THREE.BufferGeometry | null; terang: THREE.BufferGeometry | null }) => {
      for (const [geo, bahan] of [[p.biasa, bahanBiasa], [p.terang, bahanTerang]] as const) if (geo) induk.add(new THREE.Mesh(geo, bahan)); // arwah tidak punya bayangan
    };
    o.utuh = new THREE.Group();
    isi(o.utuh, r);
    o.tubuh.add(o.utuh);
    o.sendi = {};
    o.pecah = null;
    o.dasarY = r.dasarY;
    if (r.badan && r.sendi) { // kaki/tangan terpisah supaya bisa melangkah; hanya dipakai arwah yang dekat (lihat urutkanLain)
      const pecah = new THREE.Group();
      isi(pecah, r.badan);
      for (const j of r.sendi) {
        const luar = new THREE.Group(), dalam = new THREE.Group();
        luar.position.copy(j.pos);
        luar.quaternion.copy(j.arah);
        isi(dalam, j);
        luar.add(dalam);
        pecah.add(luar);
        o.sendi[j.nama] = dalam;
      }
      pecah.visible = false;
      o.tubuh.add(pecah);
      o.pecah = pecah;
    }
    o.hiasan = [];
    if (!siang) { // siang hari arwah sedang menyamar: aksesoris disimpan dulu
      const bentuk = o.data.wujud ?? (o.data.level === 2 ? 'arwah2' : 'arwah1');
      for (const id of [o.data.kepala, o.data.sekitar]) {
        const a = buatAksesori(id, bentuk, r.tinggi);
        if (!a) continue;
        (barangById(id)?.slot === 'kepala' ? o.tubuh : o.g).add(a.group);
        o.hiasan.push(a.animate);
      }
    }
    o.el = document.createElement('div');
    isiLabelLain(o);
    const tag = new CSS2DObject(o.el);
    tag.position.y = r.tinggi;
    o.g.add(o.tubuh, tag);
    urutLagi = 0;
  }
  function isiLabelLain(o: Lain) {
    const { data } = o;
    o.el.className = 'name-label lain';
    o.el.dataset.arwah = data.id;
    isiLabel(o.el, data.label, data.status, data.online);
  }
  /** Only the ghosts nearest the view centre get a name and a bubble. */
  let urutLagi = 0;
  function urutkanLain(t: number) {
    if (t < urutLagi) return;
    urutLagi = t + 0.4;
    const semua = [...lain.values()];
    semua.sort((a, b) => a.g.position.distanceToSquared(controls.target) - b.g.position.distanceToSquared(controls.target));
    const jauh = camera.position.distanceTo(controls.target) > 50; // zoomed out: fewer names, so they do not pile up
    let gelembung = 0;
    semua.forEach((o, i) => {
      // hanya 12 arwah terdekat yang kaki-tangannya digerakkan; sisanya model satu potong (hemat HP)
      if (o.pecah && o.utuh) {
        const dekat = i < 12 && !jauh;
        o.pecah.visible = dekat;
        o.utuh.visible = !dekat;
      }
      o.el.classList.toggle('jauh', i >= (jauh ? 8 : 16));
      o.el.classList.toggle('bisu', !o.data.status || ++gelembung > (jauh ? 3 : 6));
    });
  }
  /** Arwah offline yang berpapasan saling memberi jarak, supaya tidak menumpuk di satu titik. */
  const JARAK_MIN = 1.8;
  function jagaJarak(o: Lain) {
    let gx = 0, gz = 0;
    for (const b of lain.values()) {
      if (b === o) continue;
      const dx = o.tujuan.x - b.g.position.x, dz = o.tujuan.z - b.g.position.z, d = Math.hypot(dx, dz);
      if (d >= JARAK_MIN) continue;
      const arah = d > 0.01 ? Math.atan2(dz, dx) : acakDari(o.data.id)() * Math.PI * 2; // tepat bertumpuk: arah tetap per arwah
      gx += Math.cos(arah) * (JARAK_MIN - d);
      gz += Math.sin(arah) * (JARAK_MIN - d);
    }
    o.tujuan.x += gx;
    o.tujuan.z += gz;
  }
  const semu = new THREE.Object3D(); // badan bayangan untuk menghitung gerak jalan arwah lain
  let barisan: Barisan | null = null, detikVideo = 0, barisMulai = 0;
  const slotBaris = new THREE.Vector3();
  /** Tempat arwah ke-i dari n di barisan (dan sudut hadapnya). Lingkar: dua cincin berputar berlawanan. */
  function slot(b: Barisan, i: number, n: number, w: number, ke: THREE.Vector3) {
    if (b.gaya === 'lingkar') {
      const dalam = i % 2 === 0, k = dalam ? i / 2 : (i - 1) / 2, m = dalam ? Math.ceil(n / 2) : Math.floor(n / 2);
      const r = dalam ? 2.9 : 4.1, arah = dalam ? 1 : -1, sudut = (k / Math.max(1, m)) * Math.PI * 2 + (dalam ? 0 : Math.PI / m) + arah * w * 0.32;
      ke.set(b.x + Math.sin(sudut) * r, 0, b.z + Math.cos(sudut) * r);
      return sudut + arah * Math.PI / 2; // menghadap arah berjalan
    }
    const kolom = Math.ceil(Math.sqrt(n * 0.9)), baris = Math.ceil(n / kolom);
    const c = i % kolom, r = Math.floor(i / kolom), diBaris = r === baris - 1 ? n - r * kolom : kolom;
    const lx = (c - (diBaris - 1) / 2) * 1.4 + (r % 2 ? 0.35 : -0.35), lz = ((baris - 1) / 2 - r) * 1.35; // baris belakang sedikit bergeser supaya wajahnya terlihat
    const kx = Math.cos(b.hadap), kz = -Math.sin(b.hadap), dx = Math.sin(b.hadap), dz = Math.cos(b.hadap);
    ke.set(b.x + kx * lx + dx * lz, 0, b.z + kz * lx + dz * lz);
    return b.hadap;
  }
  /** Koreografi: true = arwah ini diatur barisan (lewati gerak biasa). */
  function gerakBaris(o: Lain, i: number, n: number, t: number, dt: number) {
    const b = barisan!;
    const w = detikVideo, hadap = slot(b, i, n, w, slotBaris), p = o.g.position;
    o.g.visible = wilayahDi(slotBaris.x) === wilayahKini;
    let d = Math.hypot(slotBaris.x - p.x, slotBaris.z - p.z);
    if (d > 14) { // terlalu jauh: muncul dari arah luar barisan, lalu berjalan masuk
      const ax = (p.x - slotBaris.x) / d, az = (p.z - slotBaris.z) / d, jauh = 7 + (i % 5) * 1.3;
      p.set(slotBaris.x + ax * jauh, 0, slotBaris.z + az * jauh);
      d = jauh;
    }
    o.tujuan.copy(slotBaris);
    const lingkar = b.gaya === 'lingkar', tiba = d < 0.06;
    if (!tiba) {
      const v = Math.min(d, (lingkar ? Math.max(1.6, d * 3) : 3.2) * dt);
      p.x += ((slotBaris.x - p.x) / d) * v; p.z += ((slotBaris.z - p.z) / d) * v;
    }
    const jalan = !tiba && d > 0.25;
    const arahJalan = Math.atan2(slotBaris.x - p.x, slotBaris.z - p.z);
    const mau = jalan && !lingkar ? arahJalan : hadap;
    const r0 = o.arahBaris ?? o.g.rotation.y;
    o.arahBaris = r0 + Math.atan2(Math.sin(mau - r0), Math.cos(mau - r0)) * Math.min(1, dt * 7);
    const dasar = o.dasarY ?? 0, sendi = o.sendi ?? {};
    for (const j of Object.values(sendi)) j!.rotation.x = 0;
    semu.position.set(0, dasar, 0); semu.rotation.set(0, 0, 0); semu.scale.setScalar(1);
    o.laju = (o.laju ?? 0) + (((jalan || lingkar) ? 0.8 : 0) - (o.laju ?? 0)) * Math.min(1, dt * 6);
    let putar = 0;
    if (jalan || lingkar) GAYA_JALAN[o.data.wujud ?? 'arwah'](t + (lingkar ? 0 : o.fase), o.laju, semu, o.pecah?.visible ? sendi : {});
    else {
      // semua memakai jam video yang sama: gerakannya benar-benar serempak
      const kolom = Math.ceil(Math.sqrt(n * 0.9));
      const geser = b.gaya === 'ombak' ? (i % kolom) * 0.5 : 0;
      const ketuk = (w - barisMulai) / KETUKAN_BARIS - geser;
      if (b.gaya === 'seirama' || b.gaya === 'ombak') {
        const naik = ketuk > 0 ? Math.pow(Math.abs(Math.sin(Math.PI * ketuk)), 1.6) : 0;
        semu.position.y = dasar + naik * 0.38;
        semu.rotation.z = ketuk > 0 ? Math.sin((Math.PI * ketuk) / 2) * 0.26 : 0; // goyang kiri-kanan tiap dua ketuk
        const fase8 = ((ketuk % 8) + 8) % 8; // tiap delapan ketuk: berputar satu kali di ketuk ke-6 sampai ke-8
        if (ketuk > 0 && fase8 > 6) putar = THREE.MathUtils.smoothstep(fase8, 6, 8) * Math.PI * 2;
        const pendar = 1 - Math.min(1, Math.abs(ketuk - Math.round(ketuk)) * 4);
        semu.scale.set(1 + pendar * 0.06, 1 - pendar * 0.08, 1 + pendar * 0.06); // mendarat: badan memipih sedikit
      } else if (b.gaya === 'sujud') {
        const q = THREE.MathUtils.smoothstep(w - barisMulai, 0.2, 1.2);
        semu.rotation.x = q * 0.75;
        semu.position.y = dasar - q * 0.12;
      } else semu.position.y = dasar + (Math.sin((w / KETUKAN_BARIS) * Math.PI) + 1) * 0.03; // bernapas bareng
    }
    o.g.rotation.y = o.arahBaris + putar;
    o.tubuh.position.y = semu.position.y - dasar;
    o.tubuh.rotation.copy(semu.rotation);
    o.tubuh.scale.copy(semu.scale);
  }

  function animasiLain(t: number, dt: number) {
    const kini = Date.now() / 1000;
    if (barisan) {
      const semuaLain = [...lain.values()];
      semuaLain.forEach((o, i) => gerakBaris(o, i, semuaLain.length, t, dt));
      return;
    }
    for (const o of lain.values()) {
      if (o.hiasan?.length) for (const f of o.hiasan) f(t);
      // Siang hari arwah offline sedang menyamar, jadi diam di tempat yang sama untuk semua orang (titik rute di awal blok 6 jam).
      const melangkah = !!o.rute && posisiRute(o.rute, siang ? Math.floor(kini / 21600) * 21600 : kini, o.tujuan) && !siang;
      if (o.rute) jagaJarak(o);
      else if (o.terima) { // tebak posisi di antara kiriman: lanjutkan arah geraknya paling lama 0,6 detik
        const umur = Math.min(performance.now() / 1000 - o.terima.waktu, 0.6);
        o.tujuan.set(o.terima.x + o.terima.vx * umur, 0, o.terima.z + o.terima.vz * umur);
      }
      const p = o.g.position;
      if (Math.hypot(o.tujuan.x - p.x, o.tujuan.z - p.z) > 80) p.copy(o.tujuan); // lewat gapura: langsung pindah, bukan berjalan jauh
      o.g.visible = wilayahDi(o.tujuan.x) === wilayahKini; // yang di wilayah lain tidak digambar
      if (!o.g.visible) continue;
      const dx = o.tujuan.x - p.x, dz = o.tujuan.z - p.z, d = Math.hypot(dx, dz);
      const jalan = d > 0.05 || melangkah;
      if (d > 0.001) {
        // arwah online: kejar posisi tebakan dengan halus (tidak jalan-berhenti-jalan tiap kiriman posisi)
        const v = o.terima ? Math.min(d, Math.max(d * 6, 1.5) * dt) : Math.min(d, Math.max(4.6, d * 1.5) * dt);
        p.x += (dx / d) * v;
        p.z += (dz / d) * v;
        const arah = Math.atan2(dx, dz), r = o.g.rotation.y;
        if (jalan) o.g.rotation.y += Math.atan2(Math.sin(arah - r), Math.cos(arah - r)) * Math.min(1, dt * (o.rute ? 4 : 8));
      }
      const diam = siang; // disguises hold still
      if (siang) { // samaran siang: tetap memantul seperti dulu
        o.tubuh.position.y = jalan ? Math.abs(Math.sin(t * (o.rute ? 4 : 8) + o.fase)) * 0.2 : diam ? 0 : (Math.sin(t * 1.8 + o.fase) + 1) * 0.05;
        o.tubuh.rotation.z = diam && !jalan ? 0 : Math.sin(t * 1.4 + o.fase) * 0.04;
        continue;
      }
      // Malam: gerak jalan natural sesuai wujud (pocong melompat, tuyul melangkah kecil, genderuwo berat, dst.)
      o.laju = (o.laju ?? 0) + ((jalan ? (o.rute ? 0.75 : 1) : 0) - (o.laju ?? 0)) * Math.min(1, dt * 6);
      const dasar = o.dasarY ?? 0;
      semu.position.set(0, dasar + (Math.sin(t * 1.8 + o.fase) + 1) * 0.05, 0);
      semu.rotation.set(0, 0, Math.sin(t * 1.4 + o.fase) * 0.04);
      semu.scale.setScalar(1);
      const sendi = o.sendi ?? {};
      for (const j of Object.values(sendi)) j!.rotation.x = 0;
      if (o.laju > 0.01) GAYA_JALAN[o.data.wujud ?? 'arwah'](t + o.fase, o.laju, semu, o.pecah?.visible ? sendi : {});
      o.tubuh.position.y = semu.position.y - dasar;
      o.tubuh.rotation.copy(semu.rotation);
      o.tubuh.scale.copy(semu.scale);
    }
  }

  // Tapping a ghost or its label. OrbitControls captures the pointer, so the label is remembered at pointerdown.
  let pilihCb: (p: Penghuni | null) => void = () => {};
  let tekan: { x: number; y: number; t: number; label: HTMLElement | null } | null = null;
  labelRenderer.domElement.addEventListener('pointerdown', e => {
    tekan = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, t: e.timeStamp, label: (e.target as HTMLElement).closest<HTMLElement>('[data-arwah]') } : null;
  });
  labelRenderer.domElement.addEventListener('pointerup', e => {
    const awal = tekan;
    tekan = null;
    if (!awal || !e.isPrimary || Math.hypot(e.clientX - awal.x, e.clientY - awal.y) > 8 || e.timeStamp - awal.t > 600) return;
    if (awal.label) { const id = awal.label.dataset.arwah!; if (id === 'saya') pilihCb(null); else { const o = lain.get(id); if (o) pilihCb(o.data); } return; }
    const kotak = container.getBoundingClientRect(), atas = new THREE.Vector3(), tengah = new THREE.Vector3();
    let pilihan: Penghuni | null | undefined, terdekat = 1;
    const cek = (p: THREE.Vector3, isi: Penghuni | null) => {
      tengah.set(p.x, 1.2, p.z).project(camera);
      if (tengah.z > 1) return;
      atas.set(p.x, 2.5, p.z).project(camera);
      const x = kotak.left + ((tengah.x + 1) / 2) * kotak.width, y = kotak.top + ((1 - tengah.y) / 2) * kotak.height;
      const r = Math.max(16, ((atas.y - tengah.y) / 2) * kotak.height);
      const s = Math.hypot(e.clientX - x, e.clientY - y) / r;
      if (s < terdekat) { terdekat = s; pilihan = isi; }
    };
    if (arwahTerakhir) cek(arwahGroup.position, null);
    for (const o of lain.values()) cek(o.g.position, o.data);
    if (pilihan !== undefined) pilihCb(pilihan);
  });

  // Walk mode
  let jalanAktif = false;
  const gerak = { x: 0, y: 0, lari: false };
  /** masukan joystick/tombol yang dihaluskan: mulai, berhenti, dan belok tidak menyentak */
  const gerakHalus = { x: 0, y: 0, lari: 0 };
  let dekatCb: (id: string | null) => void = () => {};
  let dekatKini: string | null = null;
  let kameraAwal: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
  const titikDanau = new THREE.Vector3(DANAU.x, 0, DANAU.z), titikRambu = new THREE.Vector3(RAMBU.x, 0, RAMBU.z), titikKubur = KUBURAN.map(k => new THREE.Vector3(k.x, 0, k.z));
  const tokoh: { id: string; pos: () => THREE.Vector3; r: number; ada: () => boolean }[] = [
    { id: 'mbah', pos: () => mbah.group.position, r: 2.6, ada: () => true },
    { id: 'ocong', pos: () => (siang ? jemuran.group.position : ocong.position), r: 2.8, ada: () => true },
    { id: 'bono', pos: () => bono.group.position, r: 2.8, ada: () => !!siang && !takut.aktif() },
    { id: 'kucing', pos: () => hewan.kucing.position, r: 2, ada: () => true },
    { id: 'bakso', pos: () => pedagang.pos(), r: 2.6, ada: () => pedagang.aktif() === 'bakso' },
    { id: 'sate', pos: () => pedagang.pos(), r: 2.6, ada: () => pedagang.aktif() === 'sate' },
    { id: 'danau', pos: () => titikDanau, r: DANAU.r + 2.4, ada: () => true },
    ...titikKubur.map((q, i) => ({ id: 'kuburan', pos: () => q, r: KUBURAN[i].n > 4 ? 4.6 : 2.6, ada: () => true })),
    ...([['sawah', SAWAH, 9.5], ['bambu', BAMBU, 5], ['pos', POS, 4]] as const).map(([id, q, r]) => ({ id, pos: () => new THREE.Vector3(q.x, 0, q.z), r, ada: () => true })),
    { id: 'pohonnatal', pos: () => new THREE.Vector3(POHON_NATAL.x, 0, POHON_NATAL.z), r: 3.2, ada: () => acara.natal },
    { id: 'manusiasalju', pos: () => new THREE.Vector3(MANUSIA_SALJU.x, 0, MANUSIA_SALJU.z), r: 2.2, ada: () => acara.natal },
    { id: 'spanduktahun', pos: () => new THREE.Vector3(SPANDUK_TAHUN.x, 0, SPANDUK_TAHUN.z), r: 3, ada: () => acara.tahunBaru !== null },
    { id: 'jalanraya', pos: () => titikRambu, r: 2.8, ada: () => true },
    { id: 'studio', pos: () => new THREE.Vector3(STUDIO.x, 0, STUDIO.z), r: STUDIO.r + 0.6, ada: () => wilayahKini === 'desa' },
    ...spots.map(s => ({ id: s.id, pos: () => spotPos.get(s.id)!, r: s.tipe === 'rumah' ? 4.2 : 3, ada: () => true })),
    { id: 'gapura', pos: () => new THREE.Vector3(GAPURA_DESA.x, 0, GAPURA_DESA.z), r: 3.4, ada: () => wilayahKini === 'desa' },
    { id: 'gapurapulang', pos: () => new THREE.Vector3(lapangan.gapuraPulang.x, 0, lapangan.gapuraPulang.z), r: 3.4, ada: () => wilayahKini === 'lapangan' },
    { id: 'papanlapangan', pos: () => new THREE.Vector3(lapangan.papan.x, 0, lapangan.papan.z), r: 2.6, ada: () => wilayahKini === 'lapangan' },
  ];

  function langkah(dt: number) {
    const p = arwahGroup.position;
    const h = Math.min(1, dt * 12);
    gerakHalus.x += (gerak.x - gerakHalus.x) * h;
    gerakHalus.y += (gerak.y - gerakHalus.y) * h;
    gerakHalus.lari += ((gerak.lari ? 1 : 0) - gerakHalus.lari) * Math.min(1, dt * 5);
    const kuat = Math.min(1, Math.hypot(gerakHalus.x, gerakHalus.y));
    const lama = p.clone();
    if (kuat > 0.03) {
      const maju = Math.atan2(controls.target.x - camera.position.x, controls.target.z - camera.position.z);
      const arah = maju - Math.atan2(gerakHalus.x, gerakHalus.y);
      const v = (4.6 + 3.4 * gerakHalus.lari) * kuat * dt;
      p.x += Math.sin(arah) * v;
      p.z += Math.cos(arah) * v;
      const beda = Math.atan2(Math.sin(arah - arwahGroup.rotation.y), Math.cos(arah - arwahGroup.rotation.y));
      if (kuat > 0.15) arwahGroup.rotation.y += beda * Math.min(1, dt * 9); // saat mengerem tidak berputar sendiri
      const halangan = wilayahKini === 'lapangan' ? lapangan.rintangan : [...rintangan, ...rintanganAcara, ...rintanganTambahan, { x: mbah.group.position.x, z: mbah.group.position.z, r: 1.2 }];
      for (const o of halangan) {
        const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), min = o.r + 0.4;
        if (d < min && d > 0.001) { p.x = o.x + (dx / d) * min; p.z = o.z + (dz / d) * min; }
      }
      const batas = Math.hypot(p.x, p.z);
      if (wilayahKini === 'lapangan') {
        const dx = p.x - PUSAT_LAPANGAN.x, dz = p.z - PUSAT_LAPANGAN.z, jauh = Math.hypot(dx, dz);
        if (jauh > LUAS_LAPANGAN) { p.x = PUSAT_LAPANGAN.x + (dx * LUAS_LAPANGAN) / jauh; p.z = PUSAT_LAPANGAN.z + (dz * LUAS_LAPANGAN) / jauh; }
      } else if (batas > LUAS) { p.x *= LUAS / batas; p.z *= LUAS / batas; }
    }
    const laju = dt > 0 ? Math.hypot(p.x - lama.x, p.z - lama.z) / dt / 4.6 : 0;
    lajuSaya += (Math.min(1.8, laju) - lajuSaya) * Math.min(1, dt * 8);
    // Carry the camera along by the same step, then ease the target onto the ghost
    camera.position.add(p.clone().sub(lama));
    controls.target.add(p.clone().sub(lama));
    const geser = new THREE.Vector3(p.x, 1.3, p.z).sub(controls.target).multiplyScalar(Math.min(1, dt * 5));
    controls.target.add(geser);
    camera.position.add(geser);

    // Fade whatever really blocks the line of sight: between camera and ghost, and tall enough to reach it
    const vx = p.x - camera.position.x, vz = p.z - camera.position.z, vv = vx * vx + vz * vz;
    for (const o of penghalang) {
      const ox = o.g.position.x - camera.position.x, oz = o.g.position.z - camera.position.z;
      const f = (ox * vx + oz * vz) / vv, tepi = o.r / Math.sqrt(vv);
      const garis = camera.position.y + (0.8 - camera.position.y) * Math.min(1, f + tepi); // lowest sight line over the object
      const lega = o.tuju < 1 ? 0.4 : 0; // a little slack so it does not flicker at the edge
      const halang = f > -tepi && f < 1 - 0.3 / Math.sqrt(vv) && Math.hypot(ox - f * vx, oz - f * vz) < o.r + lega && o.tinggi + lega > garis;
      o.tuju = halang ? 0.32 : 1;
    }

    let id: string | null = null, skor = 1;
    for (const o of tokoh) {
      if (!o.ada()) continue;
      const q = o.pos();
      const s = Math.hypot(q.x - p.x, q.z - p.z) / o.r;
      if (s < skor) { skor = s; id = o.id; }
    }
    if (id !== dekatKini) { dekatKini = id; dekatCb(id); }
  }
  let arwahModel: { animate: (t: number, laju?: number) => void } | null = null;
  /** laju jalan arwah sendiri (0 diam, 1 jalan, ~1,7 lari), dihaluskan */
  let lajuSaya = 0;
  let arwahTerakhir: [string, (HantuId | null)?, (1 | 2)?, (string | null)?, (Pakai | null)?] | null = null;
  let hiasanSaya: ((t: number) => void)[] = [];
  let siang: boolean | null = null;
  let jamKini = 20;
  /** Lapangan Gentayangan selalu malam (supaya acara tetap seru walau di dunia nyata masih siang) */
  const JAM_LAPANGAN = 22;
  const jamPakai = () => (wilayahKini === 'lapangan' ? JAM_LAPANGAN : jamKini);

  // Ocong hops between spots along a loop
  const route = [new THREE.Vector3(0, 0, 7), new THREE.Vector3(2, 0, 4), new THREE.Vector3(-4, 0, 3), new THREE.Vector3(0, 0, -1)];

  // Mbah Kunci berkeliling desa: jalan pelan dari tempat ke tempat, berhenti sebentar di tiap tempat
  const MBAH_RUTE: [number, number, number][] = [ // x, z, lama berhenti (detik); 0 = hanya titik belok
    [7.4, 9.4, 10], [4.5, 8.0, 0], [0.5, 6.8, 8], [-1.5, 5.2, 0], [-5.2, 4.8, 8], [-7.5, 8.5, 0], [-9.6, 11.6, 9],
    [-4.5, 8.2, 0], [0.2, 2.0, 0], [3.4, 0.4, 8], [7.5, 0.8, 0], [11.4, 3.6, 9], [9.6, 6.4, 0],
  ];
  const KEC_MBAH = 1.05;
  const langkahMbah: { dari: THREE.Vector3; ke: THREE.Vector3; mulai: number; jalan: number; henti: number }[] = [];
  let putaranMbah = 0;
  MBAH_RUTE.forEach(([x, z, h], i) => {
    const [x2, z2] = MBAH_RUTE[(i + 1) % MBAH_RUTE.length];
    const dari = new THREE.Vector3(x, 0, z), ke = new THREE.Vector3(x2, 0, z2);
    const jalan = dari.distanceTo(ke) / KEC_MBAH;
    langkahMbah.push({ dari, ke, mulai: putaranMbah, jalan, henti: h });
    putaranMbah += h + jalan;
  });
  let arahMbah = 0.6;
  let mbahTetap: { x: number; z: number; hadap: number } | null = null;
  function gerakMbah(t: number, dt: number) {
    const w = (t + 4) % putaranMbah;
    const l = langkahMbah.find(q => w >= q.mulai && w < q.mulai + q.henti + q.jalan) ?? langkahMbah[0];
    const lokal = w - l.mulai, berjalan = lokal >= l.henti;
    const k = berjalan ? (lokal - l.henti) / l.jalan : 0;
    const halus = k * k * (3 - 2 * k) * 0.3 + k * 0.7; // mulai dan berhenti tidak menyentak
    mbah.group.position.lerpVectors(l.dari, l.ke, halus);
    // jalan: menghadap arah langkah; berhenti: menoleh ke arah kamera (sedikit menyerong)
    const keKamera = Math.atan2(camera.position.x - mbah.group.position.x, camera.position.z - mbah.group.position.z);
    const langkah = Math.atan2(l.ke.x - l.dari.x, l.ke.z - l.dari.z);
    const tujuan = berjalan ? langkah + Math.sin(keKamera - langkah) * 0.35 : keKamera - 0.25;
    arahMbah += Math.atan2(Math.sin(tujuan - arahMbah), Math.cos(tujuan - arahMbah)) * Math.min(1, dt * 3);
    mbah.group.rotation.y = arahMbah;
    const b = mbah.bagian?.badan;
    if (b) {
      b.position.y = berjalan ? Math.abs(Math.sin(t * 5.2)) * 0.05 : 0;
      b.rotation.x = berjalan ? 0.06 : 0;
      b.rotation.z += berjalan ? Math.sin(t * 5.2) * 0.05 : 0;
    }
  }
  if (import.meta.env.DEV) Object.assign(window, { __arwah: arwahGroup });
  if (import.meta.env.DEV) Object.assign(window, { __kamera: (x: number, y: number, z: number, tx = 0, tz = 0) => { controls.maxDistance = 400; camera.far = 600; camera.updateProjectionMatrix(); camera.position.set(x, y, z); controls.target.set(tx, 0, tz); controls.update(); } });
  if (import.meta.env.DEV) Object.assign(window, { __peta: () => ({ rintangan, spot: spots.map(q => ({ id: q.id, x: q.x, z: q.z, tipe: q.tipe })), luas: LUAS }) });
  if (import.meta.env.DEV) { // pemeriksaan untuk pengembang: rute tidak menembus pohon/rumah
    setTimeout(() => langkahMbah.forEach((q, i) => {
      const garis = new THREE.Line3(q.dari, q.ke), dekat = new THREE.Vector3();
      for (const o of [...rintangan, ...titikSpot]) {
        garis.closestPointToPoint(new THREE.Vector3(o.x, 0, o.z), true, dekat);
        if (Math.hypot(dekat.x - o.x, dekat.z - o.z) < o.r + 0.35) console.warn('rute Mbah menabrak', i, o);
      }
    }), 500);
  }
  let leg = 0;
  let legT = 0;

  let focusTarget: THREE.Vector3 | null = null;
  /** camera move started by the zoom and recenter buttons */
  let kameraTuju: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
  const beranda = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  controls.addEventListener('start', () => { focusTarget = kameraTuju = null; });

  let framed = false;
  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h);
    labelRenderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!framed && w > 0) {
      // Portrait screens see less sideways: back the camera off so the whole village fits.
      framed = true;
      const dir = camera.position.clone().sub(controls.target);
      const dist = dir.length() * (camera.aspect < 1 ? 1.55 : 1);
      camera.position.copy(controls.target).add(dir.setLength(dist));
      beranda.pos.copy(camera.position);
      beranda.target.copy(controls.target);
    }
  };
  new ResizeObserver(resize).observe(container);
  resize();

  const tiapGambarTambahan: ((t: number, dt: number, malam: number) => void)[] = [];
  let malamKini = 1;
  let sutradaraFn: Sutradara | null = null;
  let setelahGambar: ((kanvas: HTMLCanvasElement) => void) | null = null;
  /** mode rekam: tokoh utama diatur sutradara, tidak bergerak sendiri */
  let dikendali = false;
  let umpet: { x: number; z: number; hadap: number } | null = null, ketahuan = false;
  const sinar = new THREE.Ray(), titikKena = new THREE.Vector3();
  const clock = new THREE.Clock();
  // Resolusi adaptif: kalau HP tidak sanggup menggambar mulus (di bawah ~48 gambar per detik), ketajaman
  // diturunkan bertahap (2 → 1,75 → … → 1) supaya gerakan tetap halus. Mode rekam video selalu tajam penuh.
  const layarSentuh = matchMedia('(pointer: coarse)').matches;
  let rasio = Math.min(window.devicePixelRatio, layarSentuh ? 1.75 : 2);
  renderer.setPixelRatio(rasio);
  let ukurMulai = performance.now() + 4000, ukurJumlah = 0, ukurTotal = 0, ukurLalu = 0;
  const ukurKelancaran = () => {
    const kini = performance.now(), selang = kini - ukurLalu;
    ukurLalu = kini;
    if (document.hidden || document.body.classList.contains('rekam') || rasio <= 1 || kini < ukurMulai) return;
    if (selang > 250) { ukurJumlah = ukurTotal = 0; return; } // tab baru aktif lagi / jeda panjang: jangan dihitung
    ukurJumlah++;
    ukurTotal += selang;
    if (ukurTotal < 2000) return;
    if (ukurTotal / ukurJumlah > 1000 / 48) {
      rasio = Math.max(1, rasio - 0.25);
      renderer.setPixelRatio(rasio);
      ukurMulai = kini + 1000; // beri waktu sebentar sebelum mengukur lagi
    }
    ukurJumlah = ukurTotal = 0;
  };

  renderer.setAnimationLoop(() => {
    ukurKelancaran();
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    if (!dikendali && umpet && ketahuan) {
      // Ketahuan: melompat-lompat kesal di tempat, menghadap kamera
      const lompat = (t * 2.2) % 1;
      ocong.position.set(umpet.x, lompat < 0.6 ? Math.sin((lompat / 0.6) * Math.PI) * 0.5 : 0, umpet.z);
      ocong.rotation.set(0, Math.atan2(camera.position.x - umpet.x, camera.position.z - umpet.z), Math.sin(t * 9) * 0.08);
      ocongModel.kedip?.(t);
      ocong.scale.setScalar(1.15);
    } else if (!dikendali && umpet) {
      // Petak umpet: berjongkok di balik pohon/rumah, sesekali mengintip ke kiri-kanan dan gemetar menahan tawa
      const intip = Math.sin(t * 0.9) > 0.55 ? Math.sin(t * 0.9 * 3) * 0.35 : 0;
      ocong.position.set(umpet.x, Math.max(0, Math.sin(t * 13) * 0.02), umpet.z);
      ocong.rotation.set(0, umpet.hadap + intip, Math.sin(t * 2.3) * 0.06 + intip * 0.25);
      ocongModel.kedip?.(t);
      ocong.scale.set(1.12, 0.78, 1.12);
    } else if (!dikendali) {
    // Hop: move in short arcs, pause between hops
    legT += dt * 0.25;
    if (legT >= 1) { legT = 0; leg = (leg + 1) % route.length; }
    const a = route[leg];
    const b = route[(leg + 1) % route.length];
    const hops = 6;
    const hopPhase = (legT * hops) % 1;
    const hopIndex = Math.floor(legT * hops);
    const stepT = Math.min(1, (hopIndex + Math.min(hopPhase / 0.6, 1)) / hops);
    ocong.position.lerpVectors(a, b, stepT);
    ocong.position.y = hopPhase < 0.6 ? Math.sin((hopPhase / 0.6) * Math.PI) * 0.6 : 0;
    // Mostly face the viewer, leaning toward the hop direction, so the mascot never shows only his back
    const jalan = Math.atan2(b.x - a.x, b.z - a.z);
    const keKamera = Math.atan2(camera.position.x - ocong.position.x, camera.position.z - ocong.position.z);
    const tujuan = keKamera + Math.sin(jalan - keKamera) * 0.6;
    const beda = Math.atan2(Math.sin(tujuan - ocong.rotation.y), Math.cos(tujuan - ocong.rotation.y));
    ocong.rotation.y += beda * Math.min(1, dt * 6);
    const squash = hopPhase > 0.6 ? 1 - Math.sin(((hopPhase - 0.6) / 0.4) * Math.PI) * 0.12 : 1;
    const k = 1.15; // Ocong a bit bigger than the other ghosts
    ocongModel.kedip?.(t);
    ocong.scale.set(k / Math.sqrt(squash), k * squash, k / Math.sqrt(squash));
    }

    // Wisps drift
    const p = wispGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) p.setY(i, 0.6 + ((Math.sin(t * 0.6 + i) + 1) / 2) * 3.5);
    p.needsUpdate = true;

    if (!dikendali) {
      mbah.animate(t);
      if (mbahTetap) { mbah.group.position.set(mbahTetap.x, 0.36, mbahTetap.z); mbah.group.rotation.y = arahMbah = mbahTetap.hadap; } // di lantai pendopo
      else gerakMbah(t, dt);
    }
    if (siang && !dikendali) {
      jemuran.animate(t);
      if (takut.aktif()) takut.animate(t, dt);
      else {
        waktuBono += dt;
        bono.animate(t);
        const p = (waktuBono / 9) % ruteBono.length;
        const i = Math.floor(p);
        const dari = ruteBono[i], ke = ruteBono[(i + 1) % ruteBono.length];
        bono.group.position.lerpVectors(dari, ke, p - i);
        const keKamera = Math.atan2(camera.position.x - bono.group.position.x, camera.position.z - bono.group.position.z);
        bono.group.rotation.y = keKamera + Math.sin(Math.atan2(ke.x - dari.x, ke.z - dari.z) - keKamera) * 0.9;
        // A disguise that walks is a bad disguise
        const curiga = jalanAktif && Math.hypot(gerak.x, gerak.y) > 0.1 && arwahGroup.position.distanceTo(bono.group.position) < 7;
        const ucapan = curiga ? 'Pak Bono\n“LHO, KOK JALAN?!”' : UCAPAN[i];
        if (bonoLabel.textContent !== ucapan) bonoLabel.textContent = ucapan;
      }
    }
    if (!jalanAktif) lajuSaya += (0 - lajuSaya) * Math.min(1, dt * 8);
    arwahModel?.animate(t, lajuSaya);
    for (const f of hiasanSaya) f(t);
    hewan.animate(t);
    pedagang.sembunyikan(dikendali);
    pedagang.animate(t);
    alam.animate(t);
    sungai.animate(t);
    animasiPohonLentera(t);
    animasiLain(t, dt);
    if (dekorasi.animate(t, dt, controls.target, suasana(jamPakai()).malam > 0.45 ? acara.kembangApi : 0, camera)) letusCb();
    urutkanLain(t);
    if (jalanAktif) langkah(dt);
    animasiPudar(dt);

    if (focusTarget) {
      controls.target.lerp(focusTarget, 0.08);
      if (controls.target.distanceTo(focusTarget) < 0.05) focusTarget = null;
    }
    if (kameraTuju) {
      const k = 1 - Math.exp(-dt * 9);
      camera.position.lerp(kameraTuju.pos, k);
      controls.target.lerp(kameraTuju.target, k);
      if (camera.position.distanceTo(kameraTuju.pos) < 0.05) kameraTuju = null;
    }
    for (const f of tiapGambarTambahan) f(t, dt, malamKini);
    if (pengaturCuaca.langkah(dt) || kilatPetir > 0) {
      // petir sesekali saat hujan lebat: langit berkilat sebentar
      kilatPetir = Math.max(0, kilatPetir - dt);
      terapkanCuaca();
    }
    if (wilayahKini === 'desa' && pengaturCuaca.kini.hujan > 0.7 && !document.body.classList.contains('rekam') && Math.random() < dt / 14) kilatPetir = 0.35;
    hujan.animate(dt, controls.target, wilayahKini === 'desa' ? pengaturCuaca.kini.hujan : 0, malamKini);
    cakrawala.animate(t, camera.position);
    if (wilayahKini === 'lapangan') lapangan.animate(t, dt, malamKini);
    else gapuraDesa.animate(t);
    if (sutradaraFn) sutradaraFn(t, dt, camera, controls.target, { ocong: ocong.position, mbah: mbah.group.position, bono: bono.group.position, jemuran: jemuran.group.position });
    // mode rekam: kamera film boleh dekat dan rendah, jadi batas jarak/sudut OrbitControls tidak dipakai
    if (sutradaraFn) camera.lookAt(controls.target);
    else controls.update();
    const pusat = wilayahKini === 'lapangan' ? PUSAT_LAPANGAN : null, batasKamera = pusat ? LUAS_LAPANGAN + 6 : LUAS + 4;
    const tx = controls.target.x - (pusat?.x ?? 0), tz = controls.target.z - (pusat?.z ?? 0);
    const jauhTengah = Math.hypot(tx, tz);
    if (!sutradaraFn && !jalanAktif && jauhTengah > batasKamera) { // keep the village (or the field) within reach
      const f = batasKamera / jauhTengah - 1, gx = tx * f, gz = tz * f;
      controls.target.x += gx; controls.target.z += gz;
      camera.position.x += gx; camera.position.z += gz;
    }
    // Digeser per 4 unit supaya tepi bayangan tidak bergetar saat kamera bergerak
    moonLight.target.position.set(Math.round(controls.target.x / 4) * 4, 0, Math.round(controls.target.z / 4) * 4);
    moonLight.position.copy(moonLight.target.position).add(arahCahaya);
    renderer.render(scene, camera);
    setelahGambar?.(renderer.domElement);
    // label mengecil saat kamera menjauh supaya tokoh dan arwah tetap terlihat; gelembung obrolan disembunyikan dari jauh
    const jarakKamera = camera.position.distanceTo(controls.target);
    const skalaLabel = Math.round(THREE.MathUtils.clamp(1 - (jarakKamera - 16) / 70, 0.5, 1) * 20) / 20;
    if (skalaLabel !== skalaLabelKini) {
      skalaLabelKini = skalaLabel;
      labelRenderer.domElement.style.setProperty('--skala-label', String(skalaLabel));
      labelRenderer.domElement.classList.toggle('label-jauh', jarakKamera > 34);
    }
    labelRenderer.render(scene, camera);
  });

  /** Night-only lights fade out as the sun comes up. */
  const terapkanMalam = (malam: number) =>
    scene.traverse(o => { if (o.userData.malam) (o as THREE.PointLight).intensity = o.userData.malam * malam; });

  /** Redupkan langit dan cahaya sesuai cuaca. Lapangan Gentayangan selalu cerah (tempat acara). */
  const terapkanCuaca = () => {
    const c = wilayahKini === 'lapangan' ? CERAH : pengaturCuaca.kini;
    const m = c.mendung;
    (scene.background as THREE.Color).copy(dasarCahaya.langit).lerp(KELABU.malam.clone().lerp(KELABU.siang, 1 - malamKini), m * 0.65);
    const petir = kilatPetir > 0 ? (Math.sin(kilatPetir * 40) > 0 ? 2.2 : 0.6) * (kilatPetir / 0.35) : 0;
    hemi.intensity = dasarCahaya.hemi * (1 - m * 0.4) + petir;
    moonLight.intensity = dasarCahaya.arah * (1 - m * 0.7);
    cakrawala.setMendung(m);
    dekorasi.setSalju(c.salju);
  };

  const hasil: DesaScene = {
    setCuaca(j) {
      cuacaPaksa = j;
      jenisCuaca = j ?? cuacaKini(jamKini);
      pengaturCuaca.setJenis(jenisCuaca, true); // dipaksa (video): langsung berganti, tanpa peralihan setengah menit
      terapkanCuaca();
    },
    cuaca: () => jenisCuaca,
    setWaktu(jamAsli) {
      jamKini = jamAsli;
      const jam = jamPakai();
      const s = suasana(jam);
      malamKini = s.malam;
      (scene.background as THREE.Color).copy(s.langit);
      hemi.color.copy(s.hemi);
      hemi.groundColor.setHex(0x1a2a20).lerp(new THREE.Color(0x6f8a5c), 1 - s.malam);
      hemi.intensity = s.hemiKuat;
      (ground.material as THREE.MeshStandardMaterial).color.setHex(COL.ground).lerp(new THREE.Color(0x6f9c55), 1 - s.malam);
      (path.material as THREE.MeshStandardMaterial).color.setHex(COL.path).lerp(new THREE.Color(0xa98a5f), 1 - s.malam);
      bukitMat.color.setHex(0x1a2a24).lerp(new THREE.Color(0x5f9247), 1 - s.malam);
      moonLight.color.copy(s.arah);
      moonLight.intensity = s.arahKuat;
      // Below 0.5 "night" the light is the sun: east in the morning, west in the evening, in front of the village
      if (s.malam >= 0.5) arahCahaya.set(-20, 30, -10);
      else arahCahaya.set((12 - jam) * 4, 30, 16);
      cakrawala.setWaktu(jam, s.malam);
      wispMat.opacity = 0.8 * s.malam;
      wisps.visible = s.malam > 0.05;
      terapkanMalam(s.malam);
      hewan.setMalam(s.malam);
      pedagang.setMalam(s.malam);
      alam.setMalam(s.malam);
      pinggiran.setMalam(s.malam);
      sungai.setMalam(s.malam);
      dasarCahaya.langit.copy(s.langit);
      dasarCahaya.hemi = s.hemiKuat;
      dasarCahaya.arah = s.arahKuat;
      if (!cuacaPaksa) {
        const j = cuacaKini(jamKini);
        if (j !== jenisCuaca || !cuacaAwal) { jenisCuaca = j; pengaturCuaca.setJenis(j); cuacaAwal = true; }
      }
      terapkanCuaca();
      if (acara.natal) { // tanah, jalan setapak, dan bukit tertutup salju tipis
        const putih = new THREE.Color(s.malam > 0.5 ? 0x7d8f99 : 0xdce6ea);
        (ground.material as THREE.MeshStandardMaterial).color.lerp(putih, 0.45);
        (path.material as THREE.MeshStandardMaterial).color.lerp(putih, 0.3);
        sungai.setSalju(putih, 0.3); // alun-alun dan jalan setapak ikut bersalju, supaya warnanya sama dengan jalan tengah
        pinggiran.setSalju(putih, 0.3);
        bukitMat.color.lerp(putih, 0.55);
      }

      const kiniSiang = faseDari(jam).id === 'siang';
      if (kiniSiang === siang) return;
      siang = kiniSiang;
      // CSS2DRenderer hides labels of invisible parents, so toggling the groups is enough.
      ocong.visible = !siang;
      jemuran.group.visible = siang;
      bono.group.visible = siang;
      if (takut.aktif()) takut.selesai();
      lain.forEach(rakitLain);
      if (arwahTerakhir) this.addArwah(...arwahTerakhir);
    },
    posisi: () => ({ x: arwahGroup.position.x, z: arwahGroup.position.z }),
    posisiDaring: () => {
      const p = arwahGroup.position;
      return wilayahKini === 'lapangan' ? { x: p.x - PUSAT_LAPANGAN.x, z: p.z - PUSAT_LAPANGAN.z, r: 1 } : { x: p.x, z: p.z, r: 0 };
    },
    wilayah: () => wilayahKini,
    onWilayah(cb) { wilayahCb.push(cb); },
    pindahWilayah(w) {
      if (w === wilayahKini) return;
      wilayahKini = w;
      lapangan.group.visible = w === 'lapangan';
      cakrawala.group.visible = w === 'desa'; // lapangan punya bukit dan bulannya sendiri
      const tuju = w === 'lapangan' ? lapangan.datang
        : { x: GAPURA_DESA.x + Math.sin(hadapGapura) * 3.2, z: GAPURA_DESA.z + Math.cos(hadapGapura) * 3.2, hadap: hadapGapura };
      arwahGroup.position.set(tuju.x, 0, tuju.z);
      arwahGroup.rotation.y = tuju.hadap;
      // kamera di belakang arwah, sedikit dari atas
      focusTarget = kameraTuju = null;
      controls.target.set(tuju.x, 1.3, tuju.z);
      camera.position.set(tuju.x - Math.sin(tuju.hadap) * 10, 11, tuju.z - Math.cos(tuju.hadap) * 10); // cukup tinggi supaya tidak terhalang gapura
      controls.update();
      dekatKini = null;
      dekatCb(null);
      hasil.setWaktu(jamKini); // lapangan selalu malam; kembali ke desa ikut jam asli
      wilayahCb.forEach(cb => cb(w));
    },
    setGerhana(ya) { cakrawala.setGerhana(ya); },
    setAcaraLapangan(a) {
      lapangan.setAcara(a);
      tulisLabelGapura(a.jalan);
    },
    setLain(daftar) {
      const ada = new Set(daftar.map(d => d.id));
      for (const [id, o] of lain) if (!ada.has(id)) { hapusLabel(o.g); lainGroup.remove(o.g); lain.delete(id); }
      for (const d of daftar) {
        const o = lain.get(d.id);
        if (o) {
          const lama = o.data;
          o.data = d;
          if (d.pos && (!lama.pos || lama.pos.r !== d.pos.r)) { const w = keDunia(d.pos.x, d.pos.z, d.pos.r); o.rute = null; o.tujuan.set(w.x, 0, w.z); } // newer positions arrive through gerakLain
          if (!d.pos && !o.rute) o.rute = buatRute(d.id, bebas);
          if (lama.wujud !== d.wujud || lama.level !== d.level || lama.kepala !== d.kepala || lama.sekitar !== d.sekitar) rakitLain(o);
          else if (lama.label !== d.label || lama.status !== d.status || lama.online !== d.online) { isiLabelLain(o); urutLagi = 0; }
          continue;
        }
        const baru = { data: d, g: new THREE.Group(), tujuan: new THREE.Vector3(), fase: acakDari(d.id)() * 100, rute: d.pos ? null : buatRute(d.id, bebas) } as Lain;
        if (d.pos) { const w = keDunia(d.pos.x, d.pos.z, d.pos.r); baru.tujuan.set(w.x, 0, w.z); }
        else posisiRute(baru.rute!, Date.now() / 1000, baru.tujuan);
        baru.g.position.copy(baru.tujuan);
        baru.g.rotation.y = 0.55;
        rakitLain(baru);
        lain.set(d.id, baru);
        lainGroup.add(baru.g);
      }
    },
    onPilih(cb) { pilihCb = cb; },
    gerakLain(id, x, z, r) {
      const o = lain.get(id);
      if (!o || o.rute) return;
      const w = keDunia(x, z, r), kini = performance.now() / 1000, lalu = o.terima;
      let vx = 0, vz = 0;
      if (lalu && kini - lalu.waktu > 0.05 && kini - lalu.waktu < 2) {
        vx = (w.x - lalu.x) / (kini - lalu.waktu);
        vz = (w.z - lalu.z) / (kini - lalu.waktu);
        const cepat = Math.hypot(vx, vz);
        if (cepat > 10) { vx *= 10 / cepat; vz *= 10 / cepat; } // loncatan (misal lewat gapura) tidak ditebak
      }
      o.terima = { x: w.x, z: w.z, waktu: kini, vx, vz };
      o.tujuan.set(w.x, 0, w.z);
    },
    setJalan(aktif) {
      if (aktif === jalanAktif) return;
      jalanAktif = aktif;
      focusTarget = null;
      gerak.x = gerak.y = 0;
      kameraTuju = null;
      aturKontrol(aktif);
      if (aktif) {
        kameraAwal = { pos: camera.position.clone(), target: controls.target.clone() };
        const p = arwahGroup.position;
        controls.target.set(p.x, 1.3, p.z);
        const jauh = camera.aspect < 1 ? 1.4 : 1; // portrait screens see less sideways
        camera.position.set(p.x + 5.5 * jauh, 1.3 + 5.7 * jauh, p.z + 9 * jauh);
      } else {
        penghalang.forEach(o => (o.tuju = 1));
        if (kameraAwal) { camera.position.copy(kameraAwal.pos); controls.target.copy(kameraAwal.target); }
        if (dekatKini) { dekatKini = null; dekatCb(null); }
      }
    },
    takuti: () => !!siang && takut.mulai(arwahTerakhir?.[1] ?? null),
    setGerak(x, y, lari = false) { Object.assign(gerak, { x, y, lari }); },
    onDekat(cb) { dekatCb = cb; },
    onLetus(cb) { letusCb = cb; },
    setAcara(a) {
      const lama = acara;
      acara = a;
      dekorasi.natal.visible = a.natal;
      dekorasi.tahun.visible = a.tahunBaru !== null;
      if (a.tahunBaru) dekorasi.setTahun(a.tahunBaru);
      dekorasi.api.visible = a.kembangApi > 0 || lama.kembangApi > 0; // sisa letusan tetap selesai
      rintanganAcara = [...(a.natal ? dekorasi.rintangan.natal : []), ...(a.tahunBaru ? dekorasi.rintangan.tahun : [])];
      if (lama.natal !== a.natal) this.setWaktu(jamKini);
    },
    kamera(aksi) {
      focusTarget = null;
      if (aksi === 'pusat') {
        if (wilayahKini === 'lapangan') {
          const target = new THREE.Vector3(PUSAT_LAPANGAN.x, 0, PUSAT_LAPANGAN.z + 1);
          kameraTuju = { pos: target.clone().add(new THREE.Vector3(0, 20, 26)), target };
        } else kameraTuju = { pos: beranda.pos.clone(), target: beranda.target.clone() };
        return;
      }
      const asal = kameraTuju ?? { pos: camera.position, target: controls.target };
      const arah = asal.pos.clone().sub(asal.target);
      arah.setLength(THREE.MathUtils.clamp(arah.length() * (aksi === 'dekat' ? 0.7 : 1.4), controls.minDistance, controls.maxDistance));
      kameraTuju = { pos: asal.target.clone().add(arah), target: asal.target.clone() };
    },
    onGeser(cb) { controls.addEventListener('start', cb); },
    pemeran: () => ({
      mbah, ocong: ocongModel, bono, jemuran,
      tambah(o) { scene.add(o); },
      kendali(ya) {
        dikendali = ya;
        if (ya) { if (takut.aktif()) takut.selesai(); ocong.scale.setScalar(1); ocong.rotation.set(0, 0, 0); }
      },
      halangan(dari, ke, catat) {
        const arah = ke.clone().sub(dari), jarak = arah.length();
        sinar.set(dari, arah.divideScalar(jarak));
        let n = 0;
        for (const o of penghalang) {
          if (!o.g.visible) continue;
          // kotak sedikit diperkecil: ujung daun yang menyentuh tepi gambar tidak dihitung menghalangi
          const uk = o.kotak.getSize(new THREE.Vector3());
          const k = o.kotak.clone().expandByVector(new THREE.Vector3(uk.x > 1.2 ? -0.25 : 0.05, 0, uk.z > 1.2 ? -0.25 : 0.05));
          if (sinar.intersectBox(k, titikKena) && titikKena.distanceTo(dari) < jarak - 0.6) { n++; catat?.(k); }
        }
        // jemuran juga bisa menutupi tokoh di belakangnya
        if (jemuran.group.visible) {
          const k = new THREE.Box3().setFromObject(jemuran.group).expandByScalar(-0.15);
          if (sinar.intersectBox(k, titikKena) && titikKena.distanceTo(dari) < jarak - 1.2 && !k.containsPoint(ke)) { n++; catat?.(k); }
        }
        return n;
      },
      didalam: (v, tepi = 0.3) => penghalang.some(o => o.g.visible && o.kotak.clone().expandByScalar(tepi).containsPoint(v)),
      lapang: (x, z, r) => (wilayahDi(x) === 'lapangan' ? lapangan.rintangan : [...rintangan, ...titikSpot]).every(o => Math.hypot(o.x - x, o.z - z) > o.r + r),
      warga: () => [...lain.values()].map(o => o.g),
      barisan(b) {
        const ganti = !barisan || !b || barisan.gaya !== b.gaya;
        if (ganti) barisMulai = detikVideo;
        if (!b) for (const o of lain.values()) { o.arahBaris = undefined; o.tubuh.rotation.set(0, 0, 0); o.tubuh.scale.setScalar(1); }
        barisan = b;
      },
      waktuVideo(w) { detikVideo = w; },
      pedagang(jenis, gerak = 'henti') { pedagang.paksa(jenis, gerak); },
      wilayah(w) {
        if (w === wilayahKini) return;
        wilayahKini = w;
        lapangan.group.visible = w === 'lapangan';
        cakrawala.group.visible = w === 'desa';
        hasil.setWaktu(jamKini);
      },
      setelahGambar(fn) { setelahGambar = fn; },
    }),
    sutradara(fn) {
      sutradaraFn = fn;
      controls.enabled = !fn;
      focusTarget = kameraTuju = null;
    },
    tambahan(o, tiapGambar) { scene.add(o); if (tiapGambar) tiapGambarTambahan.push(tiapGambar); },
    rintangan: () => ({ rintangan, spot: titikSpot }),
    halangi(o) { rintanganTambahan.push(o); },
    mbahDi(tempat) { mbahTetap = tempat; if (!tempat) mbah.group.position.y = 0; },
    babat(titik) {
      for (const h of hutan) {
        const tebang = titik.some(q => Math.hypot(q.x - h.x, q.z - h.z) < 2.4);
        h.asal ??= h.r.r;
        h.g.visible = !tebang;
        h.r.r = tebang ? 0 : h.asal;
      }
    },
    label(el, induk, tinggi) { const tag = new CSS2DObject(el); tag.position.set(0, tinggi, 0); induk.add(tag); },
    umpetOcong(titik, ya = false) {
      umpet = titik;
      ketahuan = ya;
      ocongLabel.style.visibility = titik && !ya ? 'hidden' : '';
      if (!titik) ocong.rotation.set(0, ocong.rotation.y, 0);
    },
    fokusKe(x, z, dekat = false) {
      focusTarget = null;
      const tuju = new THREE.Vector3(x, 0, z), arah = camera.position.clone().sub(controls.target);
      if (dekat) arah.setLength(Math.max(controls.minDistance + 4, 14));
      kameraTuju = { pos: tuju.clone().add(arah), target: tuju };
    },
    kameraKini: () => ({ pos: camera.position, lihat: controls.target }),
    focusSpot(id) {
      const v = spotPos.get(id);
      if (!v) return;
      focusTarget = v.clone();
      labelEls.forEach(el => el.classList.toggle('is-focus', el.dataset.spot === id));
    },
    ucap(id, teks) {
      const el = id === 'saya' ? arwahGroup.getObjectByProperty('isCSS2DObject', true) as CSS2DObject | undefined : null;
      const tujuan = id === 'saya' ? el?.element : id === 'ocong' ? (siang ? jemuranLabel : ocongLabel) : id === 'mbah' ? mbahLabel : lain.get(id)?.el;
      if (!tujuan) return;
      tujuan.querySelector('.ucap')?.remove();
      const g = document.createElement('span'), huruf = [...teks];
      g.className = 'gelembung ucap';
      g.textContent = huruf.length > MAKS_UCAP ? `${huruf.slice(0, MAKS_UCAP).join('').trimEnd()}…` : teks;
      tujuan.append(g);
      setTimeout(() => g.remove(), 9000);
    },
    addArwah(label, wujud, level = 1, status = null, pakai = null) {
      arwahTerakhir = [label, wujud, level, status, pakai];
      hiasanSaya = [];
      // CSS2DObject removes its element only when it is itself detached, so drop old tags explicitly.
      arwahGroup.traverse(o => { if (o instanceof CSS2DObject) o.element.remove(); });
      arwahGroup.clear();
      const el = document.createElement('div');
      el.className = 'name-label arwah';
      el.dataset.arwah = 'saya';
      isiLabel(el, label, status);
      const tag = new CSS2DObject(el);
      if (siang) {
        const s = wujud ? buatSamaran(wujud) : samaranArwah();
        arwahModel = s;
        s.group.traverse(o => { o.castShadow = false; }); // arwah tidak punya bayangan, samaran juga
        isiLabel(el, `${label}\npura-pura jadi ${s.jadi}`, status);
        tag.position.set(0, s.tinggi, 0);
        s.group.add(tag);
        arwahGroup.add(s.group);
        return;
      }
      const model = wujud ? buatHantu(wujud) : buatArwah({ level });
      model.group.traverse(o => { o.castShadow = false; }); // arwah tidak punya bayangan
      arwahModel = model;
      const bentuk = wujud ?? (level === 2 ? 'arwah2' : 'arwah1'), badan = model.group.children[0];
      for (const id of [pakai?.kepala, pakai?.sekitar]) {
        const a = buatAksesori(id, bentuk, wujud ? 3 : 3.2);
        if (!a) continue;
        if (barangById(id)?.slot === 'kepala' && badan) { a.group.position.y -= badan.position.y; badan.add(a.group); } // ikut badan yang naik-turun
        else model.group.add(a.group);
        hiasanSaya.push(a.animate);
      }
      tag.position.set(0, wujud ? 3 : 3.2, 0);
      model.group.add(tag, lampuWajah());
      arwahGroup.add(model.group);
      terapkanMalam(suasana(jamPakai()).malam);
    },
  };
  return hasil;
}

/** Jumlah huruf pesan obrolan di gelembung peta; selengkapnya di tab Ngobrol. */
const MAKS_UCAP = 60;
/** Jumlah huruf status di gelembung; selengkapnya di kartu identitas. */
const MAKS_GELEMBUNG = 40;
/** Nama, tanda online (titik penuh) atau offline (lingkaran kosong), dan gelembung status. */
function isiLabel(el: HTMLElement, teks: string, status?: string | null, online?: boolean) {
  el.textContent = teks;
  if (online !== undefined) {
    const t = document.createElement('i');
    t.className = online ? 'titik on' : 'titik';
    t.setAttribute('role', 'img');
    t.setAttribute('aria-label', online ? 'online' : 'offline');
    el.prepend(t);
  }
  if (status) {
    const huruf = [...status], g = document.createElement('span');
    g.className = 'gelembung';
    g.textContent = huruf.length > MAKS_GELEMBUNG ? `${huruf.slice(0, MAKS_GELEMBUNG).join('').trimEnd()}…` : status;
    el.append(g);
  }
}

/** Angka acak yang selalu sama untuk id yang sama. */
function acakDari(id: string) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h = Math.imul(h ^ (h >>> 13), 3266489917);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Jalan-jalan arwah offline: bolak-balik di jalur tetap. Dihitung dari id dan jam, jadi semua orang melihatnya di tempat yang sama. */
interface Rute { titik: { x: number; z: number }[]; mulai: number[]; total: number; geser: number }
const JALAN_SANTAI = 1.1, JEDA = 5; // unit per detik, detik berhenti di tiap titik
function buatRute(id: string, bebas: (ax: number, az: number, bx: number, bz: number) => boolean): Rute {
  const acak = acakDari(id);
  // Rumah tiap arwah tersebar rata di seluruh peta (bukan hanya dekat desa), jadi yang offline tidak berkumpul.
  const jauhMaks = LUAS - 8;
  let x = 0, z = 6;
  for (let i = 0; i < 120; i++) {
    const a = acak() * Math.PI * 2, d = 5 + Math.sqrt(acak()) * (jauhMaks - 5), cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    if (bebas(cx, cz, cx, cz)) { x = cx; z = cz; break; }
  }
  const rumah = { x, z };
  // Jalan-jalan di sekitar rumahnya saja (paling jauh 9 langkah dari rumah).
  const maju = [rumah];
  for (let i = 0; i < 80 && maju.length < 6; i++) {
    const p = maju[maju.length - 1], a = acak() * Math.PI * 2, d = 3 + acak() * 5, q = { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d };
    if (Math.hypot(q.x - rumah.x, q.z - rumah.z) < 9 && Math.hypot(q.x, q.z) < LUAS - 4 && bebas(p.x, p.z, q.x, q.z)) maju.push(q);
  }
  const titik = [...maju, ...maju.slice(1, -1).reverse()], mulai: number[] = [];
  let total = 0;
  titik.forEach((p, i) => {
    const q = titik[(i + 1) % titik.length];
    mulai.push(total);
    total += JEDA + Math.hypot(q.x - p.x, q.z - p.z) / JALAN_SANTAI;
  });
  return { titik, mulai, total, geser: acak() * total };
}
/** Mengisi `ke` dengan posisi saat itu; true bila sedang melangkah. */
function posisiRute(r: Rute, detik: number, ke: THREE.Vector3) {
  const t = (detik + r.geser) % r.total;
  let i = r.mulai.length - 1;
  while (r.mulai[i] > t) i--;
  const a = r.titik[i], b = r.titik[(i + 1) % r.titik.length], lama = (r.mulai[i + 1] ?? r.total) - r.mulai[i] - JEDA;
  const f = lama > 0 ? Math.max(0, (t - r.mulai[i] - JEDA) / lama) : 0;
  ke.set(a.x + (b.x - a.x) * f, 0, a.z + (b.z - a.z) * f);
  return f > 0;
}

/** The moon sits behind the village, so faces need their own soft fill light. */
function lampuWajah() {
  const l = new THREE.PointLight(0xdfeaff, 17, 8, 1.6);
  l.position.set(0.5, 4, 3); // above head height, so a visitor standing in front is not blown out
  l.userData.malam = 17; // full night intensity, scaled down by daylight
  return l;
}

const ICON: Record<SpotTipe, string> = {
  gerbang: '⛩',
  spanduk: '🚧',
  rumah: '🏚',
  lentera: '🏮',
  beringin: '🌳',
  sumur: '🕳',
  makam: '🪦',
};

/** Collision circles per spot type: [x offset, radius]. */
const TUBUH: Record<SpotTipe, [number, number][]> = {
  gerbang: [[-2, 0.7], [2, 0.7]], spanduk: [[-1, 0.6], [0, 0.6], [1, 0.6]], rumah: [[0, 2.5]], lentera: [[0, 0.9]], beringin: [[0, 1.6]], sumur: [[0, 1.6]], makam: [[0, 1.4]],
};

const LABEL_H: Record<SpotTipe, number> = {
  gerbang: 4.4, spanduk: 0.1, rumah: 4.6, lentera: 5.4, beringin: 7.5, sumur: 2.4, makam: 1.8,
};

function addTree(scene: THREE.Scene, x: number, z: number, s: number, dead: boolean): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.25 * s, 1.6 * s, 6), mat(COL.trunk));
  trunk.position.y = 0.8 * s;
  g.add(trunk);
  if (dead) {
    for (let i = 0; i < 3; i++) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.08 * s, 1 * s, 5), mat(COL.trunk));
      br.position.set(0, 1.5 * s, 0);
      br.rotation.set(0.7, (i * Math.PI * 2) / 3, 0.5);
      br.translateY(0.4 * s);
      g.add(br);
    }
  } else {
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1 * s, 2.4 * s, 6), mat(COL.leafDark));
    crown.position.y = 2.6 * s;
    g.add(crown);
  }
  g.position.set(x, 0, z);
  g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  scene.add(g);
  return g;
}

function buildSpot(tipe: SpotTipe): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  switch (tipe) {
    case 'gerbang': {
      add(new THREE.CylinderGeometry(0.2, 0.25, 3.4, 6), mat(COL.woodDark), -2, 1.7, 0);
      add(new THREE.CylinderGeometry(0.2, 0.25, 3.4, 6), mat(COL.woodDark), 2, 1.7, 0);
      add(new THREE.BoxGeometry(5, 0.3, 0.4), mat(COL.wood), 0, 3.3, 0);
      const sign = add(new THREE.BoxGeometry(3, 0.7, 0.12), mat(COL.wood), 0, 2.7, 0.15);
      sign.rotation.z = -0.06; // a little crooked
      tulisan(sign, 2.9, 0.62, 0.065, '#4a3626', [
        { teks: 'DESA ANGKER', y: 0.42, besar: 0.56, warna: '#f6e3b4' },
        { teks: 'Manusia harap lapor Mbah Kunci', y: 0.83, besar: 0.2, warna: '#d8c08c' },
      ]);
      break;
    }
    case 'spanduk': {
      add(new THREE.BoxGeometry(0.1, 2.4, 0.1), mat(0x888888), -1.3, 1.2, 0);
      add(new THREE.BoxGeometry(0.1, 2.4, 0.1), mat(0x888888), 1.3, 1.2, 0);
      const kain = add(new THREE.BoxGeometry(2.8, 1.2, 0.05), mat(0xd9a326), 0, 1.9, 0);
      tulisan(kain, 2.46, 1.16, 0.03, '#f2bd35', [
        { teks: 'SEGERA DIBANGUN', y: 0.2, besar: 0.17, warna: '#a3271c' },
        { teks: 'GRIYA MULUS', y: 0.48, besar: 0.34, warna: '#1d1a16' },
        { teks: 'Perumahan bebas hantu*', y: 0.72, besar: 0.14, warna: '#1d1a16' },
        { teks: '*kata Pak Bono', y: 0.89, besar: 0.11, warna: '#5d4310' },
      ]);
      break;
    }
    case 'rumah': {
      add(new THREE.BoxGeometry(3.2, 2.2, 2.6), mat(0x4a4038), 0, 1.1, 0);
      const roof = add(new THREE.ConeGeometry(2.6, 1.6, 4), mat(0x2f2620), 0, 3, 0);
      roof.rotation.y = Math.PI / 4;
      roof.rotation.z = 0.08; // sagging roof
      add(new THREE.BoxGeometry(0.8, 1.3, 0.05), mat(0x111111), 0.4, 0.65, 1.31);
      add(new THREE.BoxGeometry(0.6, 0.5, 0.05), mat(0x2b3b2a, { emissive: 0x335533, emissiveIntensity: 0.6 }), -0.8, 1.4, 1.31);
      break;
    }
    case 'lentera': {
      // pohon randu alas tua berlentera (pohonlentera.ts)
      const titik = buatPohonLentera(g);
      const light = new THREE.PointLight(COL.glow, 12, 11, 1.6);
      light.position.copy(titik);
      light.userData.malam = 12;
      g.add(light);
      break;
    }
    case 'beringin': {
      add(new THREE.CylinderGeometry(0.7, 1.1, 5, 8), mat(COL.trunk), 0, 2.5, 0);
      add(new THREE.IcosahedronGeometry(3.2, 0), mat(COL.leafDark), 0, 6, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        add(new THREE.CylinderGeometry(0.04, 0.04, 3.5, 4), mat(COL.trunk), Math.cos(a) * 2, 2.4, Math.sin(a) * 2);
      }
      break;
    }
    case 'sumur': {
      add(new THREE.CylinderGeometry(1, 1.1, 0.9, 10, 1, true), mat(COL.stone, { side: THREE.DoubleSide }), 0, 0.45, 0);
      add(new THREE.CircleGeometry(0.95, 10), mat(0x050505), 0, 0.3, 0).rotation.x = -Math.PI / 2;
      add(new THREE.BoxGeometry(0.12, 1.8, 0.12), mat(COL.wood), -0.9, 0.9, 0);
      add(new THREE.BoxGeometry(0.12, 1.8, 0.12), mat(COL.wood), 0.9, 0.9, 0);
      add(new THREE.BoxGeometry(2, 0.12, 0.12), mat(COL.wood), 0, 1.8, 0);
      break;
    }
    case 'makam': {
      for (let i = 0; i < 4; i++) {
        const st = add(new THREE.BoxGeometry(0.5, 0.9, 0.15), mat(COL.stone), (i % 2) * 1.4 - 0.7, 0.45, Math.floor(i / 2) * 1.4 - 0.7);
        st.rotation.z = (i - 1.5) * 0.08;
      }
      break;
    }
  }
  return g;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
