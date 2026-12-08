// Pedagang keliling yang sesekali lewat: Mas Bakso (siang) dan Pak Sate (malam).
// Lewat di jalan raya depan desa, berhenti sebentar di depan gerbang sambil menjajakan, lalu lanjut.
import * as THREE from 'three';
import { bola, glow, lengan, m, mesh, wajah } from './hantu3d';
import { tulisan } from './papan';

export type JenisPedagang = 'bakso' | 'sate';

interface Pedagang {
  group: THREE.Group;
  /** t = detik, jalan = sedang mendorong gerobak */
  animate: (t: number, jalan: boolean) => void;
}

/** garis tengah jalan raya (sama dengan alam.ts) */
const tengahJalan = (x: number) => 17.8 - Math.sin(x * 0.07) * 1.2;

function papanNama(induk: THREE.Object3D, teks: string, kecil: string, dasar: string, warna: string, x: number, y: number, z: number, lebar = 0.9, tinggi = 0.42) {
  const papan = new THREE.Mesh(new THREE.BoxGeometry(lebar, tinggi, 0.02), m(0xffffff));
  papan.position.set(x, y, z);
  papan.rotation.y = Math.PI / 2;
  tulisan(papan, lebar, tinggi, 0.012, dasar, [
    { teks, y: 0.42, besar: 0.5, warna },
    { teks: kecil, y: 0.82, besar: 0.17, warna },
  ]);
  induk.add(papan);
}

