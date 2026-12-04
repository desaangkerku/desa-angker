import * as THREE from 'three';

/** Painted text on both faces of a board. y and besar are fractions of the board height. */
export function tulisan(papan: THREE.Mesh, lebar: number, tinggi: number, z: number, dasar: string, baris: { teks: string; y: number; besar: number; warna: string }[]) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * tinggi) / lebar);
  const x = c.getContext('2d')!;
  x.fillStyle = dasar;
  x.fillRect(0, 0, c.width, c.height);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (const b of baris) {
    x.fillStyle = b.warna;
    x.font = `900 ${Math.round(b.besar * c.height)}px "Arial Black", Roboto, system-ui, sans-serif`;
    x.fillText(b.teks, c.width / 2, b.y * c.height, c.width * 0.94);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  // faint self-light keeps the words readable at night
  const bahan = new THREE.MeshStandardMaterial({ map, roughness: 0.95, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.22 });
  for (const s of [1, -1]) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(lebar, tinggi), bahan);
    o.position.z = s * z;
    if (s < 0) o.rotation.y = Math.PI;
    papan.add(o);
  }
}
