// Hiasan acara: pohon natal angker (di alun-alun), manusia salju, salju turun (sepanjang Desember), spanduk tahun baru, dan kembang api.
import * as THREE from 'three';
import { tulisan } from './papan';

export const POHON_NATAL = { x: 6.5, z: -2.5 }, MANUSIA_SALJU = { x: -2.4, z: 12.8 }, SPANDUK_TAHUN = { x: -4.6, z: 10 };

const m = (c: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9, ...extra });
const pasang = (p: THREE.Object3D, geo: THREE.BufferGeometry, bahan: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, bahan);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
};

function bintang(r: number) {
  const s = new THREE.Shape();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.45 : r;
    if (i) s.lineTo(Math.cos(a) * d, Math.sin(a) * d); else s.moveTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06);
}

/** Pohon Natal angker: cemara gelap yang agak bengkok, lampu berkedip tidak beraturan (sebagian mati),
 *  bintang miring, hiasan pocong mini yang bergoyang, dan kado yang tutupnya sesekali terangkat sendiri. */
function pohonNatal() {
  const g = new THREE.Group(), daun = m(0x1d3a2c), salju = m(0xe9f0f3);
  pasang(g, new THREE.CylinderGeometry(0.22, 0.3, 0.9, 8), m(0x3e2c20), 0, 0.45, 0);
  const tingkat: [number, number, number, number][] = [[1.7, 1.5, 1.4, 0.05], [1.35, 1.35, 2.3, -0.07], [1, 1.2, 3.1, 0.09], [0.65, 1, 3.8, -0.12]];
  tingkat.forEach(([r, h, y, miring]) => {
    const t = new THREE.Group();
    t.position.y = y;
    t.rotation.z = miring;
    g.add(t);
    pasang(t, new THREE.ConeGeometry(r, h, 9), daun);
    pasang(t, new THREE.ConeGeometry(r * 0.5, h * 0.35, 9), salju, 0, h * 0.33, 0); // salju di pucuk tiap tingkat
  });
  // bintang miring yang redup-terang
  const emas = new THREE.MeshStandardMaterial({ color: 0xd8c47a, emissive: 0xffd36a, emissiveIntensity: 0.8 });
  const bintangnya = pasang(g, bintang(0.34), emas, 0.12, 4.5, 0);
  bintangnya.rotation.z = -0.45;
  // lampu: merah, hijau pucat, dan putih kebiruan; tiap bola berkedip sendiri, sebagian sudah mati
  const WARNA = [0xff3b3b, 0x7dffb0, 0xcfe8ff];
  const bola = new THREE.SphereGeometry(0.075, 8, 6), lampu: { b: THREE.MeshStandardMaterial; fase: number; mati: boolean }[] = [];
  for (let i = 0; i < 34; i++) {
    const k = i / 34, y = 1.2 + k * 2.9, r = 1.55 - k * 1.15, a = i * 2.35, c = WARNA[i % 3];
    const b = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.2 });
    pasang(g, bola, b, Math.cos(a) * r, y, Math.sin(a) * r).castShadow = false;
    lampu.push({ b, fase: i * 1.7, mati: i % 7 === 3 });
  }
  // hiasan pocong mini (bergoyang pelan, seperti ada yang meniup)
  const kafan = m(0xeeeae0), tali = m(0xbdb6a6), mataMat = m(0x111111);
  const pocong: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const k = (i + 0.5) / 8, y = 1.35 + k * 2.4, r = 1.45 - k * 1.05 + 0.12, a = i * 2.6 + 0.8;
    const ayun = new THREE.Group();
    ayun.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    ayun.rotation.y = -a + Math.PI / 2;
    g.add(ayun);
    pasang(ayun, new THREE.CapsuleGeometry(0.07, 0.16, 4, 8), kafan, 0, -0.2, 0);
    pasang(ayun, new THREE.SphereGeometry(0.035, 6, 4), tali, 0, -0.03, 0);
    for (const s of [-1, 1]) pasang(ayun, new THREE.SphereGeometry(0.014, 4, 3), mataMat, s * 0.028, -0.12, 0.065);
    pocong.push(ayun);
  }
  // kado; yang ungu tutupnya terangkat sendiri dan ada sepasang mata merah di dalamnya
  let tutup: THREE.Group | null = null;
  const mataMerah = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1a1a, emissiveIntensity: 0 });
  for (const [x, z, s, c, p, hidup] of [[1.3, 0.9, 0.5, 0x8c2f2f, 0xc9b26b, 0], [-1.2, 1, 0.42, 0x2e5f86, 0xd8d2c2, 0], [0.4, 1.5, 0.4, 0x5e3f8a, 0xc9b26b, 1], [-0.4, -1.4, 0.46, 0x356b4a, 0x8c2f2f, 0]] as const) {
    const kado = new THREE.Group();
    kado.position.set(x, 0, z);
    kado.rotation.y = x * 0.8;
    pasang(kado, new THREE.BoxGeometry(s, s * 0.82, s), m(c), 0, s * 0.41, 0);
    pasang(kado, new THREE.BoxGeometry(s * 0.18, s * 0.83, s * 1.02), m(p), 0, s * 0.41, 0);
    const t = new THREE.Group();
    t.position.set(0, s * 0.82, -s / 2); // engsel di sisi belakang
    pasang(t, new THREE.BoxGeometry(s * 1.06, s * 0.18, s * 1.06), m(c), 0, s * 0.09, s / 2);
    pasang(t, new THREE.BoxGeometry(s * 0.2, s * 0.2, s * 1.08), m(p), 0, s * 0.09, s / 2);
    kado.add(t);
    if (hidup) {
      tutup = t;
      for (const sx of [-1, 1]) pasang(kado, new THREE.SphereGeometry(0.035, 6, 4), mataMerah, sx * 0.07, s * 0.72, 0.04).castShadow = false;
    }
    g.add(kado);
  }
  const cahaya = new THREE.PointLight(0xbfd8ff, 7, 8, 1.6);
  cahaya.position.set(0, 2.6, 1.2);
  cahaya.userData.malam = 7;
  g.add(cahaya);
  return {
    group: g,
    kelip(t: number) {
      for (const l of lampu) { // nyala tidak beraturan; lampu "mati" sesekali tersentak menyala
        const n = Math.sin(t * 2.3 + l.fase) + Math.sin(t * 5.1 + l.fase * 2) * 0.6 + Math.sin(t * 13 + l.fase) * 0.3;
        l.b.emissiveIntensity = l.mati ? (Math.sin(t * 7 + l.fase) > 0.97 ? 1.4 : 0.04) : 0.35 + Math.max(0, n) * 0.9;
      }
      emas.emissiveIntensity = 0.5 + Math.max(0, Math.sin(t * 1.3)) * 0.6 - (Math.sin(t * 9) > 0.9 ? 0.45 : 0);
      pocong.forEach((o, i) => { o.rotation.z = Math.sin(t * 1.6 + i * 1.3) * 0.18; o.rotation.x = Math.sin(t * 1.1 + i) * 0.1; });
      // tiap 9 detik: tutup kado pelan-pelan terangkat, mata merah mengintip, lalu tutupnya dibanting
      const siklus = t % 9, buka = siklus < 1.6 ? 0 : siklus < 3.2 ? (siklus - 1.6) / 1.6 : siklus < 4.6 ? 1 : siklus < 4.75 ? 1 - (siklus - 4.6) / 0.15 : 0;
      if (tutup) tutup.rotation.x = -buka * 0.75 + (siklus > 4.75 && siklus < 5 ? Math.sin((siklus - 4.75) * 60) * 0.04 : 0);
      mataMerah.emissiveIntensity = buka * 2.2;
    },
  };
}