/** Badan pedagang (gaya sama dengan Pak Bono: kepala besar, badan bulat), kedua tangan memegang gagang gerobak. */
function badanPedagang(g: THREE.Group, jenis: JenisPedagang) {
  const b = new THREE.Group();
  g.add(b);
  const kulit = m(0xc98d62, { emissive: 0x3a2214, emissiveIntensity: 0.25 });
  const baju = jenis === 'bakso' ? m(0x3f8fd0) : m(0x7a4a2a);
  const bawah = jenis === 'bakso' ? m(0x2c3340) : m(0x7d2b33);
  const kaki = [-1, 1].map(s => {
    const l = new THREE.Group();
    l.position.set(s * 0.17, 0.48, 0);
    lengan(l, [0, 0, 0], [0, -0.28, 0], 0.12, bawah);
    mesh(l, bola(0.14), m(0x3b2a1e), [0, -0.38, 0.05], [0.9, 0.55, 1.3]);
    b.add(l);
    return l;
  });
  if (jenis === 'sate') {
    // sarung kotak-kotak sampai lutut
    mesh(b, new THREE.CylinderGeometry(0.36, 0.42, 0.42, 18), bawah, [0, 0.58, 0]);
    for (const y of [0.45, 0.6, 0.74]) mesh(b, new THREE.TorusGeometry(0.4 - (y - 0.45) * 0.15, 0.012, 6, 30), m(0xd8b45a), [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  }
  mesh(b, new THREE.LatheGeometry([[0, 0.42], [0.33, 0.44], [0.42, 0.62], [0.41, 0.82], [0.31, 1.04], [0, 1.12]].map(([r, y]) => new THREE.Vector2(r, y)), 24), baju);
  if (jenis === 'bakso') {
    // handuk kecil di bahu dan garis kaos
    mesh(b, new THREE.BoxGeometry(0.2, 0.42, 0.05), m(0xf4f1e6), [0.26, 0.86, 0.12], [1, 1, 1], [0.1, 0, -0.5]);
    mesh(b, new THREE.TorusGeometry(0.415, 0.035, 8, 30), m(0xf4f1e6), [0, 0.72, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  } else {
    for (const y of [0.62, 0.8, 0.96]) mesh(b, new THREE.TorusGeometry(0.42 - Math.abs(y - 0.75) * 0.3, 0.02, 6, 30), m(0xd8a24a), [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]); // motif batik sederhana
  }
  const k = new THREE.Group();
  k.position.y = 1.52;
  b.add(k);
  mesh(k, bola(0.47), kulit, [0, 0, 0], [1.04, 0.96, 0.96]);
  mesh(k, bola(0.08), m(0xb57a52), [0, -0.05, 0.47], [1.2, 0.9, 0.8]);
  for (const s of [-1, 1]) mesh(k, bola(0.11), kulit, [s * 0.49, -0.03, 0], [0.55, 1, 0.75]);
  const kedip = wajah(k, { y: 0.04, z: 0.42, jarak: 0.18, r: 0.075, senyum: 0.16, warnaMulut: 0x6a2a24 });
  if (jenis === 'bakso') {
    // ikat kepala handuk
    mesh(k, new THREE.TorusGeometry(0.45, 0.06, 8, 30), m(0xf4f1e6), [0, 0.2, 0], [1, 1, 1], [Math.PI / 2 - 0.12, 0, 0]);
    mesh(k, bola(0.08), m(0xf4f1e6), [0, 0.26, -0.45], [1, 0.7, 0.6]);
    for (const x of [-0.12, 0, 0.12]) mesh(k, new THREE.CapsuleGeometry(0.03, 0.1, 4, 6), m(0x2a201c), [x, 0.43, -0.05], [1, 1, 1], [0, 0, -x * 3]);
  } else {
    // peci hitam dan kumis tebal
    mesh(k, new THREE.CylinderGeometry(0.36, 0.4, 0.26, 24), m(0x1d1b22, { roughness: 0.6 }), [0, 0.38, -0.02], [1, 1, 1.05], [-0.1, 0, 0]);
    for (const s of [-1, 1]) lengan(k, [s * 0.02, -0.12, 0.47], [s * 0.15, -0.16, 0.43], 0.035, m(0x2a201c));
  }
  // tangan memegang gagang gerobak di depan
  const tangan = [-1, 1].map(s => {
    const a = new THREE.Group();
    a.position.set(s * 0.36, 0.96, 0.02);
    lengan(a, [0, 0, 0], [s * 0.02, -0.16, 0.42], 0.09, baju);
    mesh(a, bola(0.095), kulit, [s * 0.02, -0.18, 0.54]);
    b.add(a);
    return a;
  });
  return { b, k, kaki, tangan, kedip };
}

export function buatPedagang(jenis: JenisPedagang): Pedagang {
  const g = new THREE.Group();
  const { b, k, kaki, tangan, kedip } = badanPedagang(g, jenis);
  const gerobak = new THREE.Group();
  gerobak.position.set(0, 0, 1.25);
  g.add(gerobak);
  // roda besar di kiri-kanan dan kaki penyangga di depan
  const roda = [-1, 1].map(s => {
    const r = new THREE.Group();
    r.position.set(s * 0.62, 0.36, 0.05);
    mesh(r, new THREE.TorusGeometry(0.32, 0.045, 8, 26), m(0x2b2b30), [0, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
    for (let i = 0; i < 4; i++) mesh(r, new THREE.BoxGeometry(0.03, 0.6, 0.03), m(0x9aa0a6), [0, 0, 0], [1, 1, 1], [(i * Math.PI) / 4, 0, 0]);
    gerobak.add(r);
    return r;
  });
  mesh(gerobak, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), m(0x5a5a60), [0, 0.25, 0.42]);
  // gagang yang dipegang pedagang
  for (const s of [-1, 1]) lengan(gerobak, [s * 0.36, 0.78, -0.72], [s * 0.5, 0.82, -0.3], 0.025, m(0x8a5a34));
  lengan(gerobak, [-0.36, 0.78, -0.72], [0.36, 0.78, -0.72], 0.03, m(0x8a5a34));

  const uap: THREE.Mesh[] = [];
  const bahanUap = new THREE.MeshStandardMaterial({ color: jenis === 'bakso' ? 0xffffff : 0x9a9a9a, transparent: true, opacity: 0.5, roughness: 1, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const u = mesh(gerobak, bola(0.09), bahanUap, [0, 0, 0]);
    u.castShadow = false;
    uap.push(u);
  }
  let asalUap = new THREE.Vector3();

  if (jenis === 'bakso') {
    // gerobak bakso biru-putih dengan etalase kaca, mangkuk, dan panci kuah
    const biru = m(0x2f6fc0, { roughness: 0.55 }), putih = m(0xf3f1ea, { roughness: 0.6 });
    mesh(gerobak, new THREE.BoxGeometry(1.15, 0.62, 0.78), biru, [0, 0.82, 0.05]);
    mesh(gerobak, new THREE.BoxGeometry(1.2, 0.06, 0.84), putih, [0, 1.15, 0.05]);
    mesh(gerobak, new THREE.BoxGeometry(1.2, 0.06, 0.84), putih, [0, 0.5, 0.05]);
    const kaca = new THREE.MeshStandardMaterial({ color: 0xcfe8f0, transparent: true, opacity: 0.32, roughness: 0.1, metalness: 0.1, depthWrite: false });
    mesh(gerobak, new THREE.BoxGeometry(0.62, 0.42, 0.7), kaca, [0.22, 1.39, 0.05]).castShadow = false;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      mesh(gerobak, new THREE.SphereGeometry(0.09, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), putih, [0.06 + i * 0.16, 1.27, -0.1 + j * 0.3], [1, 0.7, 1], [Math.PI, 0, 0]);
      mesh(gerobak, bola(0.04), m(0x9a7a5a), [0.06 + i * 0.16, 1.24 + j * 0.0, -0.1 + j * 0.3]); // bakso di atas tumpukan mangkuk
    }
    mesh(gerobak, new THREE.CylinderGeometry(0.2, 0.18, 0.34, 20), m(0xc8ccd2, { metalness: 0.6, roughness: 0.3 }), [-0.32, 1.35, 0.05]);
    mesh(gerobak, new THREE.CylinderGeometry(0.21, 0.21, 0.03, 20), m(0xdfe3e8, { metalness: 0.6, roughness: 0.3 }), [-0.32, 1.53, 0.05]);
    asalUap = new THREE.Vector3(-0.32, 1.6, 0.05);
    // atap kecil
    for (const x of [-0.55, 0.55]) mesh(gerobak, new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6), putih, [x, 1.46, 0.4]);
    mesh(gerobak, new THREE.BoxGeometry(1.3, 0.05, 0.95), m(0xd8403a), [0, 1.78, 0.1], [1, 1, 1], [0.08, 0, 0]);
    for (const s of [-1, 1]) papanNama(gerobak, 'BAKSO', 'Mas Kardi · Rp10.000', '#f3f1ea', '#d0302a', s * 0.585, 0.83, 0.05, 0.74, 0.46);
  } else {
    // gerobak sate kayu dengan pemanggang arang menyala, tusuk sate, dan lampu minyak
    const kayu = m(0x8a5a34), gelap = m(0x5a3a22);
    mesh(gerobak, new THREE.BoxGeometry(1.1, 0.5, 0.74), kayu, [0, 0.82, 0.05]);
    for (const y of [0.66, 0.82, 0.98]) mesh(gerobak, new THREE.BoxGeometry(1.12, 0.03, 0.76), gelap, [0, y, 0.05]);
    mesh(gerobak, new THREE.BoxGeometry(0.9, 0.16, 0.34), m(0x3a3a40, { metalness: 0.4 }), [0, 1.14, 0.12]);
    mesh(gerobak, new THREE.BoxGeometry(0.84, 0.03, 0.28), glow(0xff6a20, 1.6), [0, 1.22, 0.12]);
    for (let i = 0; i < 9; i++) {
      const x = -0.36 + i * 0.09;
      mesh(gerobak, new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), m(0xe8d8a8), [x, 1.27, 0.12], [1, 1, 1], [Math.PI / 2, 0, 0]);
      for (const z of [0.02, 0.1, 0.18]) mesh(gerobak, new THREE.BoxGeometry(0.05, 0.04, 0.05), m(0x7a3a1a), [x, 1.27, z]);
    }
    asalUap = new THREE.Vector3(0, 1.32, 0.12);
    // tiang lampu minyak
    mesh(gerobak, new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6), gelap, [0.5, 1.5, -0.25]);
    mesh(gerobak, new THREE.CylinderGeometry(0.07, 0.09, 0.16, 12), glow(0xffd27a, 1.4), [0.5, 2.0, -0.25]);
    const lampu = new THREE.PointLight(0xffb060, 0, 6, 2);
    lampu.position.set(0.5, 2.0, -0.25);
    lampu.userData.malam = 2.2;
    gerobak.add(lampu);
    // kipas bambu di tangan kanan
    const kipas = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.02), m(0xd8c08a));
    kipas.position.set(0.04, -0.06, 0.6);
    tangan[1].add(kipas);
    for (const s of [-1, 1]) papanNama(gerobak, 'SATE', 'Ayam · Kambing', '#f6e3b4', '#7a2a1a', s * 0.56, 0.82, 0.05, 0.7, 0.4);
  }

  return { group: g, animate: (t, jalan) => {
    kedip(t + (jenis === 'bakso' ? 0.3 : 1.1));
    const ayun = jalan ? 1 : 0;
    kaki.forEach((l, i) => (l.rotation.x = Math.sin(t * 6 + i * Math.PI) * 0.4 * ayun));
    roda.forEach(r => (r.rotation.x = jalan ? t * 3.2 : r.rotation.x));
    b.position.y = Math.abs(Math.sin(t * 6)) * 0.035 * ayun;
    gerobak.position.y = Math.abs(Math.sin(t * 6 + 0.6)) * 0.015 * ayun;
    // saat berhenti: menoleh ke kiri-kanan menjajakan, Pak Sate mengipas arang
    k.rotation.y = jalan ? Math.sin(t * 0.8) * 0.15 : Math.sin(t * 0.9) * 0.6;
    if (jenis === 'sate') tangan[1].rotation.z = jalan ? 0 : Math.sin(t * 14) * 0.25;
    uap.forEach((u, i) => {
      const f = (t * (jenis === 'bakso' ? 0.45 : 0.6) + i / uap.length) % 1;
      u.position.set(asalUap.x + Math.sin(f * 6 + i) * 0.08, asalUap.y + f * 0.9, asalUap.z + Math.cos(f * 5 + i) * 0.06);
      u.scale.setScalar(0.6 + f * 1.6);
      (u.material as THREE.MeshStandardMaterial).opacity = 0.5;
      u.visible = f < 0.95;
    });
    bahanUap.opacity = 0.45;
  } };
}

