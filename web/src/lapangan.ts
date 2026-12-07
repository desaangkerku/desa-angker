// Lapangan Gentayangan: wilayah khusus kegiatan, event, dan acara para arwah.
// Letaknya jauh dari desa (di luar jarak pandang kamera), dimasuki lewat Gapura Gaib di seberang jalan lama.
// Hanya arwah yang sudah berwujud hantu yang boleh masuk (dicek di jalan.ts / main.ts).
// Tanpa acara: lahan kosong berkabut, panggung bambu yang belum jadi, obor redup. Saat ada acara: lampion, lampu panggung, spanduk.
import * as THREE from 'three';
import { GAPURA } from './tataletak';

/** Pusat lapangan di dunia 3D. Jauh dari desa (radius tanah desa 170, jarak pandang kamera 300). */
export const PUSAT_LAPANGAN = new THREE.Vector3(700, 0, 0);
/** Arwah boleh berjalan sampai radius ini dari pusat (di dalam pagar). */
export const LUAS_LAPANGAN = 21;
/** Gapura Gaib di desa: di rumput seberang jalan raya (Update #10: dipindah dari tengah jalan setapak). */
export const GAPURA_DESA = GAPURA;
/** Letak lokal (dari pusat lapangan) gapura pulang dan papan nama. */
const GAPURA_PULANG = { x: 0, z: 19 };
const PAPAN = { x: 3.4, z: 15.5 };

export interface AcaraLapangan {
  judul: string;
  /** ISO, misalnya 2026-12-20T19:00:00+07:00 */
  mulai: string;
  selesai: string;
  /** menentukan hiasan emoji di spanduk; jenis baru tetap tampil biasa */
  jenis?: 'konser' | 'pasar' | 'lomba' | 'kumpul' | 'pesta' | string;
  keterangan?: string;
}

const EMOJI: Record<string, string> = { konser: '🎤', pasar: '🏮', lomba: '🏆', kumpul: '🔥', pesta: '🎉' };

/** Acara yang sedang berlangsung sekarang, atau yang terdekat berikutnya. */
export function acaraLapangan(daftar: AcaraLapangan[] = [], kini = Date.now()) {
  const sah = daftar.filter(a => !Number.isNaN(Date.parse(a.mulai)) && !Number.isNaN(Date.parse(a.selesai)));
  const jalan = sah.find(a => Date.parse(a.mulai) <= kini && kini < Date.parse(a.selesai)) ?? null;
  const nanti = sah.filter(a => Date.parse(a.mulai) > kini).sort((a, b) => Date.parse(a.mulai) - Date.parse(b.mulai))[0] ?? null;
  return { jalan, nanti };
}

export const tulisWaktuAcara = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)).replace('.', ':') + ' WIB';

const mat = (color: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, ...o });
const nyala = (color: number, k = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.6 });

function taruh(induk: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.castShadow = o.receiveShadow = true;
  induk.add(o);
  return o;
}

/** Tulisan di papan kayu / spanduk: digambar di kanvas. */
function kanvasTeks(lebar: number, tinggi: number) {
  const c = document.createElement('canvas');
  c.width = lebar;
  c.height = tinggi;
  const tekstur = new THREE.CanvasTexture(c);
  tekstur.colorSpace = THREE.SRGBColorSpace;
  return { c, x: c.getContext('2d')!, tekstur };
}

/** Pusaran portal: spiral di kanvas, diputar tiap gambar. */
function teksturPusaran(warna: string) {
  const { c, x, tekstur } = kanvasTeks(256, 256);
  const g = x.createRadialGradient(128, 128, 8, 128, 128, 128);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, warna);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(255,255,255,.55)';
  x.lineWidth = 6;
  for (let lengan = 0; lengan < 4; lengan++) {
    x.beginPath();
    for (let i = 0; i < 60; i++) {
      const k = i / 59, a = lengan * (Math.PI / 2) + k * Math.PI * 2.4, r = 10 + k * 110;
      const px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r;
      if (i) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.stroke();
  }
  void c;
  return tekstur;
}

