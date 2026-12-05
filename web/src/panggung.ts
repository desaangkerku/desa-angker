// Panggung video: tokoh utama (Mbah Kunci, Ocong, Pak Bono) beradegan sesuai rencana video.
// Tiap adegan menyebut lokasi dan siapa saja yang tampil beserta aksinya; tokoh yang tidak disebut disembunyikan,
// jadi tidak ada lagi tokoh yang berdiri diam menghalangi kamera.
// Semua gerak dihitung dari waktu adegan (bukan dari gambar sebelumnya), jadi hasil rekaman selalu sama.
import * as THREE from 'three';
import type { Pemeran } from './scene';
import { bola, m, mesh } from './hantu3d';

export type Siapa = 'mbah' | 'ocong' | 'bono';
export const SIAPA: Siapa[] = ['mbah', 'ocong', 'bono'];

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
  catat: 'menulis di papan jepit (Pak Bono)',
  angkat_kunci: 'mengangkat kunci raksasa yang bersinar (Mbah Kunci)',
  lompat: 'melompat-lompat girang',
  nyamar: 'menyamar jadi guling di jemuran, sesekali membuka mata (Ocong)',
  menakuti: 'meloncat dari persembunyian mengagetkan, "BAA!" (Ocong)',
} as const;
export type Aksi = keyof typeof AKSI;

/** Tempat adegan. pusat = titik tengah panggung, depan = arah kamera dari panggung (radian, 0 = dari selatan / +z). */
export const LOKASI = {
  jemuran: { pusat: [3.4, 5.8], depan: 0.65, teks: 'jemuran tempat Ocong menyamar jadi guling di siang hari' },
  gerbang: { pusat: [2.2, 11.6], depan: 0.2, teks: 'depan gerbang desa (Gerbang Desa)' },
  spanduk: { pusat: [6.4, 12.4], depan: 0.5, teks: 'dekat spanduk proyek perumahan Griya Mulus' },
  rumah: { pusat: [-5.2, 4.8], depan: 0.25, teks: 'depan Rumah Kosong' },
  lentera: { pusat: [3.2, 1.2], depan: 0.9, teks: 'Lentera Pohon di tengah desa' },
  kuburan: { pusat: [-11.2, 13.4], depan: 0.4, teks: 'kuburan desa' },
  danau: { pusat: [13.2, 2.2], depan: 0.9, teks: 'tepi danau' },
  tengah: { pusat: [0.5, 5.5], depan: 0.4, teks: 'jalan setapak di tengah desa' },
} as const;
export type Lokasi = keyof typeof LOKASI;

export interface Pemain { siapa: Siapa; aksi: Aksi }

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

