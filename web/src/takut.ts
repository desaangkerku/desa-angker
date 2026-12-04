// Reaksi Pak Bono saat ditakuti: kaget lalu kabur, pingsan (Genderuwo), atau mengejar (Tuyul).
// Hanya tampilan di layar pengunjung itu sendiri; tidak mengubah poin atau angka papan.
import * as THREE from 'three';
import type { HantuId } from './hantu';
import { bola, type ModelBono } from './hantu3d';

type Titik = { x: number; z: number };
type Fase = 'kaget' | 'gemetar' | 'lari' | 'intip' | 'pingsan' | 'kejar' | 'ngos' | 'pulang';

const TERIAK: Record<HantuId | 'arwah', string> = {
  arwah: 'BALONNYA NGOMONG!',
  pocong: 'GULINGNYA LOMPAT!',
  kuntilanak: 'POHONNYA KETAWA!',
  tuyul: 'DOMPET SAYA MANA?!',
  genderuwo: 'SEMAKNYA BERBULU...',
  jelangkung: 'ORANG-ORANGANNYA NENGOK!',
  banaspati: 'KOMPORNYA TERBANG!',
};
const PULANG = ['Saya tadi... olahraga siang.', 'Angin. Itu cuma angin.', 'Saya nggak lari. Saya survei cepat.'];
const halus = (x: number) => THREE.MathUtils.smoothstep(x, 0, 1);

