// Bola energi: tiap 15 menit 8 bola bercahaya muncul di sekitar desa, di tempat yang sama untuk semua orang.
// Arwah yang melayang menyentuh bola (tombol Jalan) mengambilnya. Isinya diundi server: biasanya menambah Poin Seram,
// kadang bola emas (+20..+30), kadang bola kutukan yang MENGURANGI poin. Paling banyak 15 bola per hari.
import * as THREE from 'three';
import type { DesaScene } from './scene';
import { terpakai } from './alam';
import { ENERGI, giliranKini, ambilEnergi, energiSaya, DesaError, type HasilEnergi } from './db';

/** Angka acak yang sama untuk semua orang dari nomor giliran (mulberry32). */
function acak(benih: number) {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Letak 8 bola untuk satu giliran: di dalam desa, tidak di pohon, rumah, danau, jalan, atau kuburan. */
export function letakBola(giliran: number, rintangan: { x: number; z: number; r: number }[]) {
  const r = acak(giliran * 2654435761), hasil: { x: number; z: number }[] = [];
  for (let coba = 0; hasil.length < ENERGI.bola && coba < 400; coba++) {
    const a = r() * Math.PI * 2, d = 4 + Math.sqrt(r()) * 30;
    const x = 2 + Math.sin(a) * d, z = 3 + Math.cos(a) * d * 0.85;
    if (terpakai(x, z, 0.6) || rintangan.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 0.8)) continue;
    if (hasil.some(h => Math.hypot(h.x - x, h.z - z) < 7)) continue;
    hasil.push({ x, z });
  }
  return hasil;
}

export interface Energi {
  /** dipanggil setelah bola diambil (poin kartu berubah) */
  onAmbil: (cb: (h: HasilEnergi) => void) => void;
  /** ada kartu atau tidak (tamu tidak bisa mengambil bola) */
  setKartu: (punya: boolean) => void;
  /** sisa jatah hari ini, null kalau belum tahu */
  sisa: () => number | null;
  /** mode demo (tangkapan layar video): satu bola dipindah ke samping arwah pengunjung */
  pamer: () => { x: number; z: number };
}

