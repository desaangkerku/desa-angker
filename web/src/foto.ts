// Potret hantu (PNG transparan) yang dirender sekali dari model 3D, untuk kartu, pilih wujud, dan klasemen.
import * as THREE from 'three';
import { buatPedagang } from './pedagang';
import { HANTU, type HantuId } from './hantu';
import { buatArwah } from './arwah';
import { DANAU, KUBURAN, RAMBU, buatAlam } from './alam';
import { buatHantu, buatMbahKunci, buatOcong, type ModelHantu } from './hantu3d';
import { kucing } from './hewan';
import { BAMBU, POS, SAWAH, buatPinggiran } from './pinggiran';
import { MANUSIA_SALJU, POHON_NATAL, SPANDUK_TAHUN, buatDekorasi } from './dekorasi';
import { acaraKini } from './acara';
import { jamWib } from './waktu';

type Potret = HantuId | 'arwah1' | 'arwah2';
let cache: Partial<Record<Potret, string>> | null = null;

function render(): Partial<Record<Potret, string>> {
  const hasil: Partial<Record<Potret, string>> = {};
  try {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(280, 280, false);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(1.1, 1.8, 5.3);
    camera.lookAt(0, 1.35, 0);
    const daftar: [Potret, () => ModelHantu][] = [
      ...HANTU.map(h => [h.id, () => buatHantu(h.id)] as [Potret, () => ModelHantu]),
      ['arwah1', () => buatArwah({ level: 1 })], ['arwah2', () => buatArwah({ level: 2 })],
    ];
    for (const [id, buat] of daftar) {
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xb4cdf0, 0x2a3a30, 1.9));
      const depan = new THREE.DirectionalLight(0xfff0dc, 2);
      depan.position.set(2.5, 4, 5);
      const bulan = new THREE.DirectionalLight(0x8fc0ff, 2.6);
      bulan.position.set(-3, 4, -4);
      const model = buat();
      model.animate(0.5);
      scene.add(depan, bulan, model.group);
      renderer.render(scene, camera);
      hasil[id] = renderer.domElement.toDataURL('image/png');
      model.group.traverse(o => {
        const x = o as THREE.Mesh;
        if (x.isMesh) { x.geometry.dispose(); (x.material as THREE.Material).dispose(); }
      });
    }
    renderer.dispose();
    renderer.forceContextLoss();
  } catch {
    // WebGL tidak tersedia: pemanggil memakai cadangan titik warna / emoji.
  }
  return hasil;
}

export function fotoHantu(id: string | null | undefined): string | null {
  if (!id) return null;
  cache ??= render();
  return cache[id as Potret] ?? null;
}

// ---------- Gambar untuk popup percakapan ----------
const gambar: Record<string, string | null> = {};
/** kamera dan titik lihat untuk pemandangan yang diambil dari alam.ts */
const PANDANG: Record<string, [THREE.Vector3Tuple, THREE.Vector3Tuple]> = {
  danau: [[DANAU.x + 3, 6.5, DANAU.z + 11], [DANAU.x, 0, DANAU.z]],
  kuburan: [[KUBURAN[0].x + 4.5, 4.8, KUBURAN[0].z + 8], [KUBURAN[0].x - 0.3, 0.6, KUBURAN[0].z - 0.8]],
  sawah: [[SAWAH.x + 8, 6, SAWAH.z + 14], [SAWAH.x, 0.6, SAWAH.z]],
  bambu: [[BAMBU.x - 7, 5, BAMBU.z + 13], [BAMBU.x, 2.4, BAMBU.z]],
  pos: [[POS.x + 4.5, 3, POS.z + 7], [POS.x, 1.6, POS.z]],
  pohonnatal: [[POHON_NATAL.x + 4, 3.2, POHON_NATAL.z + 7.5], [POHON_NATAL.x, 2.2, POHON_NATAL.z]],
  manusiasalju: [[MANUSIA_SALJU.x + 2, 2, MANUSIA_SALJU.z + 4.5], [MANUSIA_SALJU.x, 1.4, MANUSIA_SALJU.z]],
  spanduktahun: [[SPANDUK_TAHUN.x + 3.5, 2.6, SPANDUK_TAHUN.z + 6.5], [SPANDUK_TAHUN.x, 2, SPANDUK_TAHUN.z]],
  jalanraya: [[RAMBU.x + 3.6, 3, RAMBU.z + 6.5], [RAMBU.x, 1.5, RAMBU.z]],
};

/** Gambar tokoh atau tempat, dirender sekali per suasana (terang/gelap). Null bila WebGL tidak tersedia. */
export function fotoTempat(id: string, gelap: boolean): string | null {
  const kunci = `${id}:${gelap}`;
  if (kunci in gambar) return gambar[kunci];
  gambar[kunci] = null;
  try {
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(480, 320, false);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(gelap ? 0x16303a : 0xa9d4e6);
    const matahari = new THREE.DirectionalLight(gelap ? 0xa9c8ff : 0xfff0dc, gelap ? 2.3 : 2.4);
    matahari.position.set(3, 6, 5);
    const camera = new THREE.PerspectiveCamera(34, 1.5, 0.1, 80);
    const pedagang = id === 'bakso' || id === 'sate';
    const [pos, lihat] = PANDANG[id] ?? (pedagang ? [[3.4, 2.1, 4.4], [0, 1.1, 0.7]] : [id === 'kucing' ? [0.9, 1.1, 3.2] : [1, 1.9, 5.4], [0, id === 'kucing' ? 0.55 : 1.3, 0]]);
    camera.position.set(...pos);
    camera.lookAt(...lihat);
    const tanah = new THREE.Mesh(new THREE.CircleGeometry(60, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: gelap ? 0x2c4d3c : 0x7fae5c, roughness: 1 }));
    scene.add(new THREE.HemisphereLight(gelap ? 0x8fb0d8 : 0xe4f2ff, 0x3a4a36, gelap ? 2.3 : 2), matahari, tanah);
    if (PANDANG[id]) {
      const alam = buatAlam();
      alam.setMalam(gelap ? 1 : 0);
      alam.animate(1);
      const luar = buatPinggiran();
      luar.setMalam(gelap ? 1 : 0);
      scene.add(alam.group, luar.group);
      const a = acaraKini(jamWib()), hias = buatDekorasi();
      hias.natal.visible = a.natal;
      hias.tahun.visible = a.tahunBaru !== null;
      if (a.tahunBaru) hias.setTahun(a.tahunBaru);
      hias.natal.remove(hias.natal.children[2]); // tanpa butir salju
      scene.add(hias.natal, hias.tahun);
    } else if (pedagang) {
      const p = buatPedagang(id);
      p.animate(0.5, false);
      scene.add(p.group);
    } else if (id === 'kucing') {
      const k = kucing().group;
      k.position.set(0, 0, 0);
      k.rotation.set(0, 0, 0);
      scene.add(k);
    } else {
      const model = id === 'ocong' ? buatOcong() : buatMbahKunci();
      model.animate(0.5);
      scene.add(model.group);
    }
    renderer.render(scene, camera);
    gambar[kunci] = renderer.domElement.toDataURL('image/jpeg', 0.9);
    scene.traverse(o => {
      const x = o as THREE.Mesh;
      if (!x.isMesh) return;
      x.geometry.dispose();
      for (const m of [x.material].flat()) m.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss();
  } catch {
    // popup tetap tampil tanpa gambar
  }
  return gambar[kunci];
}
