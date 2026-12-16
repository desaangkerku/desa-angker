// Panggung video: tokoh utama (Mbah Kunci, Ocong, Pak Bono) beradegan sesuai rencana video.
// Tiap adegan menyebut lokasi dan siapa saja yang tampil beserta aksinya; tokoh yang tidak disebut disembunyikan,
// jadi tidak ada lagi tokoh yang berdiri diam menghalangi kamera.
// Semua gerak dihitung dari waktu adegan (bukan dari gambar sebelumnya), jadi hasil rekaman selalu sama.
import * as THREE from 'three';
import type { Pemeran } from './scene';
import { bola, m, mesh } from './hantu3d';
import { buatArwahTukang, buatKentongan, buatRumahGhaib, buatTandaKeramat, type ArwahTukang } from './tukang';
import { buatKapak, buatPohonTebang } from './proyek';
import { hitungKavling } from './kavling';
import { BATU_MAKS, saatBatu } from './rekam-pilihan';
import { tempatOcong } from './petakumpet';
import { keDunia, LANTAI, TEMPAT_DALAM } from './studio';
import { KAMAR, KASUR } from './set-kamar';
import { PODCAST, KURSI_PODCAST, TURUN_PODCAST } from './set-podcast';
import { STUDIO } from './tataletak';
/** Tempat pemain di lokasi studio: di depan tangga pendopo. */
const STUDIO_DEPAN = keDunia(0, 3.5);

/** tukang = rombongan arwah tukang dari desa sebelah (mandor arwah + 2 pekerja), hanya muncul malam hari */
export type Siapa = 'mbah' | 'ocong' | 'bono' | 'tukang';
export const SIAPA: Siapa[] = ['mbah', 'ocong', 'bono', 'tukang'];

/** Aksi tokoh. Kunci = nama di rencana; teks = penjelasan untuk AI penyusun rencana (bot Telegram). */
export const AKSI = {
  diam: 'berdiri santai, bernapas, sesekali melirik',
  bicara: 'bercerita ke kamera sambil menggerakkan tangan dan mulut',
  lambai: 'melambai ke kamera menyapa penonton',
  tunjuk: 'menunjuk ke tokoh lain atau ke jemuran',
  tertawa: 'tertawa terpingkal-pingkal',
  angguk: 'mengangguk-angguk setuju',
  geleng: 'menggeleng-geleng heran',
  kaget: 'terlonjak kaget, mata melotot',
  gemetar: 'gemetar ketakutan',
  kabur: 'lari tunggang langgang keluar layar',
  masuk: 'berjalan masuk dari samping ke tempatnya',
  jalan: 'berjalan melintas di depan kamera',
  cari: 'celingak-celinguk mencari sesuatu',
  curiga: 'mendekat pelan sambil memicingkan mata',
  intip: 'mengintip dari samping lalu sembunyi lagi',
  sembunyi: 'meringkuk bersembunyi, gemetar',
  pingsan: 'jatuh pingsan terlentang',
  tidur: 'tidur terlentang di kasur (lokasi kamar), mata terpejam, napas pelan',
  ketindihan: 'terlentang kaku di kasur (lokasi kamar), mata melotot, gemetar tidak bisa bergerak',
  bangun_kaget: 'terlentang di kasur lalu terduduk/terlonjak bangun kaget (lokasi kamar)',
  catat: 'menulis di papan jepit (Pak Bono)',
  angkat_kunci: 'mengangkat kunci raksasa yang bersinar (Mbah Kunci)',
  lompat: 'melompat-lompat girang',
  nyamar: 'menyamar jadi guling di jemuran, sesekali membuka mata (Ocong)',
  menakuti: 'meloncat dari persembunyian mengagetkan, "BAA!" (Ocong)',
  merinding: 'merinding: bulu kuduk berdiri (helm terangkat-angkat), memeluk diri sendiri, menengok kiri-kanan ke arah batu keramat (Pak Bono)',
  panggil: 'memukul kentongan tiga kali memanggil arwah tukang (Mbah Kunci, malam)',
  tebang: 'menebang pohon dengan kapak: TOK... TOK... lalu pohonnya tumbang BRUKK (Pak Bono, di lokasi proyek; kalau pohonnya sudah tumbang, ia memotong-motong batangnya jadi tumpukan kayu)',
  bangun: 'membangun rumah ghaib super cepat seperti timelapse: papan beterbangan, rumah bercahaya muncul satu per satu (arwah tukang, malam)',
} as const;
export type Aksi = keyof typeof AKSI;

/** Tempat adegan. pusat = titik tengah panggung, depan = arah kamera dari panggung (radian, 0 = dari selatan / +z). */
export const LOKASI = {
  jemuran: { pusat: [3.4, 5.8], depan: 0.65, teks: 'jemuran tempat Ocong menyamar jadi guling di siang hari' },
  gerbang: { pusat: [2.2, 11.6], depan: 0.2, teks: 'depan gerbang desa (Gerbang Desa)' },
  spanduk: { pusat: [6.4, 12.4], depan: 0.5, teks: 'dekat spanduk proyek perumahan Griya Mulus' },
  rumah: { pusat: [-5.2, 4.8], depan: 0.25, teks: 'depan Rumah Kosong' },
  lentera: { pusat: [1.9, 0.2], depan: -2.75, teks: 'di bawah Lentera Pohon: randu alas tua meranggas di tengah alun-alun, lentera merah berayun, kain merah, gagak, sesajen' },
  kuburan: { pusat: [-11.2, 13.4], depan: 0.4, teks: 'kuburan desa' },
  danau: { pusat: [13.2, 2.2], depan: 0.9, teks: 'tepi danau' },
  tengah: { pusat: [0.5, 5.5], depan: 0.4, teks: 'jalan setapak di tengah desa' },
  kavling: { pusat: [-17.6, -4.5], depan: 1.5, teks: 'kavling Dusun Rawa (Blok Rawa), rumah ghaib para arwah melingkar di sekitar rawa katak' },
  proyek: { pusat: [27, 10], depan: -1.15, teks: 'Zona Proyek Pak Bono di timur desa dekat jalan raya, tempat pohon yang ditebang' },
  gapura: { pusat: [6, 21.2], depan: -2.87, teks: 'depan Gapura Gaib (pusaran ungu) di rumput seberang jalan raya, pintu ke Lapangan Gentayangan' },
  alun: { pusat: [-0.4, -1.4], depan: -2.35, teks: 'tengah alun-alun desa yang luas, Lentera Pohon (randu alas tua berlentera merah) di belakang, bangku kayu, tiang lampu' },
  jembatan: { pusat: [0.9, -8.4], depan: 0.3, teks: 'ujung jembatan kayu di atas sungai, menyeberang ke Dusun Beringin' },
  beringin: { pusat: [0.6, -20.6], depan: 0.15, teks: 'Dusun Beringin, di depan pohon beringin keramat' },
  sumur: { pusat: [26.9, -5.4], depan: 0.25, teks: 'Dusun Sumur, di depan sumur tua' },
  airterjun: { pusat: [-16.6, -31.2], depan: 1.41, teks: 'tepi mata air di kaki bukit barat, air terjun turun dari lereng bukit jadi hulu sungai desa' },
  barisan: { pusat: [1.2, -7.5], depan: Math.PI, teks: 'depan barisan arwah warga di alun-alun utara; randu alas berlentera merah di belakang barisan' },
  warung: { pusat: [-2.6, 16.9], depan: 0.25, teks: 'tepi jalan raya depan gerbang desa, tempat pedagang keliling (Mas Bakso siang, Pak Sate malam) berhenti' },
  umpet: { pusat: [0, 0], depan: 0, teks: 'tempat Ocong ngumpet malam ini di Petak Umpet Ocong (di balik pohon atau rumah; letaknya beda tiap hari)' },
  pasar: { pusat: [700, -1.6], depan: 0, teks: 'Pasar Ghaib di Lapangan Gentayangan (lewat Gapura Gaib): dua lapak berlampion di depan panggung, Tuyul Juragan jualan topi dan mahkota, Mbak Kunti jualan lentera, kunang-kunang, kelelawar; spanduk panggung bertuliskan Pasar Ghaib' },
  unggun: { pusat: [keDunia(...TEMPAT_DALAM.unggun.pusat).x, keDunia(...TEMPAT_DALAM.unggun.pusat).z], depan: STUDIO.hadap, teks: 'di dalam Studio Kumpul Arwah, depan api unggun dan kursi goyang Mbah (set Dongeng Mbah). Aksi yang cocok: bicara, angguk, geleng, kaget, gemetar, tunjuk, tertawa, angkat_kunci, diam' },
  kelas: { pusat: [keDunia(...TEMPAT_DALAM.kelas.pusat).x, keDunia(...TEMPAT_DALAM.kelas.pusat).z], depan: STUDIO.hadap, teks: 'di dalam Studio Kumpul Arwah, depan papan tulis Kelas Malam; Mbak Kunti berdiri di samping papan. Aksi yang cocok: bicara, tunjuk, angguk, geleng, kaget, tertawa, diam' },
  studio: { pusat: [STUDIO_DEPAN.x, STUDIO_DEPAN.z], depan: STUDIO.hadap, teks: 'depan Studio Kumpul Arwah: pendopo joglo kayu di samping Gapura Gaib dekat sungai, tempat Mbah dan para hantu syuting video YouTube; di dalamnya api unggun dan kursi goyang Mbah, papan kuis MITOS / FAKTA, papan tulis Kelas Malam; lampu ON AIR menyala' },
  podcast: { pusat: [PODCAST.x, PODCAST.z - 0.45], depan: 0, teks: 'set podcast Kumpul Arwah (bukan di desa): Mbah dan tamunya duduk di balik meja siaran dengan mic, papan neon KUMPUL ARWAH PODCAST, lampu ON AIR, rak lilin. Aksi yang cocok: bicara, angguk, tertawa, geleng, kaget, tunjuk, diam' },
  kamar: { pusat: [KAMAR.x + 0.4, KAMAR.z + 0.2], depan: 0, teks: 'kamar tidur malam hari (set video, bukan di desa): kasur, jendela dengan bulan purnama, jam dinding pukul 3, lampu tidur, pintu kayu' },
  lapangan: { pusat: [700, -8.4], depan: 0, teks: 'Lapangan Gentayangan, wilayah acara para arwah: lahan kosong berkabut, panggung bambu "DISEWAKAN", obor, ayunan bergoyang sendiri' },
} as const;
/** Lokasi "umpet" = tempat Ocong ngumpet pada tanggal itu (sama dengan di web), kamera dari depan persembunyiannya. */
export function aturTempatUmpet(hari: string, rintangan: { x: number; z: number; r: number }[]) {
  const t = tempatOcong(hari, rintangan), L = LOKASI.umpet as unknown as { pusat: [number, number]; depan: number };
  L.pusat = [t.x, t.z];
  L.depan = t.hadap;
  return t;
}
/** Kavling Blok Rawa tempat rumah ghaib dibangun (No. 1-6, Gang 1 Dusun Rawa). */
const KAVLING: [number, number][] = hitungKavling().rawa.slice(0, 6).map(k => [k.x, k.z]);
/** Rumah yang berdiri per satu adegan "bangun". */
const RUMAH_PER_ADEGAN = 3;
export type Lokasi = keyof typeof LOKASI;