/** Manusia salju buatan Ocong: ikatan pocong di kepala, mata merah menyala, dan kepalanya pelan-pelan menoleh ke kamera. */
function manusiaSalju() {
  const g = new THREE.Group(), putih = m(0xf4f8fa, { roughness: 1 }), hitam = m(0x1c1c22), ranting = m(0x3e2c20);
  const mata = new THREE.MeshStandardMaterial({ color: 0x2a0606, emissive: 0xff2020, emissiveIntensity: 1.3 });
  pasang(g, new THREE.SphereGeometry(0.75, 14, 10), putih, 0, 0.62, 0);
  pasang(g, new THREE.SphereGeometry(0.55, 14, 10), putih, 0, 1.55, 0);
  for (const s of [-1, 1]) {
    const lengan = pasang(g, new THREE.CylinderGeometry(0.03, 0.045, 1.1, 5), ranting, s * 0.85, 1.75, 0);
    lengan.rotation.z = s * -1;
    // jari ranting
    const jari = pasang(g, new THREE.CylinderGeometry(0.015, 0.025, 0.32, 4), ranting, s * 1.32, 2.12, 0);
    jari.rotation.z = s * -0.3;
  }
  for (const y of [1.35, 1.62]) pasang(g, new THREE.SphereGeometry(0.06, 8, 6), hitam, 0, y, 0.53);
  pasang(g, new THREE.TorusGeometry(0.4, 0.09, 8, 18), m(0x7a2424), 0, 1.98, 0).rotation.x = Math.PI / 2;
  pasang(g, new THREE.BoxGeometry(0.16, 0.5, 0.06), m(0x7a2424), 0.22, 1.72, 0.36).rotation.z = 0.2;
  const kepala = new THREE.Group();
  kepala.position.y = 2.27;
  g.add(kepala);
  pasang(kepala, new THREE.SphereGeometry(0.4, 14, 10), putih);
  for (const s of [-1, 1]) pasang(kepala, new THREE.SphereGeometry(0.06, 8, 6), mata, s * 0.14, 0.09, 0.35).castShadow = false;
  pasang(kepala, new THREE.ConeGeometry(0.07, 0.42, 8), m(0xd0782a), 0, -0.01, 0.55).rotation.x = Math.PI / 2;
  // senyum batu arang yang miring
  for (let i = 0; i < 5; i++) pasang(kepala, new THREE.SphereGeometry(0.03, 5, 4), hitam, -0.15 + i * 0.075, -0.17 + Math.abs(i - 2) * 0.03 + i * 0.012, 0.36);
  // ikatan pocong
  pasang(kepala, new THREE.SphereGeometry(0.1, 8, 6), putih, 0, 0.43, 0);
  for (const s of [-1, 1]) pasang(kepala, new THREE.ConeGeometry(0.09, 0.3, 6), putih, s * 0.15, 0.53, 0).rotation.z = s * -0.9;
  g.rotation.y = 0.5;
  let hadap = 0;
  const arah = new THREE.Vector3();
  return {
    group: g,
    /** kepala menoleh ke kamera dengan lambat (dan berhenti sebelum memutar penuh) */
    animate(dt: number, kamera: THREE.Camera) {
      g.getWorldPosition(arah);
      const ke = Math.atan2(kamera.position.x - arah.x, kamera.position.z - arah.z) - g.rotation.y;
      const tuju = THREE.MathUtils.clamp(Math.atan2(Math.sin(ke), Math.cos(ke)), -1.6, 1.6);
      hadap += (tuju - hadap) * Math.min(1, dt * 0.8);
      kepala.rotation.y = hadap;
    },
  };
}