/** Lama satu putaran jadwal (detik) dan lama pedagang terlihat di desa dalam tiap putaran. */
const PUTARAN = 150, LAMA = 64;
const BERHENTI = 12;
const TERIAK: Record<JenisPedagang, string[]> = {
  bakso: ['Mas Bakso\n“Baksooo! Bakso urat, bakso telur!”', 'Mas Bakso\n“Mbah, langganan, kuahnya dobel?”', 'Mas Bakso\n“Kok sepi ya… orangnya ke mana semua?”', 'Mas Bakso\n“Ting ting ting! Baksooo!”'],
  sate: ['Pak Sate\n“Sateee… sate ayam, sate kambing!”', 'Pak Sate\n“Lontongnya masih anget, Mbah!”', 'Pak Sate\n“Yang tadi beli sepuluh tusuk… kok nggak ada orangnya?”', 'Pak Sate\n“Teyy… sateee!”'],
};

/**
 * Pedagang keliling: siang Mas Bakso, malam Pak Sate. Terlihat sekitar 1 menit tiap 2,5 menit.
 * Rute: jalan raya dari kiri → berhenti di depan gerbang → lanjut ke kanan. Tidak masuk desa.
 */
export function buatPedagangLewat(labelBaru: (el: HTMLElement, tinggi: number, induk: THREE.Object3D) => void) {
  const group = new THREE.Group();
  const daftar = (['bakso', 'sate'] as const).map(jenis => {
    const p = buatPedagang(jenis);
    p.group.visible = false;
    p.group.scale.setScalar(1.05);
    const el = document.createElement('div');
    el.className = `name-label pedagang ${jenis}`;
    el.textContent = TERIAK[jenis][0];
    labelBaru(el, 2.6, p.group);
    group.add(p.group);
    return { jenis, ...p, el };
  });
  // hanya lewat jalan raya (lajur dekat desa), berhenti sebentar di depan gerbang lalu lanjut
  const lajur = (x: number) => new THREE.Vector3(x, 0, tengahJalan(x) - 1.1);
  const henti = lajur(-2.6);
  const masuk = [lajur(-30), lajur(-18), lajur(-8), henti];
  const keluar = [henti, lajur(8), lajur(18), lajur(30)];
  const panjang = (v: THREE.Vector3[]) => v.slice(1).reduce((s, q, i) => s + q.distanceTo(v[i]), 0);
  const lamaJalan = (LAMA - BERHENTI) / 2;
  const kecMasuk = panjang(masuk) / lamaJalan, kecKeluar = panjang(keluar) / lamaJalan;
  function sepanjang(v: THREE.Vector3[], jarak: number, ke: THREE.Vector3) {
    for (let i = 1; i < v.length; i++) {
      const d = v[i].distanceTo(v[i - 1]);
      if (jarak <= d || i === v.length - 1) return { arah: Math.atan2(v[i].x - v[i - 1].x, v[i].z - v[i - 1].z), pos: ke.copy(v[i - 1]).lerp(v[i], Math.min(1, jarak / d)) };
      jarak -= d;
    }
    return { arah: 0, pos: ke.copy(v[v.length - 1]) };
  }
  let malam = false, sembunyi = false, aktif: JenisPedagang | null = null;
  let paksa: { jenis: JenisPedagang; gerak: 'henti' | 'lewat'; mulai: number | null } | null = null;
  const pos = new THREE.Vector3();
  return {
    group,
    setMalam: (m: number) => { malam = m > 0.5; },
    /** mode rekam video: pedagang tidak muncul supaya tidak mengganggu adegan */
    sembunyikan: (ya: boolean) => { sembunyi = ya; },
    /** pedagang yang sedang terlihat di desa, atau null */
    aktif: () => aktif,
    pos: () => pos,
    /** mode rekam video: pedagang ini tampil (berhenti di depan gerbang menghadap kamera, atau lewat di jalan raya) */
    paksa(jenis: JenisPedagang | null, gerak: 'henti' | 'lewat' = 'henti') {
      paksa = jenis ? { jenis, gerak, mulai: paksa?.jenis === jenis && paksa.gerak === gerak ? paksa.mulai : null } : null;
    },
    animate(t: number) {
      if (paksa) {
        const pk = paksa;
        if (pk.mulai === null) pk.mulai = t;
        aktif = pk.jenis;
        for (const p of daftar) {
          p.group.visible = p.jenis === pk.jenis;
          if (!p.group.visible) continue;
          const lewat = pk.gerak === 'lewat';
          if (lewat) p.group.position.copy(lajur(-9 + (t - pk.mulai) * 1.5));
          else p.group.position.copy(henti);
          p.group.rotation.y = lewat ? Math.PI / 2 : 0.25;
          pos.copy(p.group.position);
          p.animate(t, lewat);
        }
        return;
      }
      const w = t % PUTARAN, jenis: JenisPedagang = malam ? 'sate' : 'bakso';
      aktif = !sembunyi && w < LAMA ? jenis : null;
      for (const p of daftar) {
        p.group.visible = aktif === p.jenis;
        if (!p.group.visible) continue;
        let jalan = true, arah: number;
        if (w < lamaJalan) arah = sepanjang(masuk, w * kecMasuk, p.group.position).arah;
        else if (w < lamaJalan + BERHENTI) {
          jalan = false;
          p.group.position.copy(henti);
          arah = Math.PI / 2; // tetap menghadap arah jalan, menoleh ke desa sambil menjajakan
        } else arah = sepanjang(keluar, (w - lamaJalan - BERHENTI) * kecKeluar, p.group.position).arah;
        const beda = Math.atan2(Math.sin(arah - p.group.rotation.y), Math.cos(arah - p.group.rotation.y));
        p.group.rotation.y += beda * 0.12;
        pos.copy(p.group.position);
        p.el.textContent = TERIAK[p.jenis][Math.floor(t / 7) % TERIAK[p.jenis].length];
        p.animate(t, jalan);
      }
    },
  };
}
