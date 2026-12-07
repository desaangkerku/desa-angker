// Cakrawala desa: langit bergradasi, gunung berlapis berkabut, hutan pinus di tepi dunia,
// matahari dan awan di siang hari, bintang dan bulan di malam hari, gerhana bulan merah di malam Jumat.
// Semua lapisan memakai bahan tanpa cahaya (MeshBasic) dan ikut bergeser bersama kamera seperti latar,
// jadi ujung peta tidak pernah terlihat kosong dan tidak menambah beban lampu.
import * as THREE from 'three';

interface Palet { atas: number; bawah: number; jauh: number; tengah: number; dekat: number; kabut: number; awan: number; salju: number }
const SIANG: Palet = { atas: 0x5fa9df, bawah: 0xbfe2f5, jauh: 0x86ae98, tengah: 0x55806a, dekat: 0x2f5a3e, kabut: 0xe6f2f8, awan: 0xffffff, salju: 0xf1f6f8 };
const SORE: Palet = { atas: 0xd77a62, bawah: 0xf7c48a, jauh: 0x9a7286, tengah: 0x634e66, dekat: 0x352f42, kabut: 0xf5d2b8, awan: 0xffd9bf, salju: 0xf7d9cf };
const MALAM: Palet = { atas: 0x08111f, bawah: 0x17264a, jauh: 0x1f2d48, tengah: 0x16223a, dekat: 0x0b1424, kabut: 0x2b3a5c, awan: 0x26324e, salju: 0x52617e };
const GERHANA: Palet = { atas: 0x12081a, bawah: 0x3a1530, jauh: 0x2c1c36, tengah: 0x1d1429, dekat: 0x0e0a16, kabut: 0x4a2640, awan: 0x3a2236, salju: 0x5c3a4c };

/** titik waktu (jam WIB) → palet; di antaranya dihaluskan (sama dengan langit.ts) */
const TITIK: [number, 'malam' | 'sore' | 'siang'][] = [[0, 'malam'], [4.5, 'malam'], [5.7, 'sore'], [7.5, 'siang'], [15, 'siang'], [17.2, 'sore'], [18.4, 'malam'], [24, 'malam']];

const R_LANGIT = 270;
const acak = (benih: number) => () => ((benih = (benih * 16807) % 2147483647) / 2147483647);
const bahan = (warna: number, o: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ color: warna, fog: false, side: THREE.DoubleSide, ...o });

/** Pita melingkar dari bawah(a) ke atas(a); kolom yang atasnya ≤ bawahnya dilewati. */
function pita(r: number, n: number, bawah: (a: number) => number, atas: (a: number) => number) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    pos.push(x, bawah(a), z, x, Math.max(bawah(a), atas(a)), z);
    if (i < n && (atas(a) > bawah(a) || atas(a + (Math.PI * 2) / n) > bawah(a + (Math.PI * 2) / n))) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** Tekstur kabut: tebal di tengah, memudar ke atas dan ke bawah. */
