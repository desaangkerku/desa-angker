// Foto profil Instagram 1080x1080 (hanya untuk npm run dev, tidak ikut build).
import * as THREE from 'three';
import { buatMbahKunci, buatOcong } from './hantu3d';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(1080, 1080);
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x15394c);
const bulan = new THREE.Mesh(new THREE.CircleGeometry(2.05, 96), new THREE.MeshBasicMaterial({ color: 0xf6e3a6 }));
bulan.position.set(0, 1.75, -3);
const halo = new THREE.Mesh(new THREE.CircleGeometry(2.4, 96), new THREE.MeshBasicMaterial({ color: 0x2b5a68 }));
halo.position.set(0, 1.75, -3.1);
scene.add(bulan, halo);

scene.add(new THREE.HemisphereLight(0xd5e4ff, 0x3a4a40, 2.1));
const depan = new THREE.DirectionalLight(0xfff0dc, 2.2);
depan.position.set(2, 4, 6);
depan.castShadow = true;
depan.shadow.mapSize.set(2048, 2048);
const tepi = new THREE.DirectionalLight(0x9fd0ff, 2.5);
tepi.position.set(-3, 4, -4);
scene.add(depan, tepi);

const ocong = buatOcong();
ocong.animate(0.6);
ocong.group.position.set(0.66, 0.1, -0.55);
ocong.group.rotation.y = -0.12;
const mbah = buatMbahKunci();
mbah.animate(1.57); // tangan kiri di posisi rendah, tidak menutupi Ocong
mbah.group.position.set(-0.52, 0, 0.35);
mbah.group.rotation.y = 0.38;
const bukit = new THREE.Mesh(new THREE.SphereGeometry(8, 96, 64), new THREE.MeshStandardMaterial({ color: 0x2f5a45, roughness: 1 }));
bukit.position.set(0, -8, -0.1);
bukit.receiveShadow = true;
scene.add(ocong.group, mbah.group, bukit);

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
camera.position.set(0, 1.85, 7.4);
camera.lookAt(0, 1.4, 0);
renderer.render(scene, camera);
