// Studio Kumpul Arwah: pendopo joglo terbuka di antara Gapura Gaib dan sungai, tempat Mbah Kunci dan para hantu
// syuting video untuk channel YouTube "Kumpul Arwah". Isinya tiga set: api unggun (Dongeng Mbah),
// panggung kuis MITOS / FAKTA, dan papan tulis (Kelas Malam Mbah). Di jam syuting lampu ON AIR menyala,
// Mbah pindah ke depan api unggun, Tuyul memegang kamera, dan Mbak Kunti menunggu di papan tulis.
import * as THREE from 'three';
import { buatHantu, glow, m, mesh, bola } from './hantu3d';
import { tulisan } from './papan';
import { STUDIO } from './tataletak';
import { jamWib } from './waktu';
import type { DesaScene } from './scene';

/** Jadwal syuting: Senin sampai Sabtu malam, jam 20.00–22.00 WIB (Minggu libur). */
export const SYUTING = { hari: [1, 2, 3, 4, 5, 6], mulai: 20, selesai: 22 };
/** Link channel YouTube Kumpul Arwah. Kosong = channel belum tayang (tombolnya bertuliskan "segera"). */
export const YOUTUBE_KUMPUL_ARWAH = 'https://www.youtube.com/@kumpularwah';
/** Tiga segmen acara, untuk halaman info studio. */
export const SEGMEN = [
  { ikon: '🔥', nama: 'Dongeng Mbah', ket: 'Mbah bercerita di depan api unggun: legenda, kisah tempat angker, cerita rakyat.' },
  { ikon: '❓', nama: 'Mitos atau Fakta?', ket: 'Kuis cepat dengan Ocong. Tebak dulu, baru Mbah jelaskan.' },
  { ikon: '🎙', nama: 'Kumpul Arwah Podcast', ket: 'Mbah ngobrol santai dengan tamu hantu tentang fakta unik sehari-hari.' },
  { ikon: '📜', nama: 'Kelas Malam Mbah', ket: 'Fakta sains dan sejarah di balik hal-hal seram, di papan tulis.' },
];

/** Sedang syuting? (jam mengikuti jamWib, jadi ?jam= di mode DEV ikut berlaku) */
export function sedangSyuting(kini = new Date()) {
  const hari = new Date(kini.getTime() + 7 * 3600_000).getUTCDay(), j = jamWib(kini);
  return SYUTING.hari.includes(hari) && j >= SYUTING.mulai && j < SYUTING.selesai;
}
/** Kalimat jadwal berikutnya untuk papan nama. */
export function syutingBerikutnya(kini = new Date()) {
  const hari = new Date(kini.getTime() + 7 * 3600_000).getUTCDay(), j = jamWib(kini);
  if (SYUTING.hari.includes(hari) && j < SYUTING.mulai) return `syuting jam ${SYUTING.mulai}.00`;
  return hari === 6 || hari === 0 ? 'libur, syuting lagi Senin malam' : `syuting besok jam ${SYUTING.mulai}.00`;
}

/** Titik lokal studio (depan = +z) ke koordinat dunia. */
export function keDunia(lx: number, lz: number) {
  const c = Math.cos(STUDIO.hadap), s = Math.sin(STUDIO.hadap);
  return { x: STUDIO.x + lx * c + lz * s, z: STUDIO.z - lx * s + lz * c };
}
/** Tempat Mbah saat syuting: di samping api unggun, menghadap kamera. */
export const TEMPAT_MBAH = { ...keDunia(-1.35, 0.9), hadap: STUDIO.hadap };
/** Tempat pemain di DALAM pendopo (koordinat setempat studio): set Dongeng (api unggun) dan set Kelas Malam (papan tulis). */
export const TEMPAT_DALAM = {
  unggun: { pusat: [-2.1, 0.95], mbah: [-1.4, 0.85], lain: [-2.75, 1.0] },
  kelas: { pusat: [2.25, 0.55], mbah: [2.8, 0.5], lain: [1.75, 0.55] },
} as const;