function teksturKabut() {
  const c = document.createElement('canvas');
  c.width = 2; c.height = 64;
  const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.5, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 2, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Bulatan pinggir lembut (untuk cahaya matahari dan lingkaran gerhana). */
function teksturPendar() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buatCakrawala() {
  const group = new THREE.Group();
  group.renderOrder = -10;

  // ---- Langit: kubah bergradasi (warna per titik, diperbarui saat jam berganti)
  const kubahGeo = new THREE.SphereGeometry(R_LANGIT, 24, 14);
  const warnaKubah = new Float32Array(kubahGeo.attributes.position.count * 3);
  kubahGeo.setAttribute('color', new THREE.BufferAttribute(warnaKubah, 3));
  const kubah = new THREE.Mesh(kubahGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  kubah.renderOrder = -10;
  group.add(kubah);

  // ---- Bintang
  const rb = acak(41), titikBintang: number[] = [];
  for (let i = 0; i < 650; i++) {
    const a = rb() * Math.PI * 2, e = Math.asin(0.06 + rb() * 0.94) , r = R_LANGIT - 8;
    titikBintang.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
  }
  const bintangGeo = new THREE.BufferGeometry();
  bintangGeo.setAttribute('position', new THREE.Float32BufferAttribute(titikBintang, 3));
  const bintangMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false });
  const bintang = new THREE.Points(bintangGeo, bintangMat);
  bintang.renderOrder = -9;
  group.add(bintang);

  // ---- Matahari (dengan pendar) dan bulan (dengan kawah; merah saat gerhana)
  const pendar = teksturPendar();
  const matahari = new THREE.Group();
  const mataharinya = new THREE.Mesh(new THREE.CircleGeometry(9, 32), bahan(0xffe27a, { depthWrite: false }));
  const pendarMatahari = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), bahan(0xffe9a0, { map: pendar, transparent: true, opacity: 0.55, depthWrite: false }));
  pendarMatahari.position.z = -0.5;
  matahari.add(pendarMatahari, mataharinya);
  group.add(matahari);

  const bulan = new THREE.Group();
  const bulanMat = bahan(0xf3ecd2, { depthWrite: false }), kawahMat = bahan(0xddd3b4, { depthWrite: false });
  const bulannya = new THREE.Mesh(new THREE.CircleGeometry(8, 32), bulanMat);
  const kawah = [[-2.4, 1.8, 1.5], [2.6, -2.2, 1.1], [1.2, 2.8, 0.7], [-1.5, -3, 0.8]].map(([x, y, r]) => {
    const k = new THREE.Mesh(new THREE.CircleGeometry(r, 16), kawahMat);
    k.position.set(x, y, 0.1);
    return k;
  });
  const bayanganGerhana = new THREE.Mesh(new THREE.CircleGeometry(7.4, 32), bahan(0x6e241d, { depthWrite: false, transparent: true, opacity: 0.85 }));
  bayanganGerhana.position.set(-1.6, -1.2, 0.2);
  const pendarBulan = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), bahan(0xbcd0ff, { map: pendar, transparent: true, opacity: 0.25, depthWrite: false }));
  pendarBulan.position.z = -0.5;
  bulan.add(pendarBulan, bulannya, ...kawah, bayanganGerhana);
  bulan.position.set(-0.42, 0.19, -0.89).normalize().multiplyScalar(R_LANGIT - 25);
  group.add(bulan);

  // ---- Awan: gumpalan pipih yang melayang pelan memutari desa
  const awanMat = bahan(0xffffff, { transparent: true, opacity: 0.92, depthWrite: false });
  const awan = new THREE.Group();
  const ra = acak(77), bolaAwan = new THREE.SphereGeometry(1, 10, 6);
  for (let i = 0; i < 11; i++) {
    const g = new THREE.Group(), a = (i / 11) * Math.PI * 2 + ra() * 0.4, r = 205 + ra() * 30;
    g.position.set(Math.cos(a) * r, 52 + ra() * 34, Math.sin(a) * r);
    g.lookAt(0, g.position.y, 0);
    const n = 4 + Math.floor(ra() * 3), lebar = 14 + ra() * 12;
    for (let j = 0; j < n; j++) {
      const b = new THREE.Mesh(bolaAwan, awanMat), s = lebar * (0.35 + ra() * 0.3);
      b.position.set((j / (n - 1) - 0.5) * lebar * 1.6, (ra() - 0.3) * s * 0.4, 0);
      b.scale.set(s, s * 0.45, s * 0.25);
      g.add(b);
    }
    awan.add(g);
  }
  awan.renderOrder = -8;
  group.add(awan);

  // ---- Gunung jauh: satu gunung besar bertudung salju di belakang desa, deretan puncak di sekelilingnya
  const PUNCAK = -1.95; // arah utara-barat, yang terlihat dari sudut kamera awal
  const beda = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const tinggiJauh = (a: number) => {
    const gunung = 62 * Math.exp(-((beda(a, PUNCAK) / 0.2) ** 2)); // gunung utama
    return 22 + 10 * Math.sin(a * 5 + 1) + 7 * Math.sin(a * 11 + 2) + 4 * Math.sin(a * 23) + gunung
      + 14 * Math.exp(-((beda(a, 0.9) / 0.25) ** 2)) + 18 * Math.exp(-((beda(a, 2.8) / 0.22) ** 2));
  };
  const matJauh = bahan(SIANG.jauh), matSalju = bahan(SIANG.salju);
  const jauh = new THREE.Mesh(pita(232, 360, () => -25, tinggiJauh), matJauh);
  const garisSalju = (a: number) => tinggiJauh(a) - 9 - 2.5 * Math.sin(a * 60);
  const salju = new THREE.Mesh(pita(231, 360, a => Math.max(58, garisSalju(a)), tinggiJauh), matSalju);
  group.add(jauh, salju);

  // ---- Kabut di antara lapisan
  const tk = teksturKabut();
  const matKabut1 = bahan(SIANG.kabut, { map: tk, transparent: true, opacity: 0.75, depthWrite: false });
  const matKabut2 = bahan(SIANG.kabut, { map: tk, transparent: true, opacity: 0.6, depthWrite: false });
  const kabut1 = new THREE.Mesh(new THREE.CylinderGeometry(214, 214, 30, 72, 1, true), matKabut1);
  kabut1.position.y = 30; // menyelimuti kaki gunung, di atas pucuk pinus
  const kabut2 = new THREE.Mesh(new THREE.CylinderGeometry(158, 158, 16, 72, 1, true), matKabut2);
  kabut2.position.y = 4; // kabut tebal di kaki hutan

  // ---- Bukit tengah
  const tinggiTengah = (a: number) => 13 + 7 * Math.sin(a * 7 + 0.5) + 5 * Math.sin(a * 13 + 3) + 3 * Math.sin(a * 29 + 1);
  const matTengah = bahan(SIANG.tengah);
  const tengah = new THREE.Mesh(pita(200, 360, () => -22, tinggiTengah), matTengah);

  // ---- Hutan pinus di tepi dunia (siluet segitiga bertingkat, satu geometri)
  const rp = acak(9), posPinus: number[] = [];
  const R_HUTAN = 172;
  for (let i = 0; i < 230; i++) {
    const a = (i / 230) * Math.PI * 2 + (rp() - 0.5) * 0.02, r = R_HUTAN + (rp() - 0.5) * 6;
    const h = 11 + rp() * 13, w = h * 0.3, dasar = 1 + rp() * 3;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, kx = -Math.sin(a), kz = Math.cos(a); // kanan menyinggung lingkaran
    for (const [y0, lebar, tinggi] of [[dasar, w, h * 0.62], [dasar + h * 0.32, w * 0.75, h * 0.5], [dasar + h * 0.6, w * 0.5, h * 0.4]]) {
      posPinus.push(x - kx * lebar, y0, z - kz * lebar, x + kx * lebar, y0, z + kz * lebar, x, y0 + tinggi, z);
    }
  }
  const pinusGeo = new THREE.BufferGeometry();
  pinusGeo.setAttribute('position', new THREE.Float32BufferAttribute(posPinus, 3));
  const matDekat = bahan(SIANG.dekat);
  const hutan = new THREE.Mesh(pinusGeo, matDekat);
  const lantaiHutan = new THREE.Mesh(pita(R_HUTAN - 1, 240, () => -18, a => 3 + Math.sin(a * 40) * 0.8), matDekat);
  group.add(tengah, kabut1, hutan, lantaiHutan, kabut2);
  // urutan gambar dari jauh ke dekat, supaya kabut tembus pandang menumpuk dengan benar
  [jauh, salju].forEach(o => (o.renderOrder = -7));
  kabut1.renderOrder = -6; tengah.renderOrder = -5; hutan.renderOrder = lantaiHutan.renderOrder = -4; kabut2.renderOrder = -3;

  let gerhana = false, jamKini = 12, malamKini = 0, mendung = 0;
  const KELABU_SIANG = new THREE.Color(0x8d969c), KELABU_MALAM = new THREE.Color(0x15191f);
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  const palet = (k: keyof Palet, jam: number) => {
    const i = Math.max(1, TITIK.findIndex(t => t[0] > jam));
    const [ja, na] = TITIK[i - 1], [jb, nb] = TITIK[i];
    const P = (n: string) => (n === 'siang' ? SIANG : n === 'sore' ? SORE : gerhana ? GERHANA : MALAM);
    const w = c1.setHex(P(na)[k]).lerp(c2.setHex(P(nb)[k]), (jam - ja) / (jb - ja)).clone();
    // mendung: semua warna langit dan latar ditarik ke kelabu
    return mendung > 0 ? w.lerp(c2.copy(KELABU_SIANG).lerp(KELABU_MALAM, malamKini), mendung * (k === 'atas' || k === 'bawah' || k === 'awan' ? 0.7 : 0.4)) : w;
  };

  function atur(jam: number, malam: number) {
    jamKini = jam; malamKini = malam;
    // langit: atas → cakrawala
    const atas = palet('atas', jam), bawah = palet('bawah', jam), p = kubahGeo.attributes.position, w = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const t = THREE.MathUtils.clamp(p.getY(i) / (R_LANGIT * 0.55), 0, 1);
      w.copy(bawah).lerp(atas, Math.pow(t, 0.7));
      warnaKubah.set([w.r, w.g, w.b], i * 3);
    }
    kubahGeo.attributes.color.needsUpdate = true;
    matJauh.color.copy(palet('jauh', jam));
    matSalju.color.copy(palet('salju', jam));
    matTengah.color.copy(palet('tengah', jam));
    matDekat.color.copy(palet('dekat', jam));
    matKabut1.color.copy(palet('kabut', jam));
    matKabut2.color.copy(palet('kabut', jam));
    awanMat.color.copy(palet('awan', jam));
    awanMat.opacity = Math.min(0.97, 0.92 - malam * 0.55 + mendung * 0.4);
    // matahari: terbit di timur, melengkung di langit utara (di depan kamera), terbenam di barat
    const siangKah = jam > 5.4 && jam < 18.6;
    matahari.visible = siangKah && malam < 0.9 && mendung < 0.55;
    if (matahari.visible) {
      const th = THREE.MathUtils.clamp((jam - 6) / 12, -0.03, 1.03) * Math.PI;
      matahari.position.set(Math.cos(th), Math.max(0.03, Math.sin(th) * 0.4), -Math.sin(th) * 0.55 - 0.25).normalize().multiplyScalar(R_LANGIT - 20);
      const rendah = 1 - Math.min(1, Math.sin(th) * 2.2); // dekat cakrawala: lebih besar dan jingga
      mataharinya.scale.setScalar(1 + rendah * 0.45);
      (mataharinya.material as THREE.MeshBasicMaterial).color.setHex(0xffe27a).lerp(new THREE.Color(0xff9a4a), rendah);
      (pendarMatahari.material as THREE.MeshBasicMaterial).color.setHex(0xffe9a0).lerp(new THREE.Color(0xff8a4a), rendah);
      matahari.lookAt(0, 0, 0);
    }
    // malam: bintang dan bulan (merah saat gerhana)
    bintang.visible = bulan.visible = malam > 0.3 && mendung < 0.55;
    bintangMat.opacity = THREE.MathUtils.clamp((malam - 0.3) / 0.5, 0, 1);
    bulanMat.color.setHex(gerhana ? 0xa8402b : 0xf3ecd2);
    kawahMat.color.setHex(gerhana ? 0x8a3324 : 0xddd3b4);
    bayanganGerhana.visible = gerhana;
    (pendarBulan.material as THREE.MeshBasicMaterial).color.setHex(gerhana ? 0xff5a3a : 0xbcd0ff);
    (pendarBulan.material as THREE.MeshBasicMaterial).opacity = gerhana ? 0.4 : 0.25;
    bulan.lookAt(0, 0, 0);
  }
  atur(12, 0);

  return {
    group,
    /** warna langit di cakrawala (untuk latar cadangan) */
    langit: () => palet('bawah', jamKini),
    setWaktu: atur,
    /** gerhana bulan merah (malam Jumat) */
    setGerhana(ya: boolean) { if (ya !== gerhana) { gerhana = ya; atur(jamKini, malamKini); } },
    /** 0 = cerah .. 1 = mendung tebal */
    setMendung(m: number) { if (Math.abs(m - mendung) > 0.015 || (m === 0 && mendung !== 0)) { mendung = m; atur(jamKini, malamKini); } },
    /** tiap gambar: ikut kamera (latar tak terjangkau), awan bergeser, bintang berkelip */
    animate(t: number, kamera: THREE.Vector3) {
      group.position.set(kamera.x, 0, kamera.z);
      awan.rotation.y = t * 0.004;
      if (bintang.visible) bintangMat.size = 2 + Math.sin(t * 2.3) * 0.3;
    },
  };
}

/** Malam Jumat (Kamis 18.00 sampai Jumat subuh, WIB): saatnya gerhana bulan merah. */
export function malamJumat(kini = new Date()) {
  const wib = new Date(kini.getTime() + 7 * 3600_000);
  const hari = wib.getUTCDay(), jam = wib.getUTCHours() + wib.getUTCMinutes() / 60;
  return (hari === 4 && jam >= 18) || (hari === 5 && jam < 4.5);
}