/** posisi / dari: letak di lokasi [ke kanan, ke depan] dalam meter dari pusat lokasi (bawaan: diatur otomatis);
 *  dari = titik mulai berjalan untuk aksi masuk / jalan (misalnya dari pintu kamar). */
export interface Pemain { siapa: Siapa; aksi: Aksi; posisi?: [number, number]; dari?: [number, number] }
/** Aksi berbaring di kasur (lokasi yang punya kasur). */
const REBAH: Aksi[] = ['tidur', 'ketindihan', 'bangun_kaget'];

interface Pose { p: THREE.Vector3; r: THREE.Euler; s: THREE.Vector3 }
interface Aktor {
  siapa: Siapa;
  akar: THREE.Object3D;
  skala: number;
  /** tinggi pusat kepala di atas tanah (sudah dikali skala) */
  kepalaY: number;
  badan: THREE.Group; kepala: THREE.Group; kiri?: THREE.Group; kanan?: THREE.Group; kaki?: THREE.Group[];
  ujung?: THREE.Object3D | null; helm?: THREE.Group; papan?: THREE.Group;
  kedip?: (t: number) => void; kaget?: (ya: boolean) => void;
  /** mulut terbuka (bulatan gelap), dibesarkan saat bicara */
  mulut: THREE.Mesh;
  dasar: Map<THREE.Object3D, Pose>;
  /** keadaan di adegan ini */
  aksi: Aksi; dari: THREE.Vector3; ke: THREE.Vector3; hadap: number; lihat: THREE.Vector3 | null; tampil: boolean;
}

/** Detik pukulan kentongan di aksi "panggil". (Sama dengan bunyi di rekam/musik.mjs.) */
const PUKUL = [0.45, 1.05, 1.65];
/** Irama aksi "tebang": bacokan pertama, jarak antar-bacokan, detik pohon mulai rebah, lama rebah.
 *  (Sama dengan bunyi TOK dan BRUKK di rekam/musik.mjs.) */
export const TEBANG = { awal: 0.55, jarak: 0.65, rebah: (lama: number) => Math.max(1.6, lama - 1.4), jatuh: 0.85 };
/** Detik-detik bacokan dalam adegan tebang sepanjang `lama`; batang = memotong pohon yang sudah rebah (tidak ada yang tumbang). */
export function bacokan(lama: number, batang: boolean) {
  const akhir = batang ? lama - 0.6 : TEBANG.rebah(lama) - 0.15, hasil: number[] = [];
  for (let d = TEBANG.awal; d < akhir; d += TEBANG.jarak) hasil.push(d);
  return hasil;
}
const halus = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const batas = (x: number) => Math.min(1, Math.max(0, x));
const sudutKe = (dari: THREE.Vector3, ke: THREE.Vector3) => Math.atan2(ke.x - dari.x, ke.z - dari.z);
const beda = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

function rekamPose(dasar: Map<THREE.Object3D, Pose>, ...o: (THREE.Object3D | undefined | null)[]) {
  for (const x of o) if (x) dasar.set(x, { p: x.position.clone(), r: x.rotation.clone(), s: x.scale.clone() });
}

/** Bulatan mulut terbuka di depan senyum tokoh. */
function buatMulut(kepala: THREE.Object3D, y: number, z: number, r: number) {
  const o = mesh(kepala, bola(r), m(0x3a1a22), [0, y, z], [1, 0.2, 0.45]);
  o.visible = false;
  return o;
}

/** Batu keramat per adegan: jadi = jumlah batu di akhir adegan (yang baru muncul satu per satu), girang = semua batu melonjak-lonjak. */
export interface KeramatAdegan { jadi?: number; girang?: boolean }