/** tinggi lantai pendopo dari tanah */
export const LANTAI = 0.36;

function buatPendopo() {
  const g = new THREE.Group(), kayu = m(0x5b3d26), kayuMuda = m(0x8a6440), genteng = m(0x8a3f2c, { side: THREE.DoubleSide }), gentengTua = m(0x6a2f22, { side: THREE.DoubleSide });
  mesh(g, new THREE.BoxGeometry(7.4, LANTAI, 5.4), m(0x7a6a58), [0, LANTAI / 2, 0]); // umpak batu
  mesh(g, new THREE.BoxGeometry(7.0, 0.06, 5.0), kayuMuda, [0, LANTAI + 0.03, 0]); // lantai papan
  mesh(g, new THREE.BoxGeometry(2.2, 0.18, 0.6), m(0x7a6a58), [0, 0.09, 2.95]); // tangga depan
  for (const x of [-3.4, -1.2, 1.2, 3.4]) for (const z of [-2.4, 2.4]) {
    const t = mesh(g, new THREE.CylinderGeometry(0.09, 0.11, 3.0, 8), kayu, [x, LANTAI + 1.5, z]);
    const u = mesh(g, new THREE.BoxGeometry(0.3, 0.14, 0.3), m(0x6a5a4a), [x, LANTAI + 0.07, z]); // umpak tiang
    if (z > 0) t.name = u.name = 'tiangDepan'; // disembunyikan perekam saat kamera masuk ke dalam pendopo
  }
  for (const z of [-2.4, 2.4]) mesh(g, new THREE.BoxGeometry(7.1, 0.16, 0.16), kayu, [0, LANTAI + 3.05, z]);
  for (const x of [-3.4, 3.4]) mesh(g, new THREE.BoxGeometry(0.16, 0.16, 5.0), kayu, [x, LANTAI + 3.05, 0]);
  // atap joglo: emper landai yang tidak terlalu menjorok (isi pendopo tetap terlihat dari atas), lalu brunjung tinggi di tengah
  // limas diputar 45° di geometrinya DULU, baru dipipihkan — kalau dibalik, atapnya jadi jajaran genjang (miring)
  const limas = (r: number, t: number, terbuka = false) => new THREE.ConeGeometry(r, t, 4, 1, terbuka).rotateY(Math.PI / 4);
  mesh(g, limas(5.0, 0.9, true), genteng, [0, LANTAI + 3.5, 0], [1, 1, 0.74]);
  mesh(g, limas(2.2, 1.9), gentengTua, [0, LANTAI + 4.5, 0], [1.25, 1, 0.8]);
  mesh(g, bola(0.14), m(0xd9a83a, { metalness: 0.5, roughness: 0.4 }), [0, LANTAI + 5.5, 0]); // mustaka
  // papan nama berdiri di depan pendopo, terbaca dari kamera peta
  const plang = new THREE.Group();
  plang.position.set(3.4, 0, 4.6);
  plang.name = 'plang';
  g.add(plang);
  for (const x of [-1.05, 1.05]) mesh(plang, new THREE.CylinderGeometry(0.06, 0.07, 1.7, 6), kayu, [x, 0.85, 0]);
  const papan = mesh(plang, new THREE.BoxGeometry(2.3, 0.7, 0.08), kayu, [0, 1.35, 0]);
  tulisan(papan, 2.3, 0.7, 0.045, '#3d2a1b', [
    { teks: 'KUMPUL ARWAH', y: 0.42, besar: 0.42, warna: '#f2d38a' },
    { teks: 'studio syuting', y: 0.78, besar: 0.2, warna: '#d8c08c' },
  ]);
  return g;
}