export function pasangTakut(o: {
  scene: THREE.Scene;
  bono: ModelBono;
  arwah: THREE.Group;
  tag: THREE.Object3D;
  /** ucapan di atas kepala */
  kata: (teks: string) => void;
  /** pohon tempat sembunyi dan lingkaran yang tidak boleh dilewati saat lari */
  pohon: Titik[];
  /** Mbah Kunci, tempat berlindung cadangan */
  mbah: () => Titik;
  /** apakah titik itu sedang tampak di layar pengunjung */
  tampak: (p: Titik) => boolean;
  rintangan: () => (Titik & { r: number })[];
}) {
  const { bono, arwah } = o, g = bono.group, b = bono.bagian;
  const lantai = new THREE.Group(); // barang yang terjatuh
  lantai.visible = false;
  const helm = b.helm.clone(), papan = b.papan.clone();
  helm.scale.multiplyScalar(g.scale.x);
  papan.scale.multiplyScalar(g.scale.x);
  lantai.add(helm, papan);
  const bintang = new THREE.Group();
  bintang.position.set(0, 0.95, -1.75);
  bintang.visible = false;
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xffd84a }));
    s.position.set(Math.cos((i * Math.PI) / 2) * 0.55, 0, Math.sin((i * Math.PI) / 2) * 0.55);
    bintang.add(s);
  }
  g.add(bintang);
  o.scene.add(lantai);
  const keringat = [-1, 1].map(s => {
    const x = new THREE.Mesh(bola(0.06), new THREE.MeshBasicMaterial({ color: 0x8fd6ff }));
    x.userData.s = s;
    x.visible = false;
    b.kepala.add(x);
    return x;
  });

  let diMbah = false;
  let fase: Fase | null = null, umur = 0, wujud: HantuId | null = null, giliran = 0, total = 0, putarPulang = false;
  const asal = new THREE.Vector3(), sembunyi = new THREE.Vector3(), jatuhHelm = new THREE.Vector3(), jatuhPapan = new THREE.Vector3(), samping = new THREE.Vector3();
  const tinggiTag = o.tag.position.y;

  const ganti = (f: Fase, teks?: string) => { fase = f; umur = 0; if (teks) o.kata(teks); };
  const hadap = (x: number, z: number, dt: number, cepat = 10) => {
    const beda = Math.atan2(x - g.position.x, z - g.position.z) - g.rotation.y;
    g.rotation.y += Math.atan2(Math.sin(beda), Math.cos(beda)) * Math.min(1, dt * cepat);
  };
  /** true bila sudah sampai */
  const menuju = (x: number, z: number, v: number, dt: number) => {
    const dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz), l = Math.min(d, v * dt);
    if (d - l < 0.05) { g.position.x = x; g.position.z = z; return true; }
    g.position.x += (dx / d) * l;
    g.position.z += (dz / d) * l;
    for (const h of o.rintangan()) { // menyusuri tepi rintangan, bukan menembusnya
      const nx = g.position.x - h.x, nz = g.position.z - h.z, n = Math.hypot(nx, nz) || 1, min = h.r + 0.3;
      if (n >= min || Math.hypot(x - h.x, z - h.z) < min) continue;
      const arah = -nz * dx + nx * dz >= 0 ? 1 : -1;
      g.position.x = h.x + (nx / n) * min - (nz / n) * arah * l;
      g.position.z = h.z + (nz / n) * min + (nx / n) * arah * l;
    }
    hadap(x, z, dt);
    return false;
  };
  const langkah = (t: number, laju: number, ayun: number) => {
    b.kaki.forEach((k, i) => (k.rotation.x = Math.sin(t * laju + i * Math.PI) * ayun));
    b.badan.position.y = Math.abs(Math.sin(t * laju)) * 0.08;
  };
  const lenganNaik = (k: number, t: number) => { // kedua tangan terangkat dan melambai panik
    const l = k ? Math.sin(t * 22) * 0.25 : 0;
    b.kiri.rotation.set(-2.5 * k, 0, (-0.3 + l) * k);
    b.kanan.rotation.set(-1.5 * k, 0, (0.3 - l) * k);
  };

  function pilihSembunyi() {
    const jauhX = g.position.x - arwah.position.x, jauhZ = g.position.z - arwah.position.z, n = Math.hypot(jauhX, jauhZ) || 1;
    const a = arwah.position, mbah = o.mbah(), halangan = [...o.rintangan(), { x: a.x, z: a.z, r: 1.2 }];
    let skor = -Infinity;
    diMbah = false;
    sembunyi.set(g.position.x + (jauhX / n) * 9, 0, g.position.z + (jauhZ / n) * 9); // cadangan: lari menjauh saja
    samping.set(0, 0, 0);
    for (const p of [...o.pohon, mbah]) {
      // sembunyi di sisi yang berlawanan dengan arwah
      const ax = p.x - a.x, az = p.z - a.z, al = Math.hypot(ax, az) || 1, jarak = p === mbah ? 1.7 : 1.3;
      const tx = p.x + (ax / al) * jarak, tz = p.z + (az / al) * jarak;
      const dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz);
      if (d < (p === mbah ? 1.5 : 3.5) || d > 18 || al < 3) continue;
      if (halangan.some(h => Math.hypot(h.x - tx, h.z - tz) < h.r + 0.3)) continue;
      const terhalang = halangan.some(h => {
        if (Math.hypot(h.x - p.x, h.z - p.z) < 0.1) return false;
        const f = Math.max(0, Math.min(1, ((h.x - g.position.x) * dx + (h.z - g.position.z) * dz) / (d * d)));
        return f > 0.02 && Math.hypot(h.x - g.position.x - dx * f, h.z - g.position.z - dz * f) < h.r + 0.4;
      });
      const s = ((dx * jauhX + dz * jauhZ) / (d * n)) * 3 - Math.abs(d - 8) * 0.3 + (o.tampak({ x: tx, z: tz }) ? 12 : 0) - (terhalang ? 6 : 0) - (p === mbah ? 4 : 0);
      if (s > skor) {
        skor = s;
        diMbah = p === mbah;
        sembunyi.set(tx, 0, tz);
        samping.set(-az / al, 0, ax / al);
      }
    }
  }

  function selesai() {
    fase = null;
    lantai.visible = bintang.visible = false;
    b.helm.visible = b.papan.visible = true;
    b.kaget(false);
    lenganNaik(0, 0);
    keringat.forEach(x => (x.visible = false));
    b.badan.rotation.set(0, 0, 0);
    b.badan.position.set(0, 0, 0);
    b.kepala.rotation.set(0, 0, 0);
    o.tag.position.y = tinggiTag;
    arwah.scale.setScalar(1);
    arwah.position.y = 0;
  }

  return {
    aktif: () => fase !== null,
    selesai,
    mulai(w: HantuId | null) {
      if (fase) return false;
      wujud = w;
      total = 0;
      putarPulang = false;
      asal.copy(g.position);
      const a = g.rotation.y, kx = Math.cos(a), kz = -Math.sin(a);
      jatuhHelm.set(asal.x - kx * 1.3, 0, asal.z - kz * 1.3);
      jatuhPapan.set(asal.x + kx * 1.1, 0.04, asal.z + kz * 1.1);
      b.kaget(true);
      if (w !== 'tuyul') {
        lantai.visible = true;
        b.helm.visible = b.papan.visible = false;
      }
      ganti('kaget', TERIAK[w ?? 'arwah']);
      return true;
    },
    animate(t: number, dt: number) {
      if (!fase) return;
      umur += dt;
      total += dt;
      // "BAA!": arwah pengunjung melompat dan membesar sebentar
      const baa = total < 0.5 ? Math.sin((total / 0.5) * Math.PI) : 0;
      arwah.scale.setScalar(1 + baa * 0.3);
      arwah.position.y = baa * 0.5;
      if (lantai.visible) { // helm berputar di udara, lalu tergeletak
        const k = Math.min(1, total / 0.9), y = Math.sin(k * Math.PI);
        helm.position.set(asal.x + (jatuhHelm.x - asal.x) * k, 2 * (1 - k) + y * 1.9 - 0.23 * k, asal.z + (jatuhHelm.z - asal.z) * k);
        helm.rotation.set(k * Math.PI * 2, k * 3, k < 1 ? 0 : 0.12);
        const q = Math.min(1, total / 0.6);
        papan.position.set(asal.x + (jatuhPapan.x - asal.x) * q, 1 * (1 - q) + Math.sin(q * Math.PI) * 0.7 + jatuhPapan.y * q, asal.z + (jatuhPapan.z - asal.z) * q);
        papan.rotation.set(-Math.PI / 2 - (1 - q) * 5, 0, q * 0.6);
      }
      const panik = fase === 'kaget' || fase === 'gemetar' || fase === 'lari';
      keringat.forEach(x => {
        x.visible = panik || fase === 'intip' || fase === 'ngos';
        const k = (t * 1.8 + (x.userData.s > 0 ? 0.5 : 0)) % 1;
        x.position.set(x.userData.s * (0.55 + k * 0.35), 0.35 + Math.sin(k * Math.PI) * 0.3, 0.2);
      });

      switch (fase) {
        case 'kaget': {
          hadap(arwah.position.x, arwah.position.z, dt, 16);
          const k = Math.min(1, umur / 0.6);
          b.badan.position.y = Math.sin(k * Math.PI) * 0.9;
          b.kaki.forEach((x, i) => (x.rotation.x = (i ? -0.7 : 0.7) * Math.sin(k * Math.PI)));
          lenganNaik(1, t);
          if (umur > 0.65) ganti('gemetar');
          break;
        }
        case 'gemetar':
          b.badan.position.set(Math.sin(t * 70) * 0.045, 0, 0);
          b.kepala.rotation.z = Math.sin(t * 55) * 0.06;
          lenganNaik(0.75, t);
          if (umur < 1) break;
          b.badan.position.x = b.kepala.rotation.z = 0;
          if (wujud === 'genderuwo') ganti('pingsan', '(pingsan)');
          else if (wujud === 'tuyul') { lenganNaik(0, 0); b.kaget(false); ganti('kejar', 'SINI KAMU, BOCAH!'); }
          else { pilihSembunyi(); ganti('lari', 'AAAAAA!!!'); }
          break;
        case 'lari':
          langkah(t, 19, 1);
          lenganNaik(1, t);
          b.badan.rotation.x = 0.22;
          if (menuju(sembunyi.x, sembunyi.z, 8.5, dt) || umur > 4) {
            sembunyi.copy(g.position);
            b.badan.rotation.x = 0;
            b.kaget(false);
            lenganNaik(0, 0);
            langkah(0, 0, 0);
            ganti('intip', diMbah ? 'Mbah, tolong, Mbah!' : 'Udah pergi belum?');
          }
          break;
        case 'intip': { // condong keluar dari balik pohon, masuk lagi, keluar lagi
          hadap(arwah.position.x, arwah.position.z, dt);
          const k = Math.max(0, Math.sin(umur * 2.6));
          g.position.set(sembunyi.x + samping.x * k * 0.9, 0, sembunyi.z + samping.z * k * 0.9);
          b.badan.rotation.z = k * 0.18;
          b.badan.position.x = Math.sin(t * 50) * 0.012;
          if (umur > 3.6) { b.badan.rotation.z = 0; b.badan.position.x = 0; ganti('pulang', PULANG[giliran++ % PULANG.length]); }
          break;
        }
        case 'pingsan': {
          const jatuh = Math.min(1, umur / 0.7), bangun = halus((umur - 4.4) / 0.9), k = jatuh * jatuh * (1 - bangun);
          lenganNaik(0.75 * (1 - jatuh), t);
          b.badan.rotation.x = (-Math.PI / 2) * k;
          b.badan.position.y = 0.42 * k;
          b.kaki.forEach((x, i) => (x.rotation.x = k > 0.9 ? Math.sin(t * 9 + i) * 0.05 : 0));
          bintang.visible = jatuh === 1 && umur < 4.4;
          bintang.rotation.y = t * 3;
          o.tag.position.y = tinggiTag - 0.6 * k;
          if (umur > 4 && umur - dt <= 4) { b.kaget(false); o.kata('Saya... ketiduran.'); }
          if (umur > 5.4) ganti('pulang');
          break;
        }
        case 'kejar': {
          langkah(t, 14, 0.8);
          b.kiri.rotation.set(-1.5, 0, Math.sin(t * 12) * 0.4); // mengacungkan tangan
          const a = arwah.position, d = Math.hypot(a.x - g.position.x, a.z - g.position.z);
          hadap(a.x, a.z, dt);
          if (d > 1.9) menuju(a.x, a.z, 4.2, dt);
          if (umur > 5) { lenganNaik(0, 0); langkah(0, 0, 0); ganti('ngos', 'Hah... hah... ternyata di saku.'); }
          break;
        }
        case 'ngos':
          b.badan.rotation.x = 0.3 + Math.sin(t * 7) * 0.06;
          if (umur > 2.2) { b.badan.rotation.x = 0; ganti('pulang'); }
          break;
        case 'pulang': {
          langkah(t, 8, 0.5);
          // memungut helm dulu, baru kembali ke tempat semula
          const ambil = lantai.visible && !putarPulang;
          const x = ambil ? jatuhHelm.x : asal.x, z = ambil ? jatuhHelm.z : asal.z;
          if (menuju(x, z, 4.5, dt)) {
            if (!ambil) { selesai(); break; }
            putarPulang = true;
            lantai.visible = false;
            b.helm.visible = b.papan.visible = true;
          } else if (umur > 9) { g.position.copy(asal); selesai(); }
          break;
        }
      }
    },
  };
}
