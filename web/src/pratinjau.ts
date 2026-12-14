// Gambar 3D aksesoris untuk halaman Pasar Ghaib: barangnya saja, dipotret dari model 3D yang sama dengan di peta.
// Satu renderer kecil dipakai bergantian; hasilnya disimpan sebagai gambar supaya halaman tetap ringan di HP.
import * as THREE from 'three';
import { buatAksesori, barangById } from './aksesori';

const UKURAN = 160;
let renderer: THREE.WebGLRenderer | null = null;
const simpanan = new Map<string, string>();

function siapkan() {
  if (renderer) return renderer;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(UKURAN, UKURAN, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

/** Gambar (data URL) aksesoris `id` sendirian, tanpa arwah. Null kalau WebGL tidak tersedia. */
export function gambarAksesori(id: string): string | null {
  const ada = simpanan.get(id);
  if (ada) return ada;
  if (!barangById(id)) return null;
  try {
    const r = siapkan();
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a2238, 2.2));
    const lampu = new THREE.DirectionalLight(0xffffff, 2.2);
    lampu.position.set(2, 4, 5);
    scene.add(lampu);
    const a = buatAksesori(id, 'arwah1', 3.2);
    if (!a) return null;
    a.animate(id === 'kelelawar' ? (Math.PI * 2) / 1.4 : 1.3); // kelelawar menghadap depan
    if (id === 'kunang') a.group.children.forEach(o => o.scale.multiplyScalar(2.4)); // titik kecil diperbesar supaya kelihatan di gambar
    scene.add(a.group);
    // bingkai pas dengan bendanya
    a.group.updateMatrixWorld(true);
    const kotak = new THREE.Box3().setFromObject(a.group), pusat = kotak.getCenter(new THREE.Vector3());
    const besar = Math.max(0.5, kotak.getSize(new THREE.Vector3()).length());
    a.group.position.sub(pusat);
    const kamera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    kamera.position.set(besar * 0.55, besar * 0.75, besar * 1.55);
    kamera.lookAt(0, 0, 0);
    r.render(scene, kamera);
    const url = r.domElement.toDataURL('image/png');
    simpanan.set(id, url);
    scene.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    return url;
  } catch {
    return null;
  }
}