/** Set Dongeng: api unggun dan kursi goyang Mbah. */
function buatApiUnggun(g: THREE.Group) {
  const set = new THREE.Group();
  set.position.set(-2.1, LANTAI + 0.03, 0.15);
  g.add(set);
  mesh(set, new THREE.CylinderGeometry(0.55, 0.6, 0.12, 10), m(0x5a5a52), [0, 0.06, 0]); // tungku batu
  for (let i = 0; i < 4; i++) mesh(set, new THREE.CylinderGeometry(0.06, 0.07, 0.75, 6), m(0x4a3020), [0, 0.18, 0], [1, 1, 1], [Math.PI / 2 - 0.35, (i * Math.PI) / 2, 0]);
  const api = new THREE.Group();
  api.position.y = 0.2;
  set.add(api);
  const lidah = [mesh(api, new THREE.ConeGeometry(0.22, 0.7, 7), glow(0xff7a1a, 1.6), [0, 0.35, 0]), mesh(api, new THREE.ConeGeometry(0.14, 0.5, 7), glow(0xffd24a, 2), [0.08, 0.28, 0.05]), mesh(api, new THREE.ConeGeometry(0.12, 0.42, 7), glow(0xffb02a, 1.8), [-0.1, 0.24, -0.04])];
  const cahaya = new THREE.PointLight(0xff9a40, 0, 7, 1.6);
  cahaya.position.set(0, 0.8, 0);
  set.add(cahaya);
  // kursi goyang Mbah di belakang api
  const kursi = new THREE.Group(), rotan = m(0x9a6a3a);
  kursi.position.set(-0.3, 0, -1.2);
  set.add(kursi);
  mesh(kursi, new THREE.BoxGeometry(0.75, 0.08, 0.7), rotan, [0, 0.5, 0]);
  mesh(kursi, new THREE.BoxGeometry(0.75, 0.9, 0.08), rotan, [0, 0.95, -0.36], [1, 1, 1], [-0.18, 0, 0]);
  for (const x of [-0.34, 0.34]) {
    mesh(kursi, new THREE.TorusGeometry(0.62, 0.035, 5, 16, 1.4), rotan, [x, 0.66, 0], [1, 1, 1], [0, Math.PI / 2, -Math.PI / 2 - 0.7]);
    mesh(kursi, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), rotan, [x, 0.27, 0.25]);
    mesh(kursi, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), rotan, [x, 0.27, -0.25]);
  }
  mesh(kursi, new THREE.BoxGeometry(0.62, 0.06, 0.55), m(0x3d6b4a), [0, 0.56, 0.02]); // bantal lurik
  return { api, lidah, cahaya, kursi };
}

/** Set Kuis: podium Ocong dan papan MITOS / FAKTA. */
function buatPanggungKuis(g: THREE.Group) {
  const papan: Record<'mitos' | 'fakta', { mesh: THREE.Mesh; cahaya: THREE.PointLight }> = {} as never;
  const set = new THREE.Group();
  set.position.set(0.1, LANTAI + 0.03, -1.55);
  g.add(set);
  mesh(set, new THREE.BoxGeometry(0.8, 0.95, 0.55), m(0x3a2a58), [0, 0.48, 0.2]);
  mesh(set, new THREE.BoxGeometry(0.86, 0.06, 0.6), m(0xd9a83a), [0, 0.98, 0.2]);
  const papanTanya = mesh(set, new THREE.BoxGeometry(1.5, 0.42, 0.05), m(0x1d1d1f), [0, 2.05, -0.35]);
  tulisan(papanTanya, 1.5, 0.42, 0.03, '#1d1d1f', [{ teks: 'MITOS ATAU FAKTA?', y: 0.55, besar: 0.5, warna: '#fac775' }]);
  for (const [x, teks, warna] of [[-1.1, 'MITOS', '#c0392b'], [1.1, 'FAKTA', '#1d8a5e']] as const) {
    mesh(set, new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), m(0x2a2a2a), [x, 0.6, 0]);
    const p = mesh(set, new THREE.BoxGeometry(0.85, 0.45, 0.05), m(0x222222), [x, 1.35, 0]);
    tulisan(p, 0.85, 0.45, 0.03, warna, [{ teks, y: 0.56, besar: 0.55, warna: '#ffffff' }]);
    const cahaya = new THREE.PointLight(teks === 'MITOS' ? 0xff3b30 : 0x2ee08a, 0, 4.5, 1.6);
    cahaya.position.set(x, 1.4, 0.6);
    set.add(cahaya);
    papan[teks === 'MITOS' ? 'mitos' : 'fakta'] = { mesh: p, cahaya };
  }
  for (const x of [-0.5, 0.5]) mesh(set, new THREE.CylinderGeometry(0.03, 0.03, 1.7, 6), m(0x2a2a2a), [x, 1.05, -0.35]);
  return papan;
}

