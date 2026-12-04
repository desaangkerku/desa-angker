// Hiasan acara: pohon natal, manusia salju, salju turun, spanduk tahun baru, dan kembang api.
import * as THREE from 'three';
import { tulisan } from './papan';

export const POHON_NATAL = { x: -4.6, z: 9.6 }, MANUSIA_SALJU = { x: -2.4, z: 12.8 }, SPANDUK_TAHUN = { x: -4.6, z: 10 };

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

function pohonNatal() {
  const g = new THREE.Group(), daun = m(0x2f7a4a), salju = m(0xf1f6f8);
  pasang(g, new THREE.CylinderGeometry(0.22, 0.3, 0.9, 8), m(0x5a3d29), 0, 0.45, 0);
  [[1.7, 1.5, 1.4], [1.35, 1.35, 2.3], [1, 1.2, 3.1], [0.65, 1, 3.8]].forEach(([r, h, y]) => {
    pasang(g, new THREE.ConeGeometry(r, h, 9), daun, 0, y, 0);
    pasang(g, new THREE.ConeGeometry(r * 0.5, h * 0.35, 9), salju, 0, y + h * 0.33, 0); // salju di pucuk tiap tingkat
  });
  const emas = new THREE.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffc21a, emissiveIntensity: 1.2 });
  pasang(g, bintang(0.36), emas, 0, 4.55, 0);
  // Lampu berkelip: tiga warna, menyala bergantian
  const lampu = [0xff5a5a, 0xffd34d, 0x6fd3ff].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.5 }));
  const bola = new THREE.SphereGeometry(0.075, 8, 6);
  for (let i = 0; i < 34; i++) {
    const k = i / 34, y = 1.2 + k * 2.9, r = 1.55 - k * 1.15, a = i * 2.35;
    pasang(g, bola, lampu[i % 3], Math.cos(a) * r, y, Math.sin(a) * r).castShadow = false;
  }
  // Kado
  for (const [x, z, s, c, p] of [[1.3, 0.9, 0.5, 0xd94848, 0xf2d26b], [-1.2, 1, 0.42, 0x3e8fd1, 0xf5f1e4], [0.4, 1.5, 0.36, 0x8a5bd1, 0xf2d26b], [-0.4, -1.4, 0.46, 0x4aa86a, 0xd94848]] as const) {
    const kado = new THREE.Group();
    kado.position.set(x, 0, z);
    kado.rotation.y = x * 0.8;
    pasang(kado, new THREE.BoxGeometry(s, s, s), m(c), 0, s / 2, 0);
    pasang(kado, new THREE.BoxGeometry(s * 1.02, s * 1.02, s * 0.18), m(p), 0, s / 2, 0);
    pasang(kado, new THREE.BoxGeometry(s * 0.18, s * 1.02, s * 1.02), m(p), 0, s / 2, 0);
    g.add(kado);
  }
  const cahaya = new THREE.PointLight(0xffd9a0, 10, 9, 1.6);
  cahaya.position.set(0, 2.6, 1.2);
  cahaya.userData.malam = 10;
  g.add(cahaya);
  return { group: g, kelip(t: number) { lampu.forEach((b, i) => (b.emissiveIntensity = 0.5 + Math.max(0, Math.sin(t * 2.2 + i * 2.1)) * 1.6)); } };
}

/** Manusia salju buatan Ocong: lengkap dengan ikatan pocong di kepala. */
function manusiaSalju() {
  const g = new THREE.Group(), putih = m(0xf4f8fa, { roughness: 1 }), hitam = m(0x1c1c22), ranting = m(0x5a3d29);
  pasang(g, new THREE.SphereGeometry(0.75, 14, 10), putih, 0, 0.62, 0);
  pasang(g, new THREE.SphereGeometry(0.55, 14, 10), putih, 0, 1.55, 0);
  pasang(g, new THREE.SphereGeometry(0.4, 14, 10), putih, 0, 2.27, 0);
  for (const s of [-1, 1]) {
    pasang(g, new THREE.SphereGeometry(0.055, 8, 6), hitam, s * 0.14, 2.36, 0.35);
    const lengan = pasang(g, new THREE.CylinderGeometry(0.03, 0.045, 1.1, 5), ranting, s * 0.85, 1.75, 0);
    lengan.rotation.z = s * -1;
  }
  for (const y of [1.35, 1.62, 1.88]) pasang(g, new THREE.SphereGeometry(0.06, 8, 6), hitam, 0, y, 0.53);
  pasang(g, new THREE.ConeGeometry(0.07, 0.42, 8), m(0xf08a2c), 0, 2.26, 0.55).rotation.x = Math.PI / 2;
  pasang(g, new THREE.TorusGeometry(0.4, 0.09, 8, 18), m(0xc63e3e), 0, 1.98, 0).rotation.x = Math.PI / 2;
  pasang(g, new THREE.BoxGeometry(0.16, 0.5, 0.06), m(0xc63e3e), 0.22, 1.72, 0.36).rotation.z = 0.2;
  // ikatan pocong
  pasang(g, new THREE.SphereGeometry(0.1, 8, 6), putih, 0, 2.7, 0);
  for (const s of [-1, 1]) pasang(g, new THREE.ConeGeometry(0.09, 0.3, 6), putih, s * 0.15, 2.8, 0).rotation.z = s * -0.9;
  g.rotation.y = 0.5;
  return g;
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
  return {
    titik,
    /** salju selalu turun di sekitar yang sedang dilihat */
    animate(t: number, dt: number, pusat: THREE.Vector3) {
      titik.position.set(pusat.x, 0, pusat.z);
      for (let i = 0; i < N; i++) {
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
  orang.position.set(MANUSIA_SALJU.x, 0, MANUSIA_SALJU.z);
  natal.add(pohon.group, orang, salju3.titik);
  const tahun = spandukTahun();
  tahun.group.position.set(SPANDUK_TAHUN.x, 0, SPANDUK_TAHUN.z);
  const api = kembangApi(tekstur);
  natal.visible = tahun.group.visible = api.titik.visible = false;
  return {
    natal, tahun: tahun.group, api: api.titik, kilat: api.kilat, pohon: pohon.group, orang,
    setTahun: tahun.setTahun,
    rintangan: {
      natal: [{ x: POHON_NATAL.x, z: POHON_NATAL.z, r: 1.6 }, { x: MANUSIA_SALJU.x, z: MANUSIA_SALJU.z, r: 0.8 }],
      tahun: [{ x: SPANDUK_TAHUN.x - 1.5, z: SPANDUK_TAHUN.z + 0.7, r: 0.4 }, { x: SPANDUK_TAHUN.x + 1.5, z: SPANDUK_TAHUN.z - 0.7, r: 0.4 }],
    },
    animate(t: number, dt: number, pusat: THREE.Vector3, ramai: number, kamera: THREE.Camera) {
      let ledak = 0;
      if (natal.visible) { pohon.kelip(t); salju3.animate(t, dt, pusat); }
      if (api.titik.visible) ledak = api.animate(t, dt, ramai, kamera);
      return ledak;
    },
  };
}