export interface Gapura {
  group: THREE.Group;
  animate: (t: number) => void;
  rintangan: { x: number; z: number; r: number }[];
}

/** Gapura batu berlumut dengan pusaran cahaya di tengahnya. Menghadap +z (diputar oleh pemanggil). */
/** lampu = cahaya sungguhan (PointLight). Tiap lampu menambah beban SEMUA bahan di layar, jadi gapura desa tanpa lampu. */
export function buatGapura(warna = 0x9b6bff, x = 0, z = 0, hadap = 0, lampu = false): Gapura {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = hadap;
  const batu = mat(0x5d625c, { flatShading: true }), lumut = mat(0x3f6b45, { flatShading: true });
  for (const s of [-1, 1]) {
    taruh(g, new THREE.BoxGeometry(0.75, 3.1, 0.75), batu, s * 1.75, 1.55, 0);
    taruh(g, new THREE.BoxGeometry(0.95, 0.35, 0.95), batu, s * 1.75, 0.17, 0);
    taruh(g, new THREE.DodecahedronGeometry(0.32), lumut, s * 1.75, 3.3, 0.05);
    taruh(g, new THREE.BoxGeometry(0.78, 0.5, 0.2), lumut, s * 1.75, 2.1, 0.32, 0, 0, s * 0.1);
  }
  taruh(g, new THREE.TorusGeometry(1.75, 0.28, 8, 24, Math.PI), batu, 0, 3.1, 0);
  taruh(g, new THREE.BoxGeometry(1.1, 0.5, 0.5), batu, 0, 4.95, 0, 0, 0, 0);
  // tali dan kain putih lusuh di puncak
  taruh(g, new THREE.TorusGeometry(0.42, 0.04, 6, 18), mat(0xf2ead6), 0, 4.95, 0, Math.PI / 2, 0, 0);
  const pusaranMat = new THREE.MeshBasicMaterial({ map: teksturPusaran(`#${warna.toString(16).padStart(6, '0')}`), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const pusaran = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), pusaranMat);
  pusaran.position.set(0, 2.2, 0);
  g.add(pusaran);
  const kabut = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ color: warna, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
  kabut.position.set(0, 2.2, -0.02);
  g.add(kabut);
  const titik = Array.from({ length: 10 }, (_, i) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffffff : warna }));
    g.add(o);
    return o;
  });
  const cahaya = new THREE.PointLight(warna, 0, 9, 2);
  cahaya.position.set(0, 2.2, 0.8);
  cahaya.userData.malam = 4;
  if (lampu) g.add(cahaya);
  const c = Math.cos(hadap), s = Math.sin(hadap);
  const tiang = (lx: number) => ({ x: x + lx * c, z: z - lx * s, r: 0.7 });
  return {
    group: g,
    rintangan: [tiang(-1.75), tiang(1.75)],
    animate(t) {
      pusaran.rotation.z = -t * 1.6;
      pusaran.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04);
      kabut.material.opacity = 0.3 + Math.sin(t * 3) * 0.08;
      titik.forEach((o, i) => {
        const f = (t * 0.35 + i / titik.length) % 1, a = i * 2.1 + t * 1.3;
        o.position.set(Math.cos(a) * 1.5 * (1 - f), 2.2 + Math.sin(a) * 1.5 * (1 - f), 0.1 + f * 0.6);
        o.scale.setScalar(1 - f * 0.7);
      });
    },
  };
}

export interface Lapangan {
  group: THREE.Group;
  /** rintangan dalam koordinat dunia */
  rintangan: { x: number; z: number; r: number }[];
  /** titik datang (dunia) dan arah hadap saat masuk lewat gapura */
  datang: { x: number; z: number; hadap: number };
  gapuraPulang: { x: number; z: number };
  papan: { x: number; z: number };
  setAcara: (a: { jalan: AcaraLapangan | null; nanti: AcaraLapangan | null }) => void;
  animate: (t: number, dt: number, malam: number) => void;
}

