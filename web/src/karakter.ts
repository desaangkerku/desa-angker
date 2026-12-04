// Galeri pratinjau karakter hantu. Belum ikut build produksi (lihat vite.config.ts).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HANTU } from './hantu';
import { buatSamaran, samaranOcong } from './samaran';
import { buatHantu, buatMbahKunci, buatOcong, buatPakBono } from './hantu3d';
import { buatArwah, samaranArwah } from './arwah';
import './style.css';
import './karakter.css';

const grid = document.getElementById('grid')!;
const samaran = location.search === '?samaran';
const arwah = location.search === '?arwah';
const daftar = arwah ? [
  { nama: 'Arwah Baru', kemampuan: 'Level 1 · kamu', warna: '#7fe8c4', buat: () => buatArwah({ level: 1 }) },
  { nama: 'Arwah Penasaran', kemampuan: 'Level 2 · kamu', warna: '#7fe8c4', buat: () => buatArwah({ level: 2 }) },
  { nama: 'Siang hari', kemampuan: 'Pura-pura jadi balon · kamu', warna: '#7fe8c4', buat: () => samaranArwah() },
  { nama: 'Arwah Baru', kemampuan: 'Level 1 · pengunjung lain', warna: '#a9bdff', buat: () => buatArwah({ level: 1, lain: true }) },
  { nama: 'Arwah Penasaran', kemampuan: 'Level 2 · pengunjung lain', warna: '#a9bdff', buat: () => buatArwah({ level: 2, lain: true }) },
  { nama: 'Siang hari', kemampuan: 'Pura-pura jadi balon · pengunjung lain', warna: '#a9bdff', buat: () => samaranArwah({ lain: true }) },
] : samaran ? [
  { nama: 'Ocong', kemampuan: 'Guling di jemuran', warna: '#7fd3a6', buat: samaranOcong },
  ...HANTU.map(h => ({ ...h, kemampuan: `Pura-pura jadi ${buatSamaran(h.id).jadi}`, buat: () => buatSamaran(h.id) })),
] : [
  { nama: 'Mbah Kunci', kemampuan: 'Juru kunci desa, karaktermu', warna: '#e9b84a', buat: buatMbahKunci },
  { nama: 'Ocong', kemampuan: 'Asisten Mbah Kunci', warna: '#7fd3a6', buat: buatOcong },
  ...HANTU.map(h => ({ ...h, buat: () => buatHantu(h.id) })),
  { nama: 'Pak Bono', kemampuan: 'Mandor developer, sok berani', warna: '#ffc928', buat: buatPakBono },
];
const adegan = daftar.map(h => {
  const kartu = document.createElement('article');
  kartu.className = 'kar';
  kartu.innerHTML = `<div class="kar-view"></div><h2 style="color:${h.warna}">${h.nama}</h2><p>${h.kemampuan}</p>`;
  grid.append(kartu);
  const view = kartu.querySelector<HTMLElement>('.kar-view')!;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  view.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x12232d);
  scene.add(new THREE.HemisphereLight(0xb4cdf0, 0x2a3a30, 1.7));
  const depan = new THREE.DirectionalLight(0xfff0dc, 1.9);
  depan.position.set(2.5, 4, 5);
  depan.castShadow = true;
  const bulan = new THREE.DirectionalLight(0x8fc0ff, 2.6);
  bulan.position.set(-3, 4, -4);
  scene.add(depan, bulan);
  const tanah = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.2, 40), new THREE.MeshStandardMaterial({ color: 0x35543f, roughness: 1 }));
  tanah.position.y = -0.1;
  tanah.receiveShadow = true;
  scene.add(tanah);

  const model = h.buat();
  scene.add(model.group);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(1.6, 2.2, 6.7).multiplyScalar(samaran ? 1.5 : 1);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.4, 0);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.52;
  renderer.domElement.style.touchAction = 'pan-y'; // di HP, geser vertikal tetap menggulir halaman

  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: t } = view;
    if (!w || !t) return;
    renderer.setSize(w, t);
    camera.aspect = w / t;
    camera.updateProjectionMatrix();
  }).observe(view);
  return { renderer, scene, camera, controls, model };
});

const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
const loop = (ms: number) => {
  for (const a of adegan) {
    a.model.animate(diam ? 1 : ms / 1000);
    a.controls.update();
    a.renderer.render(a.scene, a.camera);
  }
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