function spandukTahun() {
  const g = new THREE.Group(), kayu = m(0x5a4331);
  for (const s of [-1, 1]) pasang(g, new THREE.CylinderGeometry(0.08, 0.1, 3, 6), kayu, s * 1.7, 1.5, 0);
  const kain = pasang(g, new THREE.BoxGeometry(3.4, 1.1, 0.05), m(0x1f2a52), 0, 2.4, 0);
  g.rotation.y = 0.45;
  let tahun = 0;
  return {
    group: g,
    setTahun(th: number) {
      if (th === tahun) return;
      tahun = th;
      kain.clear();
      tulisan(kain, 3.3, 1.05, 0.03, '#1f2a52', [
        { teks: 'SELAMAT TAHUN BARU', y: 0.3, besar: 0.24, warna: '#ffd34d' },
        { teks: String(th), y: 0.62, besar: 0.42, warna: '#f5f1e4' },
        { teks: 'semoga tahun ini tidak digusur', y: 0.88, besar: 0.12, warna: '#9fb4e8' },
      ]);
    },
  };
}

/** Titik bulat lembut untuk salju dan kembang api. */
function titikLembut() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d')!, r = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.45, 'rgba(255,255,255,0.8)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = r;
  x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

function salju(tekstur: THREE.Texture) {
  const N = 1600, LEBAR = 70, TINGGI = 26, pos = new Float32Array(N * 3), goyang = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos.set([(Math.random() - 0.5) * LEBAR, Math.random() * TINGGI, (Math.random() - 0.5) * LEBAR], i * 3);
    goyang[i] = Math.random() * 6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const bahan = new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, map: tekstur, transparent: true, depthWrite: false, opacity: 0.95 });
  const titik = new THREE.Points(geo, bahan);
  titik.frustumCulled = false;
  let kuat = 1;
  return {
    titik,
    /** banyaknya salju turun (dari cuaca): 0 = berhenti, 1 = lebat */
    setKuat(k: number) {
      kuat = k;
      titik.visible = k > 0.02;
      bahan.opacity = 0.95 * Math.min(1, 0.4 + k * 0.6);
      geo.setDrawRange(0, Math.floor(N * Math.min(1, k)));
    },
    /** salju turun di sekitar yang sedang dilihat */
    animate(t: number, dt: number, pusat: THREE.Vector3) {
      if (kuat <= 0.02) return;
      titik.position.set(pusat.x, 0, pusat.z);
      const n = Math.floor(N * Math.min(1, kuat));
      for (let i = 0; i < n; i++) {
        let y = pos[i * 3 + 1] - dt * (1.1 + (i % 5) * 0.12);
        if (y < 0) y += TINGGI;
        pos[i * 3 + 1] = y;
        pos[i * 3] += Math.sin(t * 0.8 + goyang[i]) * dt * 0.35;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

const WARNA_API = [0xff4d5e, 0xffd34d, 0x5ad1ff, 0x9dff7a, 0xff8ad8, 0xffffff, 0x7fffd4];
function kembangApi(tekstur: THREE.Texture) {
  const N = 2400, pos = new Float32Array(N * 3), warna = new Float32Array(N * 3), cepat = new Float32Array(N * 3), dasar = new Float32Array(N * 3);
  const umur = new Float32Array(N), lama = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(warna, 3));
  const titik = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.5, map: tekstur, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  titik.frustumCulled = false;
  const kilat = new THREE.PointLight(0xffffff, 0, 60, 1.2);
  let berikut = 0, ke = 0;
  const roket: { p: THREE.Vector3; v: THREE.Vector3; meledak: number; w: THREE.Color }[] = [];
  const arah = new THREE.Vector3();
  const pakai = (x: number, y: number, z: number, vx: number, vy: number, vz: number, w: THREE.Color, hidup: number) => {
    const i = ke;
    ke = (ke + 1) % N;
    pos.set([x, y, z], i * 3);
    cepat.set([vx, vy, vz], i * 3);
    dasar.set([w.r, w.g, w.b], i * 3);
    umur[i] = 0;
    lama[i] = hidup;
  };
  return {
    titik, kilat,
    /** dipanggil tiap gambar; ramai 0..1. Mengembalikan jumlah ledakan baru (untuk suara). */
    animate(t: number, dt: number, ramai: number, kamera: THREE.Camera): number {
      let ledak = 0;
      if (ramai > 0 && t >= berikut) {
        berikut = t + (0.35 + Math.random() * 1.2) / Math.max(0.12, ramai);
        const w = new THREE.Color(WARNA_API[Math.floor(Math.random() * WARNA_API.length)]);
        // Meledak di bagian atas layar, ke mana pun kamera menghadap
        arah.set(-0.75 + Math.random() * 1.5, 0.25 + Math.random() * 0.5, 0.5).unproject(kamera).sub(kamera.position).normalize();
        const titikLedak = kamera.position.clone().addScaledVector(arah, 26 + Math.random() * 16);
        titikLedak.y = Math.max(7, titikLedak.y);
        const naik = 15 + Math.random() * 2;
        roket.push({ p: new THREE.Vector3(titikLedak.x, 0.5, titikLedak.z), v: new THREE.Vector3(0, naik, 0), meledak: titikLedak.y, w });
      }
      for (let r = roket.length - 1; r >= 0; r--) {
        const k = roket[r];
        k.v.y -= 6 * dt;
        k.p.addScaledVector(k.v, dt);
        pakai(k.p.x, k.p.y, k.p.z, 0, -0.5, 0, new THREE.Color(0xffc98a), 0.35); // ekor
        if (k.p.y < k.meledak && k.v.y > 2) continue;
        roket.splice(r, 1);
        ledak++;
        const n = 80 + Math.floor(Math.random() * 50), kuat = 5 + Math.random() * 3, dua = Math.random() < 0.35 ? new THREE.Color(WARNA_API[Math.floor(Math.random() * WARNA_API.length)]) : k.w;
        for (let i = 0; i < n; i++) {
          const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), v = kuat * (0.8 + Math.random() * 0.2);
          pakai(k.p.x, k.p.y, k.p.z, Math.cos(a) * s * v, u * v, Math.sin(a) * s * v, i % 2 ? k.w : dua, 1.6 + Math.random() * 0.9);
        }
        kilat.position.copy(k.p);
        kilat.color.copy(k.w);
        kilat.intensity = 900;
      }
      kilat.intensity *= Math.exp(-dt * 7);
      const hambat = Math.exp(-dt * 1.4);
      for (let i = 0; i < N; i++) {
        if (umur[i] >= lama[i]) { warna[i * 3] = warna[i * 3 + 1] = warna[i * 3 + 2] = 0; continue; }
        umur[i] += dt;
        cepat[i * 3] *= hambat; cepat[i * 3 + 1] = cepat[i * 3 + 1] * hambat - 2.4 * dt; cepat[i * 3 + 2] *= hambat;
        pos[i * 3] += cepat[i * 3] * dt; pos[i * 3 + 1] += cepat[i * 3 + 1] * dt; pos[i * 3 + 2] += cepat[i * 3 + 2] * dt;
        const f = 1 - umur[i] / lama[i], kedip = f < 0.3 ? (Math.sin(umur[i] * 40 + i) > 0 ? 1 : 0.3) : 1;
        for (let j = 0; j < 3; j++) warna[i * 3 + j] = dasar[i * 3 + j] * f * kedip;
      }
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
      return ledak;
    },
  };
}

export function buatDekorasi() {
  const tekstur = titikLembut();
  const natal = new THREE.Group(), pohon = pohonNatal(), salju3 = salju(tekstur), orang = manusiaSalju();
  pohon.group.position.set(POHON_NATAL.x, 0, POHON_NATAL.z);
  orang.group.position.set(MANUSIA_SALJU.x, 0, MANUSIA_SALJU.z);
  natal.add(pohon.group, orang.group, salju3.titik);
  const tahun = spandukTahun();
  tahun.group.position.set(SPANDUK_TAHUN.x, 0, SPANDUK_TAHUN.z);
  const api = kembangApi(tekstur);
  natal.visible = tahun.group.visible = api.titik.visible = false;
  return {
    natal, tahun: tahun.group, api: api.titik, kilat: api.kilat, pohon: pohon.group, orang: orang.group,
    setTahun: tahun.setTahun,
    setSalju: salju3.setKuat,
    rintangan: {
      natal: [{ x: POHON_NATAL.x, z: POHON_NATAL.z, r: 1.6 }, { x: MANUSIA_SALJU.x, z: MANUSIA_SALJU.z, r: 0.8 }],
      tahun: [{ x: SPANDUK_TAHUN.x - 1.5, z: SPANDUK_TAHUN.z + 0.7, r: 0.4 }, { x: SPANDUK_TAHUN.x + 1.5, z: SPANDUK_TAHUN.z - 0.7, r: 0.4 }],
    },
    animate(t: number, dt: number, pusat: THREE.Vector3, ramai: number, kamera: THREE.Camera) {
      let ledak = 0;
      if (natal.visible) { pohon.kelip(t); orang.animate(dt, kamera); salju3.animate(t, dt, pusat); }
      if (api.titik.visible) ledak = api.animate(t, dt, ramai, kamera);
      return ledak;
    },
  };
}