export function buatLapangan(): Lapangan {
  const g = new THREE.Group();
  g.position.copy(PUSAT_LAPANGAN);
  const P = PUSAT_LAPANGAN;
  const rintangan: { x: number; z: number; r: number }[] = [];
  const halang = (x: number, z: number, r: number) => rintangan.push({ x: P.x + x, z: P.z + z, r });

  // Tanah: rumput kering, tanah lapang di tengah
  const tanahMat = mat(0x1d271b), lapangMat = mat(0x3a2e21);
  const tanah = new THREE.Mesh(new THREE.CircleGeometry(80, 64), tanahMat);
  tanah.rotation.x = -Math.PI / 2;
  tanah.receiveShadow = true;
  g.add(tanah);
  const lapang = new THREE.Mesh(new THREE.CircleGeometry(15, 48), lapangMat);
  lapang.rotation.x = -Math.PI / 2;
  lapang.position.y = 0.01;
  lapang.receiveShadow = true;
  g.add(lapang);
  const acak = (() => { let a = 1234567; return () => ((a = (a * 1103515245 + 12345) % 2147483648) / 2147483648); })();
  // rumput liar
  const rumputGeo = new THREE.ConeGeometry(0.08, 0.5, 4), rumputMat = mat(0x4a5233);
  const rumput = new THREE.InstancedMesh(rumputGeo, rumputMat, 260);
  const bantu = new THREE.Object3D();
  for (let i = 0; i < 260; i++) {
    const a = acak() * Math.PI * 2, r = 13 + acak() * 22;
    bantu.position.set(Math.cos(a) * r, 0.22, Math.sin(a) * r);
    bantu.rotation.set((acak() - 0.5) * 0.5, 0, (acak() - 0.5) * 0.5);
    bantu.scale.setScalar(0.6 + acak());
    bantu.updateMatrix();
    rumput.setMatrixAt(i, bantu.matrix);
  }
  g.add(rumput);

  // Bukit gelap di kejauhan menutup tepi dunia
  const bukitMat = mat(0x151d19);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, r = 50 + (i % 3) * 6, h = 7 + (i % 4) * 3;
    taruh(g, new THREE.CylinderGeometry(4 + (i % 3), 12 + (i % 2) * 4, h, 8), bukitMat, Math.cos(a) * r, h / 2 - 0.5, Math.sin(a) * r);
  }
  // Pohon mati melingkar
  const kayu = mat(0x2b231c, { flatShading: true });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + acak() * 0.15, r = 27 + acak() * 9;
    if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.25) continue; // jalan masuk dari gapura tetap lega
    const p = new THREE.Group();
    p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    p.rotation.y = acak() * Math.PI * 2;
    const h = 3.5 + acak() * 3;
    taruh(p, new THREE.CylinderGeometry(0.14, 0.32, h, 6), kayu, 0, h / 2, 0, 0, 0, (acak() - 0.5) * 0.2);
    for (let c = 0; c < 3; c++) {
      const y = h * (0.55 + c * 0.14), sisi = c % 2 ? 1 : -1;
      taruh(p, new THREE.CylinderGeometry(0.04, 0.09, 1.6 - c * 0.3, 5), kayu, sisi * 0.45, y + 0.3, 0, 0, 0, -sisi * 0.9);
    }
    g.add(p);
  }

  // Pagar bambu reyot, bolong-bolong, pintu masuk di sisi gapura
  const bambu = mat(0x6b5a3a, { flatShading: true });
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.3) continue;
    if (i % 7 === 3) continue; // bolong
    const x = Math.cos(a) * 23, z = Math.sin(a) * 23, miring = (acak() - 0.5) * 0.35;
    taruh(g, new THREE.CylinderGeometry(0.07, 0.08, 1.4, 6), bambu, x, 0.65, z, miring, 0, (acak() - 0.5) * 0.3);
    if (i % 3 !== 0) {
      const a2 = ((i + 1) / 40) * Math.PI * 2;
      const x2 = Math.cos(a2) * 23, z2 = Math.sin(a2) * 23;
      const pal = taruh(g, new THREE.CylinderGeometry(0.04, 0.04, Math.hypot(x2 - x, z2 - z), 5), bambu, (x + x2) / 2, 0.95 + miring * 0.3, (z + z2) / 2);
      pal.rotation.set(0, 0, Math.PI / 2);
      pal.rotation.y = -Math.atan2(z2 - z, x2 - x);
    }
  }

  // Panggung bambu (rangka setengah jadi) di sisi utara
  const pg = new THREE.Group();
  pg.position.set(0, 0, -13);
  g.add(pg);
  const papanKayu = mat(0x3b2c20);
  taruh(pg, new THREE.BoxGeometry(9, 0.8, 4.4), papanKayu, 0, 0.4, 0);
  for (let i = 0; i < 4; i++) taruh(pg, new THREE.BoxGeometry(1.2, 0.18, 0.5), papanKayu, -1.5 + i * 0.05, 0.12 + i * 0.2, 2.45 + i * 0.25); // tangga
  for (const [x, z] of [[-4.3, 2], [4.3, 2], [-4.3, -2], [4.3, -2]]) taruh(pg, new THREE.CylinderGeometry(0.11, 0.13, 4.6, 6), bambu, x, 2.3, z);
  for (const z of [2, -2]) taruh(pg, new THREE.CylinderGeometry(0.09, 0.09, 8.8, 6), bambu, 0, 4.5, z, 0, 0, Math.PI / 2);
  for (const x of [-4.3, 0, 4.3]) taruh(pg, new THREE.CylinderGeometry(0.08, 0.08, 4.2, 6), bambu, x, 4.55, 0, Math.PI / 2, 0, 0);
  // terpal sobek di belakang panggung
  const terpal = taruh(pg, new THREE.PlaneGeometry(8.4, 3.4, 8, 4), mat(0x2f3f52, { side: THREE.DoubleSide }), 0, 2.6, -2.05);
  const terpalAsal = Float32Array.from(terpal.geometry.attributes.position.array);
  halang(-3, -13, 2.4); halang(0, -13, 2.4); halang(3, -13, 2.4);

  // Spanduk di depan panggung: "DISEWAKAN" saat kosong, judul acara saat ada acara
  const spanduk = kanvasTeks(1024, 200);
  const kain = taruh(pg, new THREE.PlaneGeometry(7.6, 1.5), new THREE.MeshStandardMaterial({ map: spanduk.tekstur, roughness: 0.9, side: THREE.DoubleSide }), 0, 3.6, 2.05);
  kain.castShadow = false;

  // Papan nama di dekat pintu masuk
  const papanTeks = kanvasTeks(512, 300);
  const papan = new THREE.Group();
  papan.position.set(PAPAN.x, 0, PAPAN.z);
  papan.rotation.y = -0.35;
  g.add(papan);
  for (const s of [-1, 1]) taruh(papan, new THREE.BoxGeometry(0.14, 2.2, 0.14), kayu, s * 1.05, 1.1, 0);
  taruh(papan, new THREE.BoxGeometry(2.5, 1.5, 0.1), papanKayu, 0, 1.75, 0);
  const muka = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 1.38), new THREE.MeshStandardMaterial({ map: papanTeks.tekstur, roughness: 0.95 }));
  muka.position.set(0, 1.75, 0.06);
  papan.add(muka);
  halang(PAPAN.x, PAPAN.z, 1.3);

  // Obor bambu: api bergoyang, dua di antaranya benar-benar menerangi (hemat HP)
  const api: { o: THREE.Mesh; f: number }[] = [];
  const lampuObor: THREE.PointLight[] = [];
  [[-7, 6], [7, 6], [-9, -6], [9, -6], [-4.6, -10.5], [4.6, -10.5]].forEach(([x, z], i) => {
    taruh(g, new THREE.CylinderGeometry(0.07, 0.09, 2.2, 6), bambu, x, 1.1, z);
    taruh(g, new THREE.CylinderGeometry(0.15, 0.1, 0.3, 8), kayu, x, 2.25, z);
    api.push({ o: taruh(g, new THREE.ConeGeometry(0.18, 0.55, 8), nyala(0xff9a3c, 1.4), x, 2.62, z), f: i * 1.9 });
    halang(x, z, 0.45);
    if (i === 0 || i === 1) {
      const l = new THREE.PointLight(0xff9a3c, 0, 13, 1.6);
      l.position.set(x, 2.9, z);
      l.userData.malam = 7;
      g.add(l);
      lampuObor.push(l);
    }
  });

  // Benda-benda sisa acara lama: kursi plastik terguling, ban bekas, batu
  const merah = mat(0x9c3b34);
  taruh(g, new THREE.BoxGeometry(0.5, 0.06, 0.5), merah, -5.5, 0.35, 2.5, 0.2, 0.4, 1.3);
  taruh(g, new THREE.BoxGeometry(0.5, 0.5, 0.06), merah, -5.3, 0.4, 2.2, 0.2, 0.4, 1.3);
  taruh(g, new THREE.BoxGeometry(0.5, 0.06, 0.5), merah, 6.2, 0.3, -1.5);
  taruh(g, new THREE.TorusGeometry(0.4, 0.16, 8, 16), mat(0x1c1c1c), 10.5, 0.16, 3.5, Math.PI / 2, 0, 0);
  taruh(g, new THREE.TorusGeometry(0.4, 0.16, 8, 16), mat(0x1c1c1c), 10.7, 0.45, 3.4, Math.PI / 2 + 0.2, 0, 0);
  halang(10.5, 3.5, 0.7);
  for (const [x, z, r] of [[-12, -3, 0.7], [13, -8, 0.9], [-14, 9, 0.6], [12, 11, 0.5]]) {
    taruh(g, new THREE.DodecahedronGeometry(r), mat(0x585d58, { flatShading: true }), x, r * 0.5, z);
    halang(x, z, r + 0.2);
  }

  // Pohon mati besar dengan ayunan yang bergoyang sendiri
  const pohonAyun = new THREE.Group();
  pohonAyun.position.set(-11.5, 0, 3.5);
  pohonAyun.rotation.y = 0.5;
  g.add(pohonAyun);
  taruh(pohonAyun, new THREE.CylinderGeometry(0.35, 0.6, 5.2, 7), kayu, 0, 2.6, 0, 0, 0, 0.05);
  taruh(pohonAyun, new THREE.CylinderGeometry(0.12, 0.22, 3.4, 6), kayu, 1.3, 4.6, 0, 0, 0, -1.2);
  taruh(pohonAyun, new THREE.CylinderGeometry(0.08, 0.15, 2, 6), kayu, -0.9, 4.9, 0.2, 0.3, 0, 0.9);
  const ayunan = new THREE.Group();
  ayunan.position.set(2.2, 5.05, 0);
  pohonAyun.add(ayunan);
  const tali = mat(0x8a7a5a);
  for (const z of [-0.35, 0.35]) taruh(ayunan, new THREE.CylinderGeometry(0.02, 0.02, 3.6, 4), tali, 0, -1.8, z);
  taruh(ayunan, new THREE.BoxGeometry(0.4, 0.06, 0.9), papanKayu, 0, -3.6, 0);
  halang(-11.5, 3.5, 0.9);
  // Lingkaran batu kecil di tengah lapangan (bekas apa, tidak ada yang mau cerita)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    taruh(g, new THREE.DodecahedronGeometry(0.18 + (i % 3) * 0.04), mat(0x6b706a, { flatShading: true }), Math.cos(a) * 2.2, 0.1, 1 + Math.sin(a) * 2.2);
  }
  taruh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.25, 8), nyala(0xfff1c2, 0.9), 0, 0.13, 1); // lilin di tengahnya
  taruh(g, new THREE.ConeGeometry(0.04, 0.1, 6), nyala(0xffb347, 1.5), 0, 0.3, 1);

  // Kabut tipis melayang rendah
  const kabutTeks = (() => {
    const { x, tekstur } = kanvasTeks(128, 128);
    const gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(150,185,170,.35)');
    gr.addColorStop(1, 'rgba(150,185,170,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 128, 128);
    return tekstur;
  })();
  const kabut = Array.from({ length: 12 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: kabutTeks, transparent: true, depthWrite: false, opacity: 0.2 }));
    const a = (i / 12) * Math.PI * 2, r = 19 + (i % 3) * 4; // kabut di tepi, bukan di tengah lapangan
    s.position.set(Math.cos(a) * r, 0.7, Math.sin(a) * r);
    s.scale.set(12, 3.5, 1);
    g.add(s);
    return { s, a, r };
  });

  // Bulan sendiri (bulan desa terlalu jauh dari sini)
  const bulan = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf3edd2 }));
  bulan.position.set(-60, 55, -110);
  g.add(bulan);

  // ===== Hiasan acara (hanya tampil saat ada acara) =====
  const hias = new THREE.Group();
  hias.visible = false;
  g.add(hias);
  const warnaLampion = [0xff5a5a, 0xffc94a, 0x7cf0b5, 0xb58cff];
  const lampion: THREE.Mesh[] = [];
  for (let i = 0; i < 24; i++) { // untaian lampion antara obor dan panggung
    const a = (i / 24) * Math.PI * 2, r = 16.5;
    const l = taruh(hias, new THREE.SphereGeometry(0.28, 12, 10), nyala(warnaLampion[i % 4], 1.2), Math.cos(a) * r, 3.1 + Math.sin(i * 1.3) * 0.15, Math.sin(a) * r);
    l.scale.y = 1.25;
    l.castShadow = false;
    lampion.push(l);
  }
  const sorot: THREE.Mesh[] = [];
  for (const x of [-3, 0, 3]) { // lampu sorot panggung (kerucut cahaya tembus pandang)
    const s = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5.5, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfa3ff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    s.position.set(x, 2.3, -12);
    hias.add(s);
    sorot.push(s);
  }
  const lampuPanggung = new THREE.PointLight(0xb58cff, 0, 16, 2);
  lampuPanggung.position.set(0, 5, -10);
  hias.add(lampuPanggung);
  const kunang = Array.from({ length: 18 }, (_, i) => {
    const o = taruh(hias, new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x9dffd8 : 0xffe28a }), 0, 0, 0);
    o.castShadow = false;
    return o;
  });

  const gapura = buatGapura(0x5ff2c4, GAPURA_PULANG.x, GAPURA_PULANG.z, Math.PI, true);
  g.add(gapura.group);
  gapura.rintangan.forEach(r => rintangan.push({ x: P.x + r.x, z: P.z + r.z, r: r.r }));

  function tulisSpanduk(jalan: AcaraLapangan | null) {
    const { x, c, tekstur } = spanduk;
    x.clearRect(0, 0, c.width, c.height);
    x.fillStyle = jalan ? '#7a1f3d' : '#d9cfb4';
    x.fillRect(0, 0, c.width, c.height);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    if (jalan) {
      x.fillStyle = '#ffe28a';
      x.font = 'bold 84px Nunito, system-ui, sans-serif';
      const judul = `${EMOJI[jalan.jenis ?? ''] ?? '👻'} ${jalan.judul}`;
      let ukuran = 84;
      while (x.measureText(judul).width > c.width - 60 && ukuran > 36) x.font = `bold ${(ukuran -= 4)}px Nunito, system-ui, sans-serif`;
      x.fillText(judul, c.width / 2, c.height / 2);
    } else {
      x.fillStyle = '#5b2a1f';
      x.font = 'bold 78px Nunito, system-ui, sans-serif';
      x.fillText('DISEWAKAN', c.width / 2, 78);
      x.font = 'bold 40px Nunito, system-ui, sans-serif';
      x.fillText('untuk acara arwah · hubungi Mbah Kunci', c.width / 2, 150);
      // sobekan
      x.fillStyle = 'rgba(0,0,0,.35)';
      x.beginPath(); x.moveTo(880, 0); x.lineTo(1024, 0); x.lineTo(1024, 120); x.lineTo(960, 60); x.closePath(); x.fill();
    }
    tekstur.needsUpdate = true;
  }

  function tulisPapan(a: { jalan: AcaraLapangan | null; nanti: AcaraLapangan | null }) {
    const { x, c, tekstur } = papanTeks;
    x.fillStyle = '#4a3726';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#f3e3b8';
    x.textAlign = 'center';
    x.font = 'bold 50px Nunito, system-ui, sans-serif';
    x.fillText('LAPANGAN', c.width / 2, 66);
    x.fillText('GENTAYANGAN', c.width / 2, 122);
    x.font = 'bold 28px Nunito, system-ui, sans-serif';
    x.fillStyle = a.jalan ? '#ffe28a' : '#cbb994';
    const baris = a.jalan ? ['SEDANG BERLANGSUNG:', a.jalan.judul] : a.nanti ? ['Acara berikutnya:', a.nanti.judul] : ['Belum ada acara.', 'Jangan duduk sendirian di sini.'];
    baris.forEach((b, i) => {
      let teks = b;
      while (x.measureText(teks).width > c.width - 40 && teks.length > 4) teks = teks.slice(0, -2);
      x.fillText(teks === b ? b : `${teks}…`, c.width / 2, 196 + i * 40);
    });
    tekstur.needsUpdate = true;
  }
  tulisSpanduk(null);
  tulisPapan({ jalan: null, nanti: null });

  let adaAcara = false;
  return {
    group: g,
    rintangan,
    datang: { x: P.x + GAPURA_PULANG.x, z: P.z + GAPURA_PULANG.z - 6, hadap: Math.PI },
    gapuraPulang: { x: P.x + GAPURA_PULANG.x, z: P.z + GAPURA_PULANG.z },
    papan: { x: P.x + PAPAN.x, z: P.z + PAPAN.z },
    setAcara(a) {
      adaAcara = !!a.jalan;
      hias.visible = adaAcara;
      tulisSpanduk(a.jalan);
      tulisPapan(a);
    },
    animate(t, dt, malam) {
      void dt;
      tanahMat.color.setHex(0x1d271b).lerp(new THREE.Color(0x6f7a4c), 1 - malam);
      lapangMat.color.setHex(0x3a2e21).lerp(new THREE.Color(0x9a8564), 1 - malam);
      bukitMat.color.setHex(0x151d19).lerp(new THREE.Color(0x5a6e4a), 1 - malam);
      bulan.visible = malam > 0.5;
      gapura.animate(t);
      ayunan.rotation.x = Math.sin(t * 1.1) * 0.35 + Math.sin(t * 0.37) * 0.1; // tidak ada angin
      api.forEach(({ o, f }) => { o.scale.set(1 + Math.sin(t * 9 + f) * 0.12, 1 + Math.sin(t * 7 + f) * 0.25, 1); });
      lampuObor.forEach((l, i) => { l.intensity = (l.userData.malam as number) * malam * (0.85 + Math.sin(t * 11 + i * 3) * 0.15); });
      kabut.forEach((k, i) => {
        const a = k.a + t * 0.03 * (i % 2 ? 1 : -1);
        k.s.position.set(Math.cos(a) * k.r, 0.9 + Math.sin(t * 0.4 + i) * 0.25, Math.sin(a) * k.r);
        (k.s.material as THREE.SpriteMaterial).opacity = (0.12 + malam * 0.16) * (adaAcara ? 0.6 : 1);
      });
      // terpal berkibar pelan
      const p = terpal.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) p.setZ(i, terpalAsal[i * 3 + 2] + Math.sin(t * 1.7 + terpalAsal[i * 3] * 0.9) * 0.12 * (terpalAsal[i * 3 + 1] + 1.7) / 3.4);
      p.needsUpdate = true;
      if (!adaAcara) return;
      lampion.forEach((l, i) => ((l.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.9 + Math.sin(t * 2 + i) * 0.35));
      sorot.forEach((s, i) => { s.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.35; s.rotation.x = Math.cos(t * 0.6 + i) * 0.2; });
      lampuPanggung.intensity = 6 * malam + 1;
      lampuPanggung.color.setHSL((t * 0.05) % 1, 0.7, 0.6);
      kunang.forEach((o, i) => {
        const a = i * 1.7 + t * 0.25, r = 6 + (i % 5) * 2;
        o.position.set(Math.cos(a) * r, 1.2 + Math.sin(t * 0.9 + i) * 0.8 + (i % 3) * 0.6, Math.sin(a) * r - 2);
      });
    },
  };
}