export function buatPanggung(p: Pemeran) {
  const mb = p.mbah.bagian!, oc = p.ocong.bagian!, bb = p.bono.bagian;
  const awal = () => ({ aksi: 'diam' as Aksi, dari: new THREE.Vector3(), ke: new THREE.Vector3(), hadap: 0, lihat: null, tampil: false });
  const aktor: Record<Siapa, Aktor> = {
    mbah: { siapa: 'mbah', akar: p.mbah.group, skala: 1.15, kepalaY: 1.62 * 1.15, badan: mb.badan, kepala: mb.kepala, kiri: mb.kiri, kanan: mb.kanan,
      kedip: p.mbah.kedip, mulut: buatMulut(mb.kepala, -0.2, 0.5, 0.11), dasar: new Map(), ...awal() },
    ocong: { siapa: 'ocong', akar: p.ocong.group, skala: 1.15, kepalaY: 1.62 * 1.15, badan: oc.badan, kepala: oc.kepala, ujung: oc.ujung,
      kedip: p.ocong.kedip, mulut: buatMulut(oc.kepala, -0.18, 0.76, 0.1), dasar: new Map(), ...awal() },
    bono: { siapa: 'bono', akar: p.bono.group, skala: 1.1, kepalaY: 1.58 * 1.1, badan: bb.badan, kepala: bb.kepala, kiri: bb.kiri, kanan: bb.kanan, kaki: bb.kaki,
      helm: bb.helm, papan: bb.papan, kedip: p.bono.kedip, kaget: bb.kaget, mulut: buatMulut(bb.kepala, -0.17, 0.5, 0.1), dasar: new Map(), ...awal() },
  };
  for (const a of Object.values(aktor)) {
    rekamPose(a.dasar, a.badan, a.kepala, a.kiri, a.kanan, a.ujung, a.helm, a.papan, ...(a.kaki ?? []));
  }
  const jemuran = p.jemuran;
  const jemuranPos = jemuran.group.position.clone();
  // titik guling di jemuran (tempat kamera membidik saat Ocong menyamar)
  const gulingPos = jemuranPos.clone().add(new THREE.Vector3(-0.3, 1.5, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), jemuran.group.rotation.y));
  let lokasi: Lokasi = 'tengah', siang = false, nyamar = false;
  const depan = new THREE.Vector3(), kanan = new THREE.Vector3(), pusat = new THREE.Vector3();

  /** Titik lapang terdekat (pohon dan bangunan dihindari). */
  function lapang(v: THREE.Vector3, r = 0.7) {
    if (p.lapang(v.x, v.z, r)) return v;
    for (let d = 0.4; d <= 3.2; d += 0.4) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, x = v.x + Math.sin(a) * d, z = v.z + Math.cos(a) * d;
      if (p.lapang(x, z, r)) return v.set(x, 0, z);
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
  function adegan(tempat: Lokasi, pemain: Pemain[], kameraDari: THREE.Vector3 | null, waktuSiang: boolean) {
    lokasi = LOKASI[tempat] ? tempat : 'tengah';
    siang = waktuSiang;
    const L = LOKASI[lokasi];
    pusat.set(L.pusat[0], 0, L.pusat[1]);
    depan.set(Math.sin(L.depan), 0, Math.cos(L.depan));
    kanan.set(depan.z, 0, -depan.x);
    nyamar = pemain.some(x => x.siapa === 'ocong' && x.aksi === 'nyamar');
    const berdiri = pemain.filter(x => !(x.siapa === 'ocong' && x.aksi === 'nyamar'));
    // Di jemuran guling tetap di tengah, tokoh berdiri di kiri dan kanannya supaya gulingnya terlihat
    const di = lokasi === 'jemuran' ? (nyamar || siang ? [2.6, -2.6, 4.2] : [-1.4, 1.4, 3]) : berdiri.length === 1 ? [0] : berdiri.length === 2 ? [-1.15, 1.15] : [-2.2, 0, 2.2];
    const maju = lokasi === 'jemuran' ? 1.4 : 0;
    for (const a of Object.values(aktor)) a.tampil = false;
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
      if (x.aksi === 'curiga') { a.dari.copy(tempatnya).addScaledVector(kanan, sisi * 1.6); }
      if (x.aksi === 'menakuti') { // meloncat dari samping (atau dari jemuran) ke depan tokoh lain
        const korban = berdiri.find(y => y.siapa !== x.siapa);
        a.dari.copy(lokasi === 'jemuran' ? gulingPos.clone().setY(0) : tempatnya.clone().addScaledVector(kanan, sisi * 2.5));
        // mendarat tepat di samping depan korban
        if (korban) a.ke.copy(aktorTujuan(korban.siapa, berdiri, di, maju)).addScaledVector(kanan, sisi * 1.3).addScaledVector(depan, 0.5);
      }
      a.dari.y = a.ke.y = 0;
    });
    // jangan berdempetan: dorong tokoh yang terlalu dekat satu sama lain
    const tegak = berdiri.map(x => aktor[x.siapa]).filter(a => a.aksi !== 'menakuti');
    for (let n = 0; n < 3; n++) for (const a of tegak) for (const b of tegak) {
      if (a === b) continue;
      const j = a.ke.distanceTo(b.ke);
      if (j < 2.2) { const dorong = a.ke.clone().sub(b.ke).setY(0).normalize().multiplyScalar((2.2 - j) / 2); if (!dorong.lengthSq()) dorong.copy(kanan); a.ke.add(dorong); if (a.aksi !== 'masuk') a.dari.add(dorong); }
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
    }
    // langsung pindahkan ke titik awal, supaya kamera adegan ini membidik tempat yang benar sejak gambar pertama
    for (const a of Object.values(aktor)) if (a.tampil) { a.akar.position.copy(a.dari); a.akar.rotation.set(0, a.hadap, 0); a.akar.scale.setScalar(a.skala); }
    p.mbah.group.visible = aktor.mbah.tampil;
    p.bono.group.visible = aktor.bono.tampil;
    p.ocong.group.visible = aktor.ocong.tampil;
    jemuran.group.visible = siang || nyamar || lokasi === 'jemuran';
    if (jemuran.isi) jemuran.isi.group.visible = nyamar || (siang && !aktor.ocong.tampil);
  }

  /** Posisi kepala tokoh (untuk dibidik kamera). Ocong yang menyamar = guling di jemuran. */
  function kepala(s: Siapa, ke = new THREE.Vector3()) {
    if (s === 'ocong' && nyamar && !aktor.ocong.tampil) return ke.copy(gulingPos);
    const a = aktor[s];
    return ke.set(a.akar.position.x, a.akar.position.y + a.kepalaY * (a.akar.scale.y / a.skala), a.akar.position.z);
  }
  const tampil = (s: Siapa) => aktor[s].tampil || (s === 'ocong' && nyamar);
  /** Titik awal dan akhir tokoh di adegan ini (untuk memilih sudut kamera yang tidak terhalang). */
  const lintasan = (s: Siapa): [THREE.Vector3, THREE.Vector3] => s === 'ocong' && nyamar && !aktor.ocong.tampil
    ? [gulingPos.clone(), gulingPos.clone()]
    : [aktor[s].dari.clone().setY(aktor[s].kepalaY), aktor[s].ke.clone().setY(aktor[s].kepalaY)];

  /** Gerakkan semua tokoh. lokal = detik sejak adegan mulai, lama = panjang adegan, bicara = 0..1 besar mulut. */
  function gerak(t: number, lokal: number, lama: number, kamera: THREE.Vector3, bicara: Partial<Record<Siapa, number>>) {
    if (jemuran.group.visible) {
      jemuran.animate(t);
      // Ocong di dalam guling: mata terpejam, sesekali melirik ke kamera
      if (nyamar && jemuran.isi) jemuran.isi.kedip?.((lokal % 3.2) > 2.1 && (lokal % 3.2) < 2.9 ? 1 : 0);
    }
    for (const a of Object.values(aktor)) if (a.tampil) gerakAktor(a, t, lokal, lama, kamera, bicara[a.siapa] ?? 0);
  }

  function gerakAktor(a: Aktor, t: number, lokal: number, lama: number, kamera: THREE.Vector3, mulut: number) {
    // kembali ke pose dasar dulu, lalu aksi menambahkan geraknya
    for (const [o, s] of a.dasar) { o.position.copy(s.p); o.rotation.copy(s.r); o.scale.copy(s.s); }
    a.kaget?.(false);
    if (a.helm) a.helm.visible = true;
    const ak = a.akar, k = a.skala, p01 = batas(lokal / lama), b = a.badan, kp = a.kepala;
    ak.position.copy(a.ke);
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
      }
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
        if (a.siapa === 'mbah' && a.kanan) a.kanan.rotation.set(0, 0.3 * q, -2.3 * q + Math.sin(t * 3) * 0.05 * q);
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
      case 'nyamar':
        break;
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
    return a.dari.distanceTo(a.ke) > 0.5 && a.aksi !== 'menakuti' ? sudutKe(a.dari, a.ke) : a.hadap;
  };
  return { adegan, gerak, kepala, tampil, lintasan, wajah, aktor: (s: Siapa) => aktor[s] };
}
export type Panggung = ReturnType<typeof buatPanggung>;