export function pasangEnergi(scene: DesaScene, ucap: (teks: string) => void): Energi {
  const akar = new THREE.Group();
  const intiGeo = new THREE.SphereGeometry(0.32, 20, 14), haloGeo = new THREE.SphereGeometry(0.62, 20, 14), cincinGeo = new THREE.TorusGeometry(0.5, 0.025, 6, 40);
  const intiMat = new THREE.MeshBasicMaterial({ color: 0xc9fff0 });
  const haloMat = new THREE.MeshBasicMaterial({ color: 0x5ff2c4, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending });
  const bola = Array.from({ length: ENERGI.bola }, (_, i) => {
    const g = new THREE.Group(), inti = new THREE.Mesh(intiGeo, intiMat), halo = new THREE.Mesh(haloGeo, haloMat), cincin = new THREE.Mesh(cincinGeo, new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.7, depthWrite: false }));
    g.add(inti, halo, cincin);
    const cahaya = new THREE.PointLight(0x5ff2c4, 0, 5, 2);
    if (i < 3) g.add(cahaya); // lampu sungguhan hanya untuk 3 bola, sisanya cukup bercahaya sendiri (hemat HP)
    g.visible = false;
    akar.add(g);
    return { g, inti, halo, cincin, cahaya, diambil: false, pecah: -1, minta: false };
  });

  let giliran = -1, punyaKartu = false, sisaJatah: number | null = null, cbAmbil: (h: HasilEnergi) => void = () => {};
  let diambilServer = new Set<string>(), tegurTamu = 0, tegurHabis = 0;

  const muatDiambil = () => energiSaya().then(e => {
    if (!e) return;
    diambilServer = new Set(e.diambil.map(d => `${d.giliran}:${d.bola}`));
    sisaJatah = e.sisa;
    bola.forEach((b, i) => { if (diambilServer.has(`${giliran}:${i}`)) { b.diambil = true; b.g.visible = false; } });
  }).catch(() => {});

  function giliranBaru(g: number) {
    giliran = g;
    const letak = letakBola(g, scene.rintangan().rintangan);
    bola.forEach((b, i) => {
      const p = letak[i];
      b.diambil = !p || diambilServer.has(`${g}:${i}`);
      b.pecah = -1; b.minta = false;
      (b.cincin.material as THREE.MeshBasicMaterial).color.setHex(0xfff1a8);
      b.g.visible = !b.diambil;
      b.g.scale.setScalar(1);
      if (p) b.g.position.set(p.x, 1.1, p.z);
    });
    if (punyaKartu) void muatDiambil();
  }

  async function ambil(i: number) {
    const b = bola[i];
    b.minta = true;
    try {
      const h = await ambilEnergi(giliran, i);
      sisaJatah = h.sisa;
      b.diambil = true; b.pecah = 0;
      (b.cincin.material as THREE.MeshBasicMaterial).color.setHex(h.jumlah < 0 ? 0xff5a6a : h.jumlah >= 20 ? 0xffd34a : 0xfff1a8);
      ucap(h.jumlah > 0 ? (h.jumlah >= 20 ? `BOLA EMAS! +${h.jumlah} poin 🌟` : `+${h.jumlah} poin ✨`) : h.jumlah < 0 ? `Bola kutukan! ${h.jumlah} poin 💀` : 'Bolanya kosong... 😶');
      cbAmbil(h);
    } catch (e) {
      const pesan = e instanceof DesaError ? e.message : 'Bolanya licin, coba sentuh lagi.';
      if (/sudah kamu ambil|menguap/.test(pesan)) { b.diambil = true; b.g.visible = false; }
      else if (/habis/.test(pesan)) { sisaJatah = 0; if (performance.now() - tegurHabis > 20000) { tegurHabis = performance.now(); ucap(pesan); } }
      else ucap(pesan);
      setTimeout(() => { b.minta = false; }, 3000);
    }
  }

  scene.tambahan(akar, (t, dt) => {
    const g = giliranKini();
    if (g !== giliran) giliranBaru(g);
    const saya = scene.posisi();
    bola.forEach((b, i) => {
      if (b.pecah >= 0) { // diambil: melesat naik, membesar, lalu hilang
        b.pecah += dt;
        const q = Math.min(1, b.pecah / 0.6);
        b.g.position.y += dt * 4;
        b.g.scale.setScalar(1 + q * 1.4);
        b.g.visible = q < 1;
        if (q >= 1) b.pecah = -1;
        return;
      }
      if (!b.g.visible) return;
      const fase = i * 1.7;
      b.g.position.y = 1.1 + Math.sin(t * 2 + fase) * 0.18;
      b.cincin.rotation.set(t * 1.2 + fase, t * 0.8, 0);
      b.halo.scale.setScalar(1 + Math.sin(t * 4 + fase) * 0.12);
      b.cahaya.intensity = 1.6 + Math.sin(t * 4 + fase) * 0.4;
      if (b.minta || b.diambil) return;
      if (Math.hypot(saya.x - b.g.position.x, saya.z - b.g.position.z) > 1.25) return;
      if (!punyaKartu) {
        if (performance.now() - tegurTamu > 15000) { tegurTamu = performance.now(); ucap('Bikin Kartu Arwah dulu biar bisa ngumpulin bola energi ✨'); }
        return;
      }
      if (sisaJatah === 0) { if (performance.now() - tegurHabis > 20000) { tegurHabis = performance.now(); ucap('Jatah 15 bola hari ini habis. Besok lagi ya!'); } return; }
      void ambil(i);
    });
  });

  return {
    onAmbil(cb) { cbAmbil = cb; },
    setKartu(punya) { punyaKartu = punya; if (punya && giliran >= 0) void muatDiambil(); },
    sisa: () => sisaJatah,
    pamer() {
      const p = scene.posisi();
      if (giliran < 0) giliranBaru(giliranKini());
      const b = bola[0];
      b.diambil = true; // tidak ikut diambil sungguhan
      b.g.visible = true;
      b.g.position.set(p.x + 1.4, 1.1, p.z + 0.6);
      return { x: p.x + 0.7, z: p.z + 0.3 };
    },
  };
}