/** Set Kelas: papan tulis kapur di atas kaki kayu, dua bangku murid. */
function buatKelas(g: THREE.Group) {
  const set = new THREE.Group();
  set.position.set(2.2, LANTAI + 0.03, -0.6);
  g.add(set);
  const kayu = m(0x6b4a2e);
  // papan dipasang tinggi supaya tetap terlihat di atas kepala Mbah dan murid yang berdiri di depannya
  for (const x of [-0.85, 0.85]) mesh(set, new THREE.BoxGeometry(0.07, 2.6, 0.07), kayu, [x, 1.3, 0]);
  mesh(set, new THREE.BoxGeometry(1.85, 1.15, 0.08), kayu, [0, 2.05, 0.02]);
  const papan = mesh(set, new THREE.BoxGeometry(1.7, 1.0, 0.04), m(0x24402f), [0, 2.05, 0.06]);
  tulisan(papan, 1.7, 1.0, 0.025, '#24402f', [
    { teks: 'KELAS MALAM', y: 0.2, besar: 0.17, warna: '#f2efe8' },
    { teks: 'Kenapa kita ketindihan?', y: 0.42, besar: 0.11, warna: '#e9e3c8' },
    { teks: 'otak bangun → badan tidur', y: 0.62, besar: 0.1, warna: '#fac775' },
    { teks: 'PR: hafalkan 10 mitos', y: 0.84, besar: 0.09, warna: '#cfd8c8' },
  ]);
  mesh(set, new THREE.BoxGeometry(1.7, 0.04, 0.1), kayu, [0, 1.53, 0.1]); // tempat kapur
  for (const [x, z] of [[-0.45, 1.1], [0.45, 1.25]]) {
    mesh(set, new THREE.BoxGeometry(0.6, 0.06, 0.32), kayu, [x, 0.4, z]);
    for (const dx of [-0.25, 0.25]) mesh(set, new THREE.BoxGeometry(0.05, 0.4, 0.28), kayu, [x + dx, 0.2, z]);
  }
}