export function buatPanggung(p: Pemeran, peta?: { rintangan: { x: number; z: number; r: number }[]; spot: { x: number; z: number }[] }) {
  const mb = p.mbah.bagian!, oc = p.ocong.bagian!, bb = p.bono.bagian;
  const awal = () => ({ aksi: 'diam' as Aksi, dari: new THREE.Vector3(), ke: new THREE.Vector3(), hadap: 0, lihat: null, tampil: false });
  // Rombongan arwah tukang: mandor di depan, dua pekerja bercaping di belakang kiri-kanan
  const rombongan = new THREE.Group();
  const mandor = buatArwahTukang(true);
  const pekerja: ArwahTukang[] = [buatArwahTukang(false, 0xc6f2ff), buatArwahTukang(false, 0xd8ffd0)];
  const letakPekerja = [new THREE.Vector3(1.15, 0, -0.75), new THREE.Vector3(-1.15, 0, -0.75)];
  rombongan.add(mandor.group);
  pekerja.forEach((w, i) => { w.group.position.copy(letakPekerja[i]); rombongan.add(w.group); });
  rombongan.visible = false;
  p.tambah(rombongan);
  const dasarPekerja = new Map<THREE.Object3D, Pose>();
  for (const w of pekerja) rekamPose(dasarPekerja, w.group, w.badan, w.kepala, w.kiri, w.kanan);
  // Rumah ghaib di kavling (malam) dan tanda keramatnya (siang); muncul setelah dibangun dan tetap ada sampai video selesai
  const rumah = KAVLING.map(([x, z], i) => {
    const r = buatRumahGhaib(i % 2 ? 0x9affc2 : 0x7affd0), tanda = buatTandaKeramat();
    r.group.position.set(x, 0, z);
    r.group.rotation.y = Math.atan2(LOKASI.kavling.pusat[0] - x, LOKASI.kavling.pusat[1] - z) + (i % 3 - 1) * 0.12; // pintu menghadap panggung
    tanda.position.set(x, 0, z);
    tanda.rotation.y = r.group.rotation.y;
    r.bangun(0, 0); tanda.visible = false;
    p.tambah(r.group); p.tambah(tanda);
    return { ...r, tanda };
  });
  let rumahAwal = 0, rumahTarget = 0, pemainLalu: Pemain[] | null = null;
  // Batu keramat siang hari di kavling Blok Rawa (No. 1-6 = rumah yang dibangun di video Day 2, sisanya warga baru).
  // Terpisah dari tanda keramat rumah di atas, supaya bisa "tiba-tiba bertambah banyak".
  // hanya kavling di belakang panggung kavling (dari arah kamera), supaya batu tidak tumbuh di depan tokoh atau kamera
  const letakBatu = (peta ? hitungKavling(peta.spot).rawa : KAVLING.map(([x, z]) => ({ x, z, hadap: Math.PI / 2 })))
    .filter(k => k.x < LOKASI.kavling.pusat[0] - 2.2).slice(0, BATU_MAKS);
  const batu = letakBatu.map((k, i) => {
    const o = buatTandaKeramat();
    o.position.set(k.x, 0, k.z);
    o.rotation.y = Math.PI / 2 + ((i * 7) % 5 - 2) * 0.15;
    o.scale.setScalar(0.95 + ((i * 13) % 7) * 0.04);
    o.visible = false;
    p.tambah(o);
    return { o, s: o.scale.x, r: o.rotation.y };
  });
  let batuAwal = 0, batuTarget = 0, batuGirang = false, keramatLalu: KeramatAdegan | undefined;
  /** pusat kumpulan batu (dilihat Pak Bono saat merinding) */
  const pusatBatu = new THREE.Vector3(-24.5, 0.6, -5.25);
  // Papan kayu yang beterbangan saat membangun
  const papan = Array.from({ length: 7 }, () => {
    const o = mesh(new THREE.Group(), new THREE.BoxGeometry(0.9, 0.07, 0.2), m(0xc9a06a, { emissive: 0x2a6a50, emissiveIntensity: 0.5 }));
    o.removeFromParent(); o.visible = false; p.tambah(o);
    return o;
  });
  // Kentongan Mbah dan gelombang panggilan yang menyebar tiap pukulan
  const kentongan = buatKentongan();
  kentongan.position.set(0.48, -0.3, 0.26); // menggantung di bawah genggaman tangan kiri
  kentongan.rotation.set(0.1, 0, 0.1);
  kentongan.visible = false;
  mb.kiri?.add(kentongan);
  const gelombang = Array.from({ length: 3 }, () => {
    const o = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 48), new THREE.MeshBasicMaterial({ color: 0x8affd6, transparent: true, opacity: 0, depthWrite: false }));
    o.rotation.x = Math.PI / 2; o.visible = false; p.tambah(o);
    return o;
  });
  // Pohon yang ditebang Pak Bono di zona proyek, dan kapaknya
  const pohon = buatPohonTebang();
  {
    const L = LOKASI.proyek, d = new THREE.Vector3(Math.sin(L.depan), 0, Math.cos(L.depan)), kn = new THREE.Vector3(d.z, 0, -d.x);
    const titik = new THREE.Vector3(L.pusat[0], 0, L.pusat[1]).addScaledVector(kn, -0.7);
    // cari tanah lapang untuk pohon dan tempat Pak Bono di sampingnya
    cari: for (let d = 0; d <= 4; d += 0.5) for (let i = 0; i < (d ? 12 : 1); i++) {
      const x = titik.x + Math.sin(i * Math.PI / 6) * d, z = titik.z + Math.cos(i * Math.PI / 6) * d;
      if (p.lapang(x, z, 1.2) && p.lapang(x + kn.x * 1.35, z + kn.z * 1.35, 0.6)) { titik.set(x, 0, z); break cari; }
    }
    pohon.group.position.copy(titik);
    pohon.group.userData.bono = pohon.group.position.clone().addScaledVector(kn, 1.35); // tempat Pak Bono berdiri saat menebang
    pohon.group.rotation.y = Math.atan2(kn.x, kn.z); // sisi takik (+z) menghadap Pak Bono, rebah menjauhi kamera
  }
  p.tambah(pohon.group);
  let tebangLalu = false, tebangKini = false, arahDipilih = false;
  const kapak = buatKapak();
  kapak.position.set(-0.01, -0.21, 0.58);
  kapak.rotation.set(1.86, 0, 0);
  kapak.visible = false;
  bb.kanan.add(kapak);
  const aktor: Record<Siapa, Aktor> = {
    mbah: { siapa: 'mbah', akar: p.mbah.group, skala: 1.15, kepalaY: 1.62 * 1.15, badan: mb.badan, kepala: mb.kepala, kiri: mb.kiri, kanan: mb.kanan,
      kedip: p.mbah.kedip, mulut: buatMulut(mb.kepala, -0.2, 0.5, 0.11), dasar: new Map(), ...awal() },
    ocong: { siapa: 'ocong', akar: p.ocong.group, skala: 1.15, kepalaY: 1.62 * 1.15, badan: oc.badan, kepala: oc.kepala, ujung: oc.ujung,
      kedip: p.ocong.kedip, mulut: buatMulut(oc.kepala, -0.18, 0.76, 0.1), dasar: new Map(), ...awal() },
    bono: { siapa: 'bono', akar: p.bono.group, skala: 1.1, kepalaY: 1.58 * 1.1, badan: bb.badan, kepala: bb.kepala, kiri: bb.kiri, kanan: bb.kanan, kaki: bb.kaki,
      helm: bb.helm, papan: bb.papan, kedip: p.bono.kedip, kaget: bb.kaget, mulut: buatMulut(bb.kepala, -0.17, 0.5, 0.1), dasar: new Map(), ...awal() },
    tukang: { siapa: 'tukang', akar: rombongan, skala: 1.1, kepalaY: (1.5 + 0.35) * 1.1, badan: mandor.badan, kepala: mandor.kepala, kiri: mandor.kiri, kanan: mandor.kanan,
      kedip: mandor.kedip, mulut: buatMulut(mandor.kepala, -0.15, 0.41, 0.08), dasar: new Map(), ...awal() },
  };
  for (const a of Object.values(aktor)) {
    rekamPose(a.dasar, a.badan, a.kepala, a.kiri, a.kanan, a.ujung, a.helm, a.papan, ...(a.kaki ?? []));
    rekamPose(a.dasar, a.kanan?.getObjectByName('kunci-besar'));
  }
  const jemuran = p.jemuran;
  const jemuranPos = jemuran.group.position.clone();
  // titik guling di jemuran (tempat kamera membidik saat Ocong menyamar)
  const gulingPos = jemuranPos.clone().add(new THREE.Vector3(-0.3, 1.5, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), jemuran.group.rotation.y));
  let lokasi: Lokasi = 'tengah', siang = false, nyamar = false;
  const depan = new THREE.Vector3(), kanan = new THREE.Vector3(), pusat = new THREE.Vector3();

  /** Titik lapang terdekat (pohon dan bangunan dihindari). */
  const bebas = (x: number, z: number, r: number) => p.lapang(x, z, r) && Math.hypot(x - pohon.group.position.x, z - pohon.group.position.z) > 0.8 + r;
  function lapang(v: THREE.Vector3, r = 0.7) {
    if (bebas(v.x, v.z, r)) return v;
    for (let d = 0.4; d <= 3.2; d += 0.4) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, x = v.x + Math.sin(a) * d, z = v.z + Math.cos(a) * d;
      if (bebas(x, z, r)) return v.set(x, 0, z);
    }
    return v;
  }

  /** Ujung jalur masuk/keluar dari `asal` ke samping (sisi lebih disukai), yang jalurnya tidak menembus pohon atau bangunan. */
  function jalurLapang(asal: THREE.Vector3, sisi: number, jarak: number[], mundur: number) {
    for (const j of jarak) for (const s of [sisi, -sisi]) {
      const ujung = asal.clone().addScaledVector(kanan, s * j).addScaledVector(depan, mundur * j);
      let ok = true;
      for (let k = 0.25; k <= 1 && ok; k += 0.25) { const t = asal.clone().lerp(ujung, k); ok = p.lapang(t.x, t.z, 0.6); }
      if (ok) return ujung;
    }
    return asal.clone().addScaledVector(kanan, sisi * 2);
  }

  /** Tempat berdiri tokoh ke-i di panggung (sebelum dicari titik lapangnya). */
  function aktorTujuan(s: Siapa, berdiri: Pemain[], di: number[], maju: number) {
    const i = berdiri.findIndex(x => x.siapa === s);
    return lapang(pusat.clone().addScaledVector(kanan, di[i] ?? 0).addScaledVector(depan, maju));
  }

  /** Atur panggung untuk adegan baru. */
  function adegan(tempat: Lokasi, pemain: Pemain[], kameraDari: THREE.Vector3 | null, waktuSiang: boolean, keramat?: KeramatAdegan) {
    lokasi = LOKASI[tempat] ? tempat : 'tengah';
    siang = waktuSiang;
    p.wilayah?.(lokasi === 'lapangan' || lokasi === 'pasar' ? 'lapangan' : 'desa'); // lapangannya jauh dari desa, hanya digambar saat dipakai
    const L = LOKASI[lokasi];
    pusat.set(L.pusat[0], 0, L.pusat[1]);
    depan.set(Math.sin(L.depan), 0, Math.cos(L.depan));
    kanan.set(depan.z, 0, -depan.x);
    nyamar = pemain.some(x => x.siapa === 'ocong' && x.aksi === 'nyamar');
    // arwah tukang tidak tampak di siang hari
    const berdiri = pemain.filter(x => !(x.siapa === 'ocong' && x.aksi === 'nyamar') && !(x.siapa === 'tukang' && waktuSiang));
    // Di jemuran guling tetap di tengah, tokoh berdiri di kiri dan kanannya supaya gulingnya terlihat
    const di = lokasi === 'jemuran' ? (nyamar || siang ? [2.6, -2.6, 4.2] : [-1.4, 1.4, 3]) : berdiri.length === 1 ? [0] : berdiri.length === 2 ? [-1.15, 1.15] : [-2.2, 0, 2.2];
    const maju = lokasi === 'jemuran' ? 1.4 : 0;
    for (const a of Object.values(aktor)) a.tampil = false;
    // Rumah ghaib: yang sudah jadi di adegan sebelumnya tetap berdiri; adegan "bangun" menambah beberapa rumah
    // (adegan yang sama bisa diatur dua kali: sekali untuk memilih kamera, sekali lagi setelah kamera dipilih)
    if (pemain !== pemainLalu || keramat !== keramatLalu) {
      keramatLalu = keramat;
      batuAwal = batuTarget;
      if (keramat?.jadi !== undefined) batuTarget = THREE.MathUtils.clamp(Math.round(keramat.jadi), 0, batu.length);
      batuGirang = !!keramat?.girang;
    }
    if (pemain !== pemainLalu) {
      pemainLalu = pemain;
      rumahAwal = rumahTarget;
      if (!siang && pemain.some(x => x.siapa === 'tukang' && x.aksi === 'bangun')) rumahTarget = Math.min(rumah.length, rumahAwal + RUMAH_PER_ADEGAN);
      // pohon proyek: sekali ditebang tetap tumbang sampai video selesai
      tebangLalu = tebangKini;
      if (!tebangLalu) arahDipilih = false;
      if (pemain.some(x => x.siapa === 'bono' && x.aksi === 'tebang')) tebangKini = true;
    }
    berdiri.forEach((x, i) => {
      const a = aktor[x.siapa];
      a.tampil = true;
      a.aksi = x.aksi;
      const tempatnya = lapang(pusat.clone().addScaledVector(kanan, di[i] ?? 0).addScaledVector(depan, maju));
      a.ke.copy(tempatnya);
      a.dari.copy(tempatnya);
      const sisi = (di[i] ?? 0) >= 0 ? 1 : -1;
      if (x.aksi === 'masuk') a.dari.copy(jalurLapang(tempatnya, sisi, [6, 4.5, 3], 0));
      if (x.aksi === 'jalan') {
        const ujung = jalurLapang(tempatnya, -1, [3.2, 2.4, 1.6], 0);
        a.dari.copy(ujung); a.ke.copy(tempatnya).multiplyScalar(2).sub(ujung);
      }
      if (x.aksi === 'kabur') a.ke.copy(jalurLapang(tempatnya, sisi, [9, 7, 5], -0.45));
      if (x.aksi === 'tebang' && x.siapa === 'bono') { a.ke.copy(pohon.group.userData.bono); a.dari.copy(a.ke); }
      if (x.aksi === 'curiga') { a.dari.copy(tempatnya).addScaledVector(kanan, sisi * 1.6); }
      const titik = (v: [number, number]) => pusat.clone().addScaledVector(kanan, v[0]).addScaledVector(depan, v[1]);
      if (x.posisi) { a.ke.copy(titik(x.posisi)); if (!x.dari && !['masuk', 'jalan'].includes(x.aksi)) a.dari.copy(a.ke); }
      if (x.dari) a.dari.copy(titik(x.dari));
      if (lokasi === 'podcast' && !x.posisi) { // duduk di kursi: Mbah tuan rumah di kiri, tamu di kanan
        const [kx, kz] = KURSI_PODCAST[x.siapa === 'mbah' ? 0 : 1];
        a.ke.set(PODCAST.x + kx, 0, PODCAST.z + kz); a.dari.copy(a.ke);
      }
      if ((lokasi === 'unggun' || lokasi === 'kelas') && !x.posisi) { // di dalam pendopo: Mbah di samping set, tokoh lain di seberangnya
        const t = TEMPAT_DALAM[lokasi], [lx, lz] = x.siapa === 'mbah' ? t.mbah : t.lain, p = keDunia(lx, lz);
        a.ke.set(p.x, 0, p.z); a.dari.copy(a.ke);
      }
      if (REBAH.includes(x.aksi) && lokasi === 'kamar') { a.ke.set(KAMAR.x + KASUR.x, 0, KAMAR.z + KASUR.z); a.dari.copy(a.ke); }
      if (x.aksi === 'menakuti') { // meloncat dari samping (atau dari jemuran) ke depan tokoh lain
        const korban = berdiri.find(y => y.siapa !== x.siapa);
        a.dari.copy(lokasi === 'jemuran' ? gulingPos.clone().setY(0) : tempatnya.clone().addScaledVector(kanan, sisi * 2.5));
        // mendarat di samping agak belakang korban: saat menoleh ke korban, wajahnya tetap menghadap kamera
        if (korban) a.ke.copy(aktorTujuan(korban.siapa, berdiri, di, maju)).addScaledVector(kanan, sisi * 1.3).addScaledVector(depan, -0.7);
      }
      a.dari.y = a.ke.y = 0;
    });
    // jangan berdempetan: dorong tokoh yang terlalu dekat satu sama lain
    const tegak = berdiri.map(x => aktor[x.siapa]).filter(a => a.aksi !== 'menakuti' && !REBAH.includes(a.aksi) && !berdiri.find(y => y.siapa === a.siapa)?.posisi);
    const menebang = aktor.bono.tampil && aktor.bono.aksi === 'tebang';
    for (let n = 0; n < 3; n++) for (const a of tegak) for (const b of tegak) {
      if (a === b) continue;
      const j = a.ke.distanceTo(b.ke), perlu = a.siapa === 'tukang' || b.siapa === 'tukang' ? 3.6 : 2.2; // rombongan tukang lebih lebar
      if (j < perlu) { const dorong = a.ke.clone().sub(b.ke).setY(0).normalize().multiplyScalar((perlu - j) / 2); if (!dorong.lengthSq()) dorong.copy(kanan); a.ke.add(dorong); if (a.aksi !== 'masuk') a.dari.add(dorong); }
      if (menebang) { aktor.bono.ke.copy(pohon.group.userData.bono); aktor.bono.dari.copy(aktor.bono.ke); } // Pak Bono tetap di samping pohonnya
    }
    // Arah hadap: ke kamera, sedikit menyerong ke lawan bicara; yang dilihat: tokoh lain atau guling
    for (const x of berdiri) {
      const a = aktor[x.siapa];
      const lain = berdiri.find(y => y.siapa !== x.siapa);
      const sasaran = lain ? aktor[lain.siapa].ke : nyamar ? gulingPos : null;
      a.lihat = sasaran ? sasaran.clone().setY(sasaran === gulingPos ? 1.5 : aktor[lain!.siapa].kepalaY) : null;
      const keKamera = kameraDari ? sudutKe(a.ke, kameraDari) : L.depan;
      const keLawan = sasaran ? sudutKe(a.ke, sasaran) : keKamera;
      a.hadap = keKamera + beda(keKamera, keLawan) * (['tunjuk', 'curiga', 'menakuti', 'kaget', 'gemetar'].includes(x.aksi) ? 0.75 : 0.35);
      if (REBAH.includes(x.aksi) && lokasi === 'kamar') a.hadap = KASUR.hadap;
      if (x.aksi === 'tebang' && x.siapa === 'bono') { // menghadap pohon, sedikit menyerong ke kamera supaya wajahnya terlihat
        const kePohon = sudutKe(a.ke, pohon.group.position);
        a.hadap = kePohon + beda(kePohon, keKamera) * 0.5;
      }
    }
    // langsung pindahkan ke titik awal, supaya kamera adegan ini membidik tempat yang benar sejak gambar pertama
    for (const a of Object.values(aktor)) if (a.tampil) { a.akar.position.copy(a.dari); a.akar.rotation.set(0, a.hadap, 0); a.akar.scale.setScalar(a.skala); }
    p.mbah.group.visible = aktor.mbah.tampil;
    p.bono.group.visible = aktor.bono.tampil;
    p.ocong.group.visible = aktor.ocong.tampil;
    rombongan.visible = aktor.tukang.tampil;
    kentongan.visible = aktor.mbah.tampil && aktor.mbah.aksi === 'panggil';
    for (const o of papan) o.visible = false;
    for (const o of gelombang) o.visible = false;
    aturRumah(rumahTarget, 0);
    aturBatu(0, 1, 0);
    kapak.visible = menebang;
    pohon.atur({ getar: 0, jatuh: tebangLalu ? 1 : 0, kayu: tebangLalu && !menebang, t: 0 });
    pohon.takik(0); pohon.serpih(0); pohon.debu(0);
    jemuran.group.visible = siang || nyamar || lokasi === 'jemuran';
    if (jemuran.isi) jemuran.isi.group.visible = nyamar || (siang && !aktor.ocong.tampil);
  }

  /** Tampilkan rumah ghaib (malam) atau tanda keramat (siang) sebanyak `jadi` (boleh pecahan: rumah terakhir sedang naik). */
  function aturRumah(jadi: number, t: number) {
    rumah.forEach((r, i) => {
      const q = THREE.MathUtils.clamp(jadi - i, 0, 1);
      if (siang) { r.bangun(0, t); r.tanda.visible = q >= 1; }
      else { r.bangun(q, t); r.tanda.visible = false; }
    });
  }

  /** Batu keramat (hanya siang): yang lama tetap berdiri, yang baru muncul satu per satu dengan pantulan; girang = melonjak-lonjak. */
  function aturBatu(lokal: number, lama: number, t: number) {
    const baru = Math.max(0, batuTarget - batuAwal);
    batu.forEach((b, i) => {
      if (!siang || i >= Math.max(batuAwal, batuTarget)) { b.o.visible = false; return; }
      let q = 1;
      if (i >= batuAwal) { // muncul: tumbuh dari tanah dengan pantulan (sedikit melar lalu mantap)
        const d = batas((lokal - saatBatu(i - batuAwal, baru, lama)) / 0.34), c = 1.9;
        q = d <= 0 ? 0 : 1 + (c + 1) * Math.pow(d - 1, 3) + c * Math.pow(d - 1, 2);
      }
      b.o.visible = q > 0.01;
      if (!b.o.visible) return;
      const lebar = q < 1 ? 0.75 + 0.25 * q : 1 / Math.sqrt(q);
      b.o.scale.set(b.s * lebar, b.s * q, b.s * lebar);
      b.o.position.y = 0;
      b.o.rotation.set(0, b.r, 0);
      if (batuGirang) { // arwah di dalamnya tertawa: batu melonjak dan bergoyang tak beraturan
        const f = t * (8 + (i % 5)) + i * 1.7;
        b.o.position.y = Math.abs(Math.sin(f)) * (0.22 + (i % 3) * 0.06);
        b.o.rotation.z = Math.sin(f * 0.9) * 0.22;
        b.o.rotation.x = Math.cos(f * 0.7) * 0.12;
      }
    });
  }

  /** Posisi kepala tokoh (untuk dibidik kamera). Ocong yang menyamar = guling di jemuran. */
  function kepala(s: Siapa, ke = new THREE.Vector3()) {
    if (s === 'ocong' && nyamar && !aktor.ocong.tampil) return ke.copy(gulingPos);
    const a = aktor[s];
    if (a.tampil && REBAH.includes(a.aksi)) { // berbaring: bidik antara kepala dan dada, supaya yang menindih ikut terlihat
      a.akar.updateMatrixWorld(true);
      const kaki = a.akar.getWorldPosition(new THREE.Vector3());
      return a.kepala.getWorldPosition(ke).lerp(kaki, 0.3).setY(KASUR.tinggi + 0.9);
    }
    return ke.set(a.akar.position.x, a.akar.position.y + a.kepalaY * (a.akar.scale.y / a.skala), a.akar.position.z);
  }
  /** kepala tokoh yang berbaring di kasur (dihitung dari pose rebah walau gambar belum digerakkan) */
  function kepalaRebah(s: Siapa) {
    const a = aktor[s], o = new THREE.Object3D();
    o.position.set(a.ke.x, KASUR.tinggi, a.ke.z);
    o.rotation.order = 'YXZ';
    o.rotation.set(-Math.PI / 2, a.hadap, 0);
    o.scale.setScalar(a.skala);
    o.updateMatrixWorld(true);
    return new THREE.Vector3(0, (a.kepalaY / a.skala) * 0.85, 0).applyMatrix4(o.matrixWorld).lerp(o.position, 0.3).setY(KASUR.tinggi + 0.9);
  }
  /** tokoh sedang berbaring di kasur? */
  const rebahan = (s: Siapa) => aktor[s].tampil && REBAH.includes(aktor[s].aksi) && lokasi === 'kamar';
  /** titik dada tokoh yang berbaring (tempat "sesuatu" duduk saat ketindihan) */
  function dada(s: Siapa) {
    if (!rebahan(s) || aktor[s].aksi === 'bangun_kaget') return null;
    const a = aktor[s];
    a.akar.updateMatrixWorld(true);
    const kaki = a.akar.getWorldPosition(new THREE.Vector3()), kpl = a.kepala.getWorldPosition(new THREE.Vector3());
    return kaki.lerp(kpl, 0.5).setY(KASUR.tinggi + 0.5); // di antara kaki dan kepala, di atas badan
  }
  const tampil = (s: Siapa) => aktor[s].tampil || (s === 'ocong' && nyamar);
  /** Titik awal dan akhir tokoh di adegan ini (untuk memilih sudut kamera yang tidak terhalang). */
  const lintasan = (s: Siapa): [THREE.Vector3, THREE.Vector3] => s === 'ocong' && nyamar && !aktor.ocong.tampil
    ? [gulingPos.clone(), gulingPos.clone()]
    : aktor[s].tampil && REBAH.includes(aktor[s].aksi) ? [kepalaRebah(s), kepalaRebah(s)]
    : [aktor[s].dari.clone().setY(aktor[s].kepalaY - duduk()), aktor[s].ke.clone().setY(aktor[s].kepalaY - duduk())];
  function duduk() { return lokasi === 'podcast' ? TURUN_PODCAST : lokasi === 'unggun' || lokasi === 'kelas' ? -LANTAI : 0; }

  /** Gerakkan semua tokoh. lokal = detik sejak adegan mulai, lama = panjang adegan, bicara = 0..1 besar mulut. */
  function gerak(t: number, lokal: number, lama: number, kamera: THREE.Vector3, bicara: Partial<Record<Siapa, number>>) {
    if (jemuran.group.visible) {
      jemuran.animate(t);
      // Ocong di dalam guling: mata terpejam, sesekali melirik ke kamera
      if (nyamar && jemuran.isi) jemuran.isi.kedip?.((lokal % 3.2) > 2.1 && (lokal % 3.2) < 2.9 ? 1 : 0);
    }
    for (const a of Object.values(aktor)) if (a.tampil) {
      gerakAktor(a, t, lokal, lama, kamera, bicara[a.siapa] ?? 0);
      a.akar.position.y -= duduk(); // podcast: duduk, badan bawah di balik meja; pendopo: berdiri di atas lantai panggung
    }
    const membangun = aktor.tukang.tampil && aktor.tukang.aksi === 'bangun';
    // rumah naik satu per satu selama adegan "bangun" (dipercepat seperti timelapse)
    const jadi = membangun ? rumahAwal + (rumahTarget - rumahAwal) * batas((lokal - 0.3) / Math.max(1, lama - 0.8)) : rumahTarget;
    aturRumah(jadi, t);
    aturBatu(lokal, lama, t);
    if (aktor.tukang.tampil) gerakPekerja(t, lokal, lama, jadi, membangun);
    for (const o of papan) o.visible = false;
    if (membangun) terbangkanPapan(t, jadi);
    gerakGelombang(lokal);
    gerakPohon(t, lokal, lama, kamera);
  }

  /** Pohon proyek: diam tegak, ditebang (bergetar tiap bacokan lalu rebah), atau sudah jadi tumpukan kayu. */
  function gerakPohon(t: number, lokal: number, lama: number, kamera: THREE.Vector3) {
    const menebang = aktor.bono.tampil && aktor.bono.aksi === 'tebang';
    if (menebang && !tebangLalu && !arahDipilih) {
      // rebah menjauhi kamera (supaya terlihat jatuh, bukan keluar layar); tetap begitu sampai video selesai
      arahDipilih = true;
      const o = pohon.group.position, jauh = new THREE.Vector3(o.x - kamera.x, 0, o.z - kamera.z).normalize();
      const sisi = new THREE.Vector3().subVectors(o, aktor.bono.ke).setY(0).normalize();
      const d = jauh.addScaledVector(sisi, -0.4); // condong ke belakang Pak Bono: tetap di dalam bingkai, nyaris mengenainya
      pohon.arah(Math.atan2(d.x, d.z));
    }
    if (!menebang) { pohon.atur({ getar: 0, jatuh: tebangLalu ? 1 : 0, kayu: tebangLalu, t }); pohon.serpih(0); pohon.debu(0); return; }
    const batang = tebangLalu, kena = bacokan(lama, batang), sudah = kena.filter(d => d <= lokal);
    const lalu = sudah.length ? sudah[sudah.length - 1] : -9;
    const rebah = TEBANG.rebah(lama), q = batang ? 1 : batas((lokal - rebah) / TEBANG.jatuh);
    // rebah makin cepat, lalu memantul kecil saat menghantam tanah
    const pantul = !batang && q >= 1 ? Math.sin(batas((lokal - rebah - TEBANG.jatuh) / 0.35) * Math.PI) * 0.06 : 0;
    pohon.takik(sudah.length / Math.max(1, kena.length));
    pohon.atur({ getar: Math.max(0, 1 - (lokal - lalu) / 0.35), jatuh: q * q - pantul, kayu: batang && lokal > lama - 0.45, t });
    pohon.serpih((lokal - lalu) / 0.55);
    pohon.debu(batang ? -1 : (lokal - rebah - TEBANG.jatuh) / 1.3);
  }

  /** Dua pekerja: melayang di belakang mandor; saat membangun mereka melesat bolak-balik ke rumah yang sedang naik sambil memalu. */
  function gerakPekerja(t: number, lokal: number, lama: number, jadi: number, membangun: boolean) {
    for (const [o, s] of dasarPekerja) { o.position.copy(s.p); o.rotation.copy(s.r); o.scale.copy(s.s); }
    rombongan.updateMatrixWorld();
    const sedang = rumah[Math.min(rumah.length - 1, Math.floor(jadi))];
    pekerja.forEach((w, i) => {
      w.kedip(t + i * 1.3);
      w.badan.position.y += Math.sin(t * 2.4 + i * 2) * 0.08;
      (w.group.userData.ekor as THREE.Object3D).rotation.z = Math.sin(t * 5 + i) * 0.35;
      if (membangun && sedang && rumahTarget > rumahAwal && jadi < rumahTarget) {
        // timelapse: pindah posisi cepat dan patah-patah (seperti gambar yang dipercepat) di sekitar rumah yang sedang dibangun
        const langkahCepat = Math.floor(t * 7 + i * 3);
        const sudut = (langkahCepat * 2.39 + i * Math.PI) % (Math.PI * 2);
        const sasaran = sedang.group.position.clone().add(new THREE.Vector3(Math.sin(sudut) * 1.3, 0, Math.cos(sudut) * 1.3));
        const lokalPos = rombongan.worldToLocal(sasaran).divideScalar(1);
        const masuk = halus(lokal / 0.5);
        w.group.position.lerpVectors(letakPekerja[i], lokalPos, masuk);
        w.group.position.y = 0.4 + Math.abs(Math.sin(t * 9 + i)) * 0.5;
        w.group.lookAt(rombongan.worldToLocal(sedang.group.position.clone().setY(0.6)));
        w.kanan.rotation.x = -1.6 + Math.sin(t * 34 + i) * 0.9; // memalu sangat cepat
        w.kiri.rotation.x = -0.9 + Math.sin(t * 17 + i) * 0.3;
      } else {
        w.group.rotation.y = Math.sin(t * 0.9 + i) * 0.25;
        if (aktor.tukang.aksi === 'kaget' || aktor.tukang.aksi === 'lompat') w.group.position.y = Math.abs(Math.sin(t * 7 + i)) * 0.4;
        w.kanan.rotation.x = -0.3 + Math.sin(t * 2 + i) * 0.15;
      }
    });
    void lama;
  }

  /** Papan kayu terbang melengkung dari tumpukan di depan mandor ke rumah yang sedang naik. */
  function terbangkanPapan(t: number, jadi: number) {
    const i = Math.floor(jadi);
    if (i >= rumahTarget || !rumah[i]) return;
    const asal = aktor.tukang.akar.position.clone().add(new THREE.Vector3(-1.2, 0.5, 0));
    const tuju = rumah[i].group.position.clone().setY(1.2);
    papan.forEach((o, n) => {
      const q = (t * 1.8 + n / papan.length) % 1;
      o.visible = true;
      o.position.lerpVectors(asal, tuju, q).add(new THREE.Vector3(Math.sin(n * 2.1) * 0.6 * (1 - q), Math.sin(q * Math.PI) * 2.4, Math.cos(n * 1.7) * 0.6 * (1 - q)));
      o.rotation.set(t * 9 + n, t * 6 + n * 2, t * 4);
    });
  }

  /** Gelombang hijau menyebar dari kentongan tiap kali dipukul (tok, tok, tok). */
  function gerakGelombang(lokal: number) {
    const a = aktor.mbah, aktif = a.tampil && a.aksi === 'panggil';
    gelombang.forEach((o, n) => {
      const q = (lokal - PUKUL[n] - 0.08) / 1.4;
      o.visible = aktif && q > 0 && q < 1;
      if (!o.visible) return;
      o.position.set(a.akar.position.x, 0.12, a.akar.position.z); // riak di tanah, menyebar ke seluruh desa
      o.scale.setScalar(0.6 + q * 9);
      (o.material as THREE.MeshBasicMaterial).opacity = (1 - q) * 0.8;
    });
  }

  function gerakAktor(a: Aktor, t: number, lokal: number, lama: number, kamera: THREE.Vector3, mulut: number) {
    // kembali ke pose dasar dulu, lalu aksi menambahkan geraknya
    for (const [o, s] of a.dasar) { o.position.copy(s.p); o.rotation.copy(s.r); o.scale.copy(s.s); }
    a.kaget?.(false);
    if (a.helm) a.helm.visible = true;
    if (a.papan) a.papan.visible = a.aksi !== 'tebang'; // papan jepit disimpan dulu saat memegang kapak
    const ak = a.akar, k = a.skala, p01 = batas(lokal / lama), b = a.badan, kp = a.kepala;
    ak.position.copy(a.ke);
    ak.rotation.order = 'XYZ';
    ak.rotation.set(0, a.hadap, 0);
    ak.scale.setScalar(k);
    a.kedip?.(t + (a.siapa === 'mbah' ? 1.5 : a.siapa === 'bono' ? 0.8 : 0));
    const napas = Math.sin(t * 2.2 + a.hadap);
    b.position.y += napas * 0.012;
    kp.rotation.z += Math.sin(t * 1.1 + 1) * 0.04;
    const lengan = (kiri: number, kanan: number, maju = 0) => { // angkat lengan (0 = turun, 1 = ke atas); maju = arahkan ke depan
      if (a.siapa === 'bono') {
        if (a.kiri) a.kiri.rotation.set(-2.6 * kiri - 0.9 * maju, 0, -0.25 * kiri);
        if (a.kanan) a.kanan.rotation.set(-2.2 * kanan - 0.6 * maju, 0, 0.25 * kanan);
      } else if (a.siapa === 'mbah') {
        if (a.kiri) a.kiri.rotation.set(0, -1.1 * maju, 1.6 * kiri - 0.3);
        if (a.kanan) a.kanan.rotation.set(0, 0.9 * maju, -1.3 * kanan);
      } else if (a.siapa === 'tukang') {
        if (a.kiri) a.kiri.rotation.set(-0.6 * maju, 0, 2.2 * kiri);
        if (a.kanan) a.kanan.rotation.set(-0.6 * maju, 0, -2.2 * kanan);
      }
    };
    const rebah = (k = 1) => { // berbaring di kasur: kepala ke bantal, wajah menghadap langit-langit (k 0..1)
      ak.rotation.order = 'YXZ';
      ak.rotation.set(-Math.PI / 2 * k, a.hadap, 0);
      ak.position.y = KASUR.tinggi * Math.min(1, k * 4);
      if (k < 1) ak.position.y = KASUR.tinggi; // duduk di tepi kasur
    };
    const lihatKe = (sasaran: THREE.Vector3 | null, kuat = 1) => { // kepala menoleh ke sasaran (dalam batas leher)
      if (!sasaran) return;
      const s = beda(a.hadap, sudutKe(ak.position, sasaran));
      kp.rotation.y += THREE.MathUtils.clamp(s, -1, 1) * kuat;
    };
    const langkah = (laju: number, kuat = 1) => { // ayunan kaki/badan saat berjalan
      const f = t * laju;
      if (a.siapa === 'bono') {
        a.kaki?.forEach((l, i) => (l.rotation.x = Math.sin(f + i * Math.PI) * 0.6 * kuat));
        b.position.y += Math.abs(Math.sin(f)) * 0.06 * kuat;
        if (a.kiri) a.kiri.rotation.x += Math.sin(f) * 0.5 * kuat;
      } else if (a.siapa === 'mbah') { // bersarung: jalan bergoyang kiri-kanan
        b.rotation.z += Math.sin(f) * 0.07 * kuat;
        b.position.y += Math.abs(Math.sin(f)) * 0.05 * kuat;
      } else if (a.siapa === 'tukang') { // arwah melayang: condong ke depan, ekor berkibar
        b.rotation.x += 0.25 * kuat;
        b.position.y += Math.sin(f * 0.5) * 0.08 * kuat;
      } else { // Ocong melompat
        const h = (f / Math.PI / 2) % 1;
        ak.position.y = h < 0.6 ? Math.sin((h / 0.6) * Math.PI) * 0.55 * kuat : 0;
        const pejal = h > 0.6 ? 1 - Math.sin(((h - 0.6) / 0.4) * Math.PI) * 0.14 * kuat : 1;
        ak.scale.set(k / Math.sqrt(pejal), k * pejal, k / Math.sqrt(pejal));
        if (a.ujung) a.ujung.rotation.x = -ak.position.y * 1.4;
      }
    };
    const pindah = (q: number, laju: number, kuat = 1) => { // berjalan dari `dari` ke `ke`, menghadap arah jalan
      ak.position.lerpVectors(a.dari, a.ke, q);
      if (q > 0 && q < 1) {
        const arah = sudutKe(a.dari, a.ke);
        ak.rotation.y = arah + beda(arah, sudutKe(ak.position, kamera)) * 0.5; // agak menghadap kamera supaya wajah terlihat
        langkah(laju, kuat);
      }
    };

    switch (a.aksi) {
      case 'diam':
        lihatKe(a.lihat, 0.5 * halus((Math.sin(t * 0.7) + 1) / 2));
        lengan(0, 0);
        break;
      case 'bicara': {
        lihatKe(kamera, 0.8);
        const g = Math.sin(t * 3.1), g2 = Math.sin(t * 2.3 + 1);
        lengan(0.25 + Math.max(0, g) * 0.35, 0.15 + Math.max(0, g2) * 0.3, 0.4);
        kp.rotation.x += Math.sin(t * 4.2) * 0.05;
        b.rotation.y += Math.sin(t * 1.3) * 0.1;
        if (a.siapa === 'ocong') ak.position.y = Math.abs(Math.sin(t * 4)) * 0.08;
        mulut = Math.max(mulut, 0.6);
        break;
      }
      case 'lambai': {
        lihatKe(kamera);
        const w = Math.sin(t * 9) * 0.35;
        if (a.siapa === 'mbah' && a.kiri) a.kiri.rotation.set(0, -0.4, 1.9 + w);
        else if (a.siapa === 'bono' && a.kiri) a.kiri.rotation.set(-2.7, 0, -0.3 + w);
        else { kp.rotation.z += w * 0.5; b.rotation.z += w * 0.2; ak.position.y = Math.abs(Math.sin(t * 6)) * 0.15; }
        mulut = Math.max(mulut, 0.3);
        break;
      }
      case 'tunjuk': {
        const q = halus(lokal / 0.4);
        lihatKe(a.lihat ?? kamera, 0.9);
        if (a.lihat) ak.rotation.y += beda(a.hadap, sudutKe(ak.position, a.lihat)) * 0.5 * q;
        if (a.siapa === 'mbah') { if (a.kiri) a.kiri.rotation.set(0, -1.2 * q, (0.5 + Math.sin(t * 5) * 0.06) * q); }
        else if (a.siapa === 'bono') { if (a.kiri) a.kiri.rotation.set((-1.6 + Math.sin(t * 5) * 0.08) * q, -0.4 * q, 0); }
        else { b.rotation.x = 0.25 * q; ak.position.y = Math.abs(Math.sin(t * 5)) * 0.1; } // Ocong tanpa tangan: condong
        b.rotation.x += 0.08 * q;
        mulut = Math.max(mulut, 0.4);
        break;
      }
      case 'tertawa': {
        const g = Math.sin(t * 18);
        b.position.y += Math.abs(g) * 0.05;
        b.rotation.x -= 0.18;
        kp.rotation.x -= 0.25 + g * 0.05;
        b.rotation.z += Math.sin(t * 6) * 0.06;
        lengan(0.15, 0.15, 0.6);
        if (a.siapa === 'mbah' && a.kiri) a.kiri.rotation.set(0, -1.4, -0.2); // memegangi perut
        mulut = 0.9 + g * 0.1;
        break;
      }
      case 'angguk':
        lihatKe(a.lihat ?? kamera, 0.7);
        kp.rotation.x += Math.max(0, Math.sin(t * 7)) * 0.3;
        lengan(0.1, 0);
        break;
      case 'geleng':
        lihatKe(a.lihat ?? kamera, 0.5);
        kp.rotation.y += Math.sin(t * 9) * 0.4;
        lengan(0.2, 0.2, 0.5);
        break;
      case 'kaget': {
        const q = batas(lokal / 0.55), lonjak = Math.sin(q * Math.PI);
        lihatKe(a.lihat ?? kamera, 1);
        ak.position.y = lonjak * 0.75;
        b.rotation.x = -0.25 * lonjak;
        lengan(0.9 + Math.sin(t * 22) * 0.08, 0.9 - Math.sin(t * 22) * 0.08);
        if (q >= 1) b.position.x = Math.sin(t * 60) * 0.03;
        a.kaget?.(true);
        if (a.siapa === 'bono' && a.helm) a.helm.position.y += lonjak * 0.4; // helm ikut meloncat
        a.kaki?.forEach((l, i) => (l.rotation.x = (i ? -0.6 : 0.6) * lonjak));
        ak.scale.setScalar(k * (1 + lonjak * 0.08));
        mulut = 1;
        break;
      }
      case 'merinding': { // bulu kuduk berdiri: helm terangkat-angkat, memeluk diri, menengok ke batu-batu
        const nengok = Math.sin(t * 2.6) > 0 ? 1 : -1;
        lihatKe(pusatBatu, 0.55);
        kp.rotation.y += nengok * 0.35 * halus(Math.abs(Math.sin(t * 2.6)) * 3);
        b.position.x = Math.sin(t * 64) * 0.03;
        b.scale.y *= 0.96; // bahu naik, leher masuk
        kp.position.y -= 0.05;
        kp.rotation.z = Math.sin(t * 47) * 0.05;
        if (a.siapa === 'bono') {
          if (a.kiri) a.kiri.rotation.set(-1.25 + Math.sin(t * 30) * 0.06, 0.9, -0.5); // memeluk diri sendiri, menggosok lengan
          if (a.kanan) a.kanan.rotation.set(-1.25 - Math.sin(t * 30) * 0.06, -0.9, 0.5);
          if (a.helm) a.helm.position.y += 0.12 + Math.abs(Math.sin(t * 9)) * 0.16; // rambut berdiri mendorong helm
        } else lengan(0.5, 0.5, 1);
        a.kaki?.forEach((l, i) => (l.rotation.z = (i ? -1 : 1) * 0.12)); // lutut merapat
        a.kaget?.(true);
        mulut = 0.25 + Math.abs(Math.sin(t * 34)) * 0.15;
        break;
      }
      case 'gemetar':
        lihatKe(a.lihat ?? kamera, 0.8);
        b.position.x = Math.sin(t * 70) * 0.04;
        kp.rotation.z = Math.sin(t * 55) * 0.07;
        b.rotation.x = 0.12;
        lengan(0.5, 0.5, 1);
        a.kaget?.(true);
        mulut = 0.35 + Math.abs(Math.sin(t * 30)) * 0.2;
        break;
      case 'kabur': {
        const mulai = 0.35, q = halus((lokal - mulai) / Math.max(0.8, lama - mulai - 0.2));
        a.kaget?.(true);
        if (lokal < mulai) { ak.position.y = Math.sin((lokal / mulai) * Math.PI) * 0.5; lengan(1, 1); mulut = 1; break; }
        pindah(q, 22, 1.3);
        lengan(1 + Math.sin(t * 22) * 0.1, 1 - Math.sin(t * 22) * 0.1);
        b.rotation.x = 0.25;
        mulut = 1;
        if (a.siapa === 'bono' && a.helm) { // helm terlempar ke atas lalu jatuh ke samping, hilang dari layar
          const h = batas((lokal - mulai) / 0.7);
          a.helm.position.set(h * 0.9, 0.4 + Math.sin(h * Math.PI) * 1.1 - h * 1.2, -h * 0.5);
          a.helm.rotation.set(h * 6, 0, h * 2);
          a.helm.visible = h < 1;
        }
        break;
      }
      case 'masuk': {
        const q = halus(lokal / Math.min(lama * 0.7, 2.6));
        pindah(q, a.siapa === 'ocong' ? 9 : 8);
        if (q >= 1) { lihatKe(kamera, 0.7); lengan(0.1, 0); }
        break;
      }
      case 'jalan': {
        pindah(lokal / lama, a.siapa === 'ocong' ? 9 : 8);
        lihatKe(kamera, 0.4);
        if (a.siapa === 'bono' && a.papan) a.papan.rotation.x -= 0.2;
        break;
      }
      case 'cari': {
        const fase = lokal * 1.6;
        kp.rotation.y += Math.sin(fase) * 0.9;
        b.rotation.y += Math.sin(fase - 0.4) * 0.35;
        b.rotation.x += 0.15 + Math.max(0, Math.sin(lokal * 0.9)) * 0.25; // membungkuk melihat ke tanah
        kp.rotation.x += 0.2;
        lengan(0.15, 0.1, 0.5);
        if (a.siapa === 'mbah' && a.kanan) a.kanan.rotation.z -= 0.6; // tangan di dahi
        break;
      }
      case 'curiga': {
        const q = halus(lokal / Math.max(1, lama * 0.75));
        ak.position.lerpVectors(a.dari, a.ke, q);
        if (q < 1) langkah(4, 0.5);
        lihatKe(a.lihat ?? kamera, 1);
        b.rotation.x += 0.28 * q;
        kp.rotation.z += 0.18 * q;
        kp.rotation.x -= 0.1;
        lengan(0.1, 0.1, 0.6);
        break;
      }
      case 'intip': {
        const keluar = Math.max(0, Math.sin(lokal * 2.4));
        ak.position.copy(a.ke).addScaledVector(kanan, (keluar - 0.5) * 0.9);
        b.rotation.z += keluar * 0.32;
        kp.rotation.z += keluar * 0.2;
        lihatKe(a.lihat ?? kamera, 1);
        break;
      }
      case 'sembunyi': {
        const q = halus(lokal / 0.5);
        ak.scale.set(k * (1 + 0.1 * q), k * (1 - 0.35 * q), k * (1 + 0.1 * q));
        b.position.x = Math.sin(t * 60) * 0.025;
        lengan(0.7 * q, 0.7 * q, 1);
        lihatKe(kamera, 0.6);
        a.kaget?.(true);
        break;
      }
      case 'pingsan': {
        const q = batas((lokal - 0.4) / 0.6), jatuh = q * q;
        if (lokal < 0.4) { b.position.x = Math.sin(t * 50) * 0.04; kp.rotation.z = Math.sin(t * 9) * 0.3; }
        ak.rotation.x = -Math.PI / 2 * jatuh * 0.92;
        ak.position.y = Math.sin(q * Math.PI) * 0.25;
        lengan(0.6 * jatuh, 0.6 * jatuh);
        a.kaget?.(true);
        if (q >= 1) kp.rotation.z = Math.sin(t * 3) * 0.1;
        break;
      }
      case 'tidur': { // terlentang di kasur, mata terpejam, dada naik-turun pelan
        rebah();
        a.kedip?.(0);
        b.scale.z *= 1 + Math.sin(t * 1.6) * 0.03;
        kp.rotation.z = Math.sin(t * 0.5) * 0.08;
        break;
      }
      case 'ketindihan': { // terlentang kaku: mata melotot, gemetar halus, mulut berusaha teriak tanpa suara
        rebah();
        a.kedip?.(1);
        a.kaget?.(true);
        b.position.x += Math.sin(t * 63) * 0.012;
        kp.rotation.y = Math.sin(t * 47) * 0.05;
        kp.rotation.z = Math.sin(t * 2.3) * 0.12; // melirik panik ke kiri-kanan
        lengan(0.05, 0.05);
        mulut = 0.25 + Math.abs(Math.sin(t * 9)) * 0.25;
        break;
      }
      case 'bangun_kaget': { // terlonjak dari terlentang ke duduk tegak, lalu gemetar
        const q = batas((lokal - 0.35) / 0.28), naik = 1 - (1 - q) * (1 - q);
        rebah(1 - naik * 0.7); // terduduk di kasur (tidak sampai berdiri, supaya kepalanya tetap di layar)
        a.kedip?.(1);
        a.kaget?.(q > 0);
        if (q > 0) { ak.position.y += Math.sin(q * Math.PI) * 0.35; lengan(0.9 * naik, 0.9 * naik); mulut = 0.9; }
        if (q >= 1) { b.position.x += Math.sin(t * 60) * 0.03; }
        break;
      }
      case 'catat': {
        lihatKe(null);
        kp.rotation.x += 0.35 + Math.sin(t * 1.5) * 0.05;
        if (a.kiri) a.kiri.rotation.set(-1.3 + Math.sin(t * 14) * 0.08, 0.5, Math.sin(t * 7) * 0.1); // menulis
        if (a.papan) a.papan.rotation.x += 0.3;
        if (Math.sin(t * 0.8) > 0.75) kp.rotation.x -= 0.4; // sesekali melirik
        break;
      }
      case 'angkat_kunci': {
        const q = halus(lokal / 0.7);
        lihatKe(kamera, 0.6);
        if (a.siapa === 'mbah' && a.kanan) {
          // lengan terangkat ke samping (bukan melintasi kepala); kunci tetap tegak condong ke luar seperti obor
          const angkat = -0.98 * q + Math.sin(t * 3) * 0.05 * q;
          a.kanan.rotation.set(0, 0, angkat);
          const kb = a.kanan.getObjectByName('kunci-besar');
          if (kb) { // condong ke luar dan digeser menjauh dari wajah, cincinnya di samping kepala
            kb.rotation.z = 0.3 + 0.3 * q - angkat;
            kb.position.x += -0.557 * 0.32 * q;
            kb.position.y += -0.83 * 0.32 * q;
          }
        }
        else lengan(0, 1 * q);
        kp.rotation.x -= 0.2 * q;
        ak.position.y = Math.sin(t * 2.2) * 0.04 * q;
        mulut = Math.max(mulut, 0.5 * q);
        break;
      }
      case 'lompat': {
        langkah(10, 1.2);
        if (a.siapa !== 'ocong') { ak.position.y = Math.abs(Math.sin(t * 7)) * 0.35; lengan(0.8, 0.8); }
        lihatKe(kamera, 0.6);
        mulut = Math.max(mulut, 0.7);
        break;
      }
      case 'menakuti': { // meloncat tinggi dari persembunyian, membesar, lalu bergoyang menyeringai
        const q = halus(lokal / 0.6), lonjak = Math.sin(batas(lokal / 0.6) * Math.PI);
        ak.position.lerpVectors(a.dari, a.ke, q);
        ak.position.y = lonjak * 1.1;
        const besar = 1 + Math.sin(batas((lokal - 0.4) / 0.5) * Math.PI) * 0.35;
        ak.scale.setScalar(k * besar);
        lihatKe(a.lihat ?? kamera, 1);
        if (lokal > 0.6) { b.rotation.z = Math.sin(t * 10) * 0.12; kp.rotation.z += Math.sin(t * 10 + 1) * 0.15; }
        lengan(1, 1, 0.5);
        mulut = 1;
        break;
      }
      case 'panggil': { // tangan kiri memegang kentongan, tangan kanan memukulnya dengan kunci, tiga kali
        lihatKe(kamera, 0.5);
        if (a.siapa === 'mbah') {
          // kentongan di depan dada; kunci diayun menyilang dari atas dan menghantam kentongan
          if (a.kiri) a.kiri.rotation.set(0, -1.3, 0.05);
          const pukul = PUKUL.reduce((n, d) => n + Math.max(0, 1 - Math.abs(lokal - d) / 0.16), 0);
          if (a.kanan) a.kanan.rotation.set(0, 1.15, -1.0 + pukul * 0.75);
          b.rotation.x += pukul * 0.06;
          if (lokal > PUKUL[2] + 0.4) { kp.rotation.x -= 0.25 * halus((lokal - PUKUL[2] - 0.4) / 0.5); lengan(0.1, 0); if (a.kiri) a.kiri.rotation.set(0, -1.3, 0.05); } // menengadah menunggu
        } else lengan(0.6, 0.6, 0.5);
        mulut = Math.max(mulut, lokal < 2 ? 0.3 : 0);
        break;
      }
      case 'bangun': { // mandor memberi aba-aba sambil membuka denah; pekerja diatur di gerakPekerja()
        lihatKe(a.lihat ?? kamera, 0.4);
        const aba = Math.sin(t * 14);
        if (a.siapa === 'tukang') {
          if (a.kiri) a.kiri.rotation.set(-0.9, 0, 0.3); // memegang denah
          if (a.kanan) a.kanan.rotation.set(-1.2 + aba * 0.5, 0, -0.8 + aba * 0.4); // menunjuk ke sana-sini dengan cepat
          b.rotation.y += Math.sin(t * 6) * 0.35;
        } else { lengan(0.5 + aba * 0.3, 0.5 - aba * 0.3, 0.4); b.position.y += Math.abs(aba) * 0.04; }
        mulut = Math.max(mulut, 0.5 + aba * 0.3);
        break;
      }
      case 'tebang': { // mengayun kapak dari atas kepala ke batang pohon; setelah pohon rebah: mundur, puas, menyeka dahi
        const batang = tebangLalu, kena = bacokan(lama, batang), selesai = batang ? lama - 0.6 : TEBANG.rebah(lama) - 0.15;
        if (lokal < selesai && kena.length) {
          // u = 0 tepat saat kapak mengenai batang
          const u = (((lokal - TEBANG.awal) % TEBANG.jarak) + TEBANG.jarak) % TEBANG.jarak / TEBANG.jarak;
          const ayun = lokal < TEBANG.awal - TEBANG.jarak * 0.25 ? halus(lokal / (TEBANG.awal - TEBANG.jarak * 0.25)) // angkat kapak pertama kali
            : u < 0.15 ? 0 : u < 0.75 ? halus((u - 0.15) / 0.6) : 1 - Math.pow((u - 0.75) / 0.25, 2);
          if (a.kanan) a.kanan.rotation.set(-0.35 - 2.55 * ayun, 0, 0.15);
          if (a.kiri) a.kiri.rotation.set(-0.5 - 2.2 * ayun, 0.3, 0.5 - 0.2 * ayun); // tangan kiri ikut memegang gagang
          b.rotation.x += 0.1 - 0.2 * ayun; // membungkuk saat membacok
          b.rotation.y += -0.15 * ayun;
          kp.rotation.x += 0.25 * (1 - ayun);
          if (u < 0.15 && lokal > TEBANG.awal - 0.05) b.position.x += Math.sin(t * 80) * 0.02; // tangan bergetar kena batang
          mulut = Math.max(mulut, u < 0.2 ? 0.7 : 0);
        } else {
          // pohon rebah: mundur selangkah, menengadah melihat pohon jatuh, lalu menyeka dahi dengan puas
          const s = halus((lokal - selesai) / 0.5);
          ak.position.addScaledVector(new THREE.Vector3(Math.sin(a.hadap), 0, Math.cos(a.hadap)), -0.35 * s);
          if (lokal - selesai < 0.6) langkah(9, 0.6);
          lihatKe(batang ? kamera : pohon.group.position, 0.6);
          kp.rotation.x -= batang ? 0 : 0.35 * s * (1 - batas((lokal - selesai - 1.2) / 0.5));
          if (a.kanan) a.kanan.rotation.set(0.25, 0, 0.15); // kapak diturunkan
          if (a.kiri) a.kiri.rotation.set(-2.6 * halus((lokal - selesai - 0.9) / 0.4), 0, -0.6); // menyeka dahi
          if (lokal - selesai > 0.9) kp.rotation.y += Math.sin(t * 6) * 0.1;
          mulut = Math.max(mulut, lokal - selesai > 1 ? 0.35 : 0);
        }
        break;
      }
      case 'nyamar':
        break;
    }
    if (a.siapa === 'tukang') { // arwah selalu melayang
      ak.position.y += 0.35 + Math.sin(t * 2.1) * 0.08;
      (mandor.group.userData.ekor as THREE.Object3D).rotation.z = Math.sin(t * 5) * 0.35;
    }
    // Mulut: terbuka sesuai suara
    const buka = mulut > 0 ? mulut * (0.55 + 0.45 * Math.abs(Math.sin(t * 13)) * Math.abs(Math.sin(t * 7.7 + 1))) : 0;
    a.mulut.visible = buka > 0.08;
    a.mulut.scale.set(1, 0.2 + buka * 0.9, 0.45);
    void p01;
  }

  /** Arah wajah tokoh di akhir adegan (arah jalan bila berpindah). */
  const wajah = (s: Siapa) => {
    const a = aktor[s];
    if (s === 'ocong' && nyamar && !a.tampil) return jemuran.group.rotation.y;
    if (rebahan(s)) return LOKASI.kamar.depan; // wajahnya menghadap ke atas: kamera dari depan set
    // yang menakuti menoleh ke korbannya (lihatKe di aksi menakuti): wajahnya ke arah korban, bukan ke arah semula
    if (a.aksi === 'menakuti' && a.lihat) return sudutKe(a.ke, a.lihat);
    return a.dari.distanceTo(a.ke) > 0.5 && a.aksi !== 'menakuti' ? sudutKe(a.dari, a.ke) : a.hadap;
  };
  /** Properti video yang bisa menutupi kamera: pohon proyek selama masih tegak. */
  const penghalang = () => tebangLalu ? [] : [{ x: pohon.group.position.x, z: pohon.group.position.z, r: 1.1, tinggi: 3.6 }];
  /** batu keramat yang sudah berdiri sejak awal video */
  const mulaiBatu = (n: number) => { batuAwal = batuTarget = THREE.MathUtils.clamp(Math.round(n), 0, batu.length); };
  return { adegan, gerak, kepala, tampil, lintasan, wajah, penghalang, mulaiBatu, rebahan, dada, aktor: (s: Siapa) => aktor[s] };
}
export type Panggung = ReturnType<typeof buatPanggung>;