/** Kamera kayu antik di atas tripod, menghadap ke dalam pendopo, dan lampu sorot. */
function buatKru(g: THREE.Group) {
  const kamera = new THREE.Group();
  kamera.position.set(0, 0, 4.3);
  kamera.rotation.y = Math.PI;
  g.add(kamera);
  for (let i = 0; i < 3; i++) mesh(kamera, new THREE.CylinderGeometry(0.025, 0.03, 1.45, 5), m(0x4a3020), [0, 0.68, 0], [1, 1, 1], [0.22, (i * Math.PI * 2) / 3, 0]).translateY(0);
  const badan = mesh(kamera, new THREE.BoxGeometry(0.42, 0.38, 0.55), m(0x5b3d26), [0, 1.52, 0]);
  mesh(kamera, new THREE.CylinderGeometry(0.11, 0.14, 0.32, 12), m(0x2a2a2a, { metalness: 0.4, roughness: 0.5 }), [0, 1.52, 0.42], [1, 1, 1], [Math.PI / 2, 0, 0]);
  mesh(kamera, new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14), m(0x3a3a3a), [0, 1.84, -0.08], [1, 1, 1], [0, 0, Math.PI / 2]);
  mesh(kamera, new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14), m(0x3a3a3a), [0, 1.84, 0.12], [1, 1, 1], [0, 0, Math.PI / 2]);
  const merah = mesh(kamera, bola(0.035), glow(0xff2a2a, 2), [0.16, 1.66, 0.28]);
  void badan;
  const sorot: THREE.Mesh[] = [], tiangSorot: THREE.Group[] = [];
  for (const [x, z, r] of [[2.0, 3.9, Math.PI + 0.4], [-2.0, 3.9, Math.PI - 0.4]] as const) {
    const l = new THREE.Group();
    l.position.set(x, 0, z);
    l.rotation.y = r;
    g.add(l);
    tiangSorot.push(l);
    for (let i = 0; i < 3; i++) mesh(l, new THREE.CylinderGeometry(0.02, 0.025, 1.9, 5), m(0x2a2a2a), [0, 0.9, 0], [1, 1, 1], [0.15, (i * Math.PI * 2) / 3, 0]);
    mesh(l, new THREE.CylinderGeometry(0.2, 0.26, 0.4, 12), m(0x2a2a2a), [0, 1.95, 0], [1, 1, 1], [Math.PI / 2 - 0.25, 0, 0]);
    sorot.push(mesh(l, new THREE.CircleGeometry(0.21, 16), glow(0xfff1c8, 0.15), [0, 1.9, 0.205], [1, 1, 1], [-0.25, 0, 0]));
  }
  // lampu ON AIR di tiang depan
  const tiang = new THREE.Group();
  tiang.position.set(-3.4, 0, 3.1);
  g.add(tiang);
  mesh(tiang, new THREE.CylinderGeometry(0.05, 0.06, 2.3, 6), m(0x2a2a2a), [0, 1.15, 0]);
  const nyala = mesh(tiang, new THREE.BoxGeometry(0.95, 0.34, 0.1), m(0x222222), [0, 2.45, 0]);
  tulisan(nyala, 0.95, 0.34, 0.051, '#e0322b', [{ teks: 'ON AIR', y: 0.58, besar: 0.62, warna: '#ffffff' }]);
  const padam = mesh(tiang, new THREE.BoxGeometry(0.95, 0.34, 0.1), m(0x222222), [0, 2.45, 0]);
  tulisan(padam, 0.95, 0.34, 0.051, '#3a2020', [{ teks: 'ON AIR', y: 0.58, besar: 0.62, warna: '#6e4a4a' }]);
  const cahayaOnAir = new THREE.PointLight(0xff3030, 0, 4, 2);
  cahayaOnAir.position.set(0, 2.45, 0.4);
  tiang.add(cahayaOnAir);
  return { kamera, merah, sorot, tiangSorot, tiang, nyala, padam, cahayaOnAir };
}

export function pasangStudio(scene: DesaScene, buka: () => void) {
  const akar = new THREE.Group();
  akar.position.set(STUDIO.x, 0, STUDIO.z);
  akar.rotation.y = STUDIO.hadap;
  akar.add(buatPendopo());
  const dongeng = buatApiUnggun(akar);
  const kuis = buatPanggungKuis(akar);
  let jawaban: 'mitos' | 'fakta' | null = null, jawabSejak = 0, waktu = 0;
  buatKelas(akar);
  const kru = buatKru(akar);

  // pemeran pendukung (Mbah yang asli dipindah ke sini oleh scene.mbahDi)
  const tuyul = buatHantu('tuyul');
  tuyul.group.position.set(0, 0, 4.9);
  tuyul.group.rotation.y = Math.PI;
  tuyul.group.scale.setScalar(0.85);
  akar.add(tuyul.group);
  const kunti = buatHantu('kuntilanak');
  kunti.group.position.set(3.05, LANTAI, -0.05);
  kunti.group.scale.setScalar(0.9);
  akar.add(kunti.group);

  scene.halangi({ x: STUDIO.x, z: STUDIO.z, r: 3.9 });
  const depan = keDunia(0, 4.5);
  scene.halangi({ x: depan.x, z: depan.z, r: 0.7 });
  const plang = keDunia(3.4, 4.6);
  scene.halangi({ x: plang.x, z: plang.z, r: 1.1 });

  const jangkar = new THREE.Object3D();
  jangkar.position.set(0, 0, 1.2);
  akar.add(jangkar);
  const papan = document.createElement('button');
  papan.className = 'label-studio';
  papan.addEventListener('click', buka);
  papan.addEventListener('pointerdown', e => e.stopPropagation()); // jangan sampai ditangkap kontrol kamera peta
  scene.label(papan, jangkar, 6.1);

  let paksa: boolean | null = null, syutingKini: boolean | null = null, modeRekam = false;
  function atur(ya: boolean) {
    if (ya === syutingKini) return;
    syutingKini = ya;
    tuyul.group.visible = ya && !modeRekam; // saat merekam video, kamera dan kameramennya adalah kamera video itu sendiri
    kru.kamera.visible = !modeRekam;
    kunti.group.visible = ya;
    kru.nyala.visible = ya;
    kru.padam.visible = !ya;
    kru.merah.visible = ya;
    kru.cahayaOnAir.intensity = ya ? 6 : 0;
    dongeng.api.visible = ya;
    dongeng.cahaya.intensity = ya ? 9 : 0;
    for (const s of kru.sorot) (s.material as THREE.MeshStandardMaterial).emissiveIntensity = ya ? 2.2 : 0.15;
    scene.mbahDi(ya ? TEMPAT_MBAH : null);
    papan.innerHTML = ya
      ? '<b>🎬 Studio Kumpul Arwah</b><span><i class="titik-merah"></i>ON AIR · lagi syuting</span>'
      : `<b>🎬 Studio Kumpul Arwah</b><span>${syutingBerikutnya()}</span>`;
    papan.classList.toggle('on-air', ya);
  }

  scene.tambahan(akar, t => {
    waktu = t;
    for (const k of ['mitos', 'fakta'] as const) { // papan jawaban kuis: yang benar menyala dan berdenyut, yang lain diam
      const ya = jawaban === k, l = t - jawabSejak;
      kuis[k].cahaya.intensity = ya ? 7 + Math.sin(t * 10) * 2.5 : 0;
      kuis[k].mesh.scale.setScalar(ya ? 1 + Math.max(0, 0.35 - l) * 1.4 + Math.sin(t * 10) * 0.03 : 1);
    }
    atur(paksa ?? (scene.wilayah() === 'desa' && sedangSyuting()));
    if (!syutingKini) return;
    tuyul.animate(t, 0);
    kunti.animate(t + 2, 0);
    dongeng.lidah.forEach((l, i) => { l.scale.set(1, 0.85 + Math.sin(t * (9 + i * 2.3) + i) * 0.18, 1); });
    dongeng.cahaya.intensity = 8 + Math.sin(t * 13) * 1.2 + Math.sin(t * 7.3) * 0.8;
    kru.merah.visible = Math.floor(t * 1.5) % 2 === 0;
    dongeng.kursi.rotation.x = Math.sin(t * 1.4) * 0.06; // kursi goyang bergoyang sendiri
  });
  setInterval(() => { syutingKini = null; }, 60_000); // tulisan jadwal ikut berganti

  return {
    /** demo/rekam: paksa syuting (true), sepi (false), atau ikut jadwal (null) */
    paksa(v: boolean | null) { paksa = v; syutingKini = null; },
    syuting: () => !!syutingKini,
    /** perekam video: lokasi studio dipakai (syuting = true) atau hanya latar desa */
    rekam(syuting: boolean) { modeRekam = syuting; paksa = syuting; syutingKini = null; },
    /** papan jawaban kuis Mitos atau Fakta yang menyala (null = padam semua) */
    kuis(v: 'mitos' | 'fakta' | null) { if (v !== jawaban) { jawaban = v; jawabSejak = waktu; } },
    /** perekam: adegan di dalam pendopo, lampu sorot di depan disembunyikan supaya tidak menghalangi kamera */
    dalam(ya: boolean) {
      for (const l of [...kru.tiangSorot, kru.tiang, akar.getObjectByName('plang')]) if (l) l.visible = !ya;
      akar.traverse(o => { if (o.name === 'tiangDepan') o.visible = !ya; });
    },
  };
}
