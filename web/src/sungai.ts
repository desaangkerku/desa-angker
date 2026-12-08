// Sungai desa (hulu dari bukit barat ke danau, hilir lewat bawah jalan raya), jembatan kayu di tiap penyeberangan,
// dan alun-alun besar di pusat desa (tanah padat, batu tepi, bangku, tiang lampu).
import * as THREE from 'three';
import { ALUN, JEMBATAN, LEBAR_SUNGAI, SUNGAI } from './tataletak';
import { BUKIT } from './pinggiran';

/** Air terjun turun dari lereng bukit barat ke mata air sungai. Bukit itu diputar supaya air jatuh tepat di tengah satu sisi lerengnya. */
const [BX, BZ, BR, BH] = BUKIT[0];
const ARAH_TERJUN = Math.atan2(SUNGAI[0][0][0] - BX, SUNGAI[0][0][1] - BZ);
export const PUTAR_BUKIT_BARAT = ARAH_TERJUN - Math.PI / 9;

const bahan = (color: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true, ...o });

/** Pita datar sepanjang kurva (dipakai untuk air dan tepian lumpur). */
function pita(kurva: THREE.Curve<THREE.Vector3>, lebar: (u: number, i: number) => number, y: number) {
  const n = Math.ceil(kurva.getLength() / 0.6), pos: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, q = kurva.getPointAt(u), a = kurva.getTangentAt(u), l = lebar(u, i);
    const yy = Math.abs(q.z - 17.8) < 3.3 ? -0.4 : y; // di bawah jalan raya
    pos.push(q.x + a.z * l, yy, q.z - a.x * l, q.x - a.z * l, yy, q.z + a.x * l);
    uv.push(0, u * n, 1, u * n);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function buatSungai() {
  const group = new THREE.Group();
  const rintangan: { x: number; z: number; r: number }[] = [];
  const tinggi: THREE.Group[] = [];
  let seed = 31;
  const acak = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---------- Air dan tepian ----------
  const airMat = new THREE.MeshStandardMaterial({ color: 0x4fa3b5, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.92 });
  const lumpurMat = bahan(0x7a6a4c);
  const buihMat = new THREE.MeshBasicMaterial({ color: 0xe6f7f5, transparent: true, opacity: 0.55, depthWrite: false });
  const kurva = SUNGAI.map(s => new THREE.CatmullRomCurve3(s.map(([x, z]) => new THREE.Vector3(x, 0, z))));
  const buih: THREE.Mesh[] = [];
  kurva.forEach((k, j) => {
    const tepi = new THREE.Mesh(pita(k, (_u, i) => LEBAR_SUNGAI / 2 + 0.75 + Math.sin(i * 1.3 + j) * 0.18, 0.025), lumpurMat);
    tepi.receiveShadow = true;
    group.add(tepi);
    const air = new THREE.Mesh(pita(k, (_u, i) => LEBAR_SUNGAI / 2 + Math.sin(i * 0.9 + j * 2) * 0.12, 0.09), airMat);
    air.receiveShadow = true;
    group.add(air);
    // garis buih tipis yang mengalir
    for (let b = 0; b < 3; b++) {
      const o = new THREE.Mesh(pita(k, () => 0.06, 0.1 + b * 0.002), buihMat.clone());
      o.position.x = (b - 1) * 0.35;
      group.add(o);
      buih.push(o);
    }
    // batu-batu di tepi sungai
    const n = Math.ceil(k.getLength() / 2.2);
    const batuGeo = new THREE.DodecahedronGeometry(1), batuMat = bahan(0x8b928c);
    for (let i = 0; i < n; i++) {
      const u = (i + acak() * 0.6) / n, q = k.getPointAt(Math.min(1, u)), a = k.getTangentAt(Math.min(1, u)), s = acak() < 0.5 ? -1 : 1;
      const d = LEBAR_SUNGAI / 2 + 0.5 + acak() * 0.6, ukuran = 0.18 + acak() * 0.3;
      const o = new THREE.Mesh(batuGeo, batuMat);
      o.position.set(q.x + a.z * d * s, ukuran * 0.3, q.z - a.x * d * s);
      o.scale.set(ukuran * 1.3, ukuran * 0.75, ukuran);
      o.rotation.set(acak(), acak() * 6, acak());
      o.castShadow = true;
      group.add(o);
    }
  });

  // mata air di kaki bukit barat: batu bertumpuk dan buih
  {
    const [x, z] = SUNGAI[0][0], g = new THREE.Group();
    g.position.set(x, 0, z);
    const m = bahan(0x7d847e);
    const balik = Math.atan2(BZ - z, BX - x); // arah ke air terjun: dibiarkan terbuka
    for (let i = 0; i < 7; i++) {
      const o = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + acak() * 0.3), m);
      const a = balik + 1.05 + i * ((Math.PI * 2 - 2.1) / 6);
      o.position.set(Math.cos(a) * 2.1, 0.2 + (i % 2) * 0.2, Math.sin(a) * 2.1);
      o.castShadow = true;
      g.add(o);
    }
    const busa = new THREE.Mesh(new THREE.CircleGeometry(1.1, 14).rotateX(-Math.PI / 2), buihMat);
    busa.position.y = 0.12;
    g.add(busa);
    group.add(g);
    rintangan.push({ x, z, r: 1.6 });
  }

  // ---------- Air terjun ----------
  const terjunMat = new THREE.MeshStandardMaterial({ color: 0x8fd0dc, roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  const busaTerjun: THREE.Mesh[] = [];
  const kabut: THREE.Mesh[] = [];
  {
    const R = BR * Math.cos(Math.PI / 9), ux = Math.sin(ARAH_TERJUN), uz = Math.cos(ARAH_TERJUN), sx = uz, sz = -ux;
    const S0 = 3.2, S1 = R - 0.15;
    const tinggiLereng = (s: number) => BH - 0.5 - (BH * s) / R;
    const titik = (u: number, l: number, naik = 0.14) => {
      const s = S0 + (S1 - S0) * u;
      return new THREE.Vector3(BX + ux * s + sx * l, tinggiLereng(s) + naik, BZ + uz * s + sz * l);
    };
    const lebar = (u: number) => 0.45 + u * 0.75;
    // pita air yang menempel di lereng
    const n = 40, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, l = lebar(u) * (1 + Math.sin(i * 1.7) * 0.06), a = titik(u, -l), b = titik(u, l);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    group.add(new THREE.Mesh(geo, terjunMat));
    // celah batu di puncak tempat air keluar
    const batuMat = bahan(0x5d655f), batuGeo = new THREE.DodecahedronGeometry(1);
    for (const l of [-1, 1]) for (let k = 0; k < 7; k++) {
      const u = k / 6, p = titik(u, l * (lebar(u) + 0.35 + acak() * 0.3), 0.05), ukuran = 0.35 + acak() * 0.35 - u * 0.1;
      const o = new THREE.Mesh(batuGeo, batuMat);
      o.position.copy(p);
      o.scale.set(ukuran * 1.2, ukuran * 0.8, ukuran);
      o.rotation.set(acak(), acak() * 6, acak());
      o.castShadow = true;
      group.add(o);
    }
    const mulut = new THREE.Mesh(new THREE.DodecahedronGeometry(1), batuMat);
    mulut.position.copy(titik(0, 0, 0.15)).addScaledVector(new THREE.Vector3(ux, 0, uz), -0.5);
    mulut.scale.set(1.3, 0.9, 1.1);
    mulut.castShadow = true;
    group.add(mulut);
    // busa putih yang meluncur turun
    const busaGeo = new THREE.SphereGeometry(1, 6, 4), busaMat2 = new THREE.MeshBasicMaterial({ color: 0xf2fbfa, transparent: true, opacity: 0.8 });
    for (let k = 0; k < 18; k++) {
      const o = new THREE.Mesh(busaGeo, busaMat2);
      o.userData = { mulai: k / 18, l: (acak() - 0.5) * 1.2, titik };
      o.rotation.y = ARAH_TERJUN;
      group.add(o);
      busaTerjun.push(o);
    }
    // percikan kabut di kaki air terjun
    const kaki = titik(1, 0, 0.2), kabutMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
    for (let k = 0; k < 6; k++) {
      const o = new THREE.Mesh(busaGeo, kabutMat.clone());
      o.position.set(kaki.x + (acak() - 0.5) * 1.6, 0.35 + acak() * 0.3, kaki.z + (acak() - 0.5) * 1.6);
      o.userData = { asal: o.position.clone(), fase: acak() * 6 };
      group.add(o);
      kabut.push(o);
    }
  }

  // ---------- Jembatan kayu ----------
  const papanMat = bahan(0x8a6440), tiangMat = bahan(0x5a4331);
  for (const j of JEMBATAN) {
    const g = new THREE.Group();
    g.position.set(j.x, 0, j.z);
    g.rotation.y = j.arah;
    const panjang = LEBAR_SUNGAI + 2.6;
    for (let i = 0; i < 9; i++) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(panjang / 9 - 0.06, 0.12, 2), papanMat);
      o.position.set(-panjang / 2 + (i + 0.5) * (panjang / 9), 0.32 + Math.sin((i / 8) * Math.PI) * 0.22, 0);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
    }
    for (const s of [-1, 1]) {
      const pegangan = new THREE.Mesh(new THREE.BoxGeometry(panjang, 0.1, 0.1), tiangMat);
      pegangan.position.set(0, 1.15, s * 1.02);
      g.add(pegangan);
      for (const x of [-panjang / 2, 0, panjang / 2]) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.2, 0.14), tiangMat);
        t.position.set(x, 0.6, s * 1.02);
        t.castShadow = true;
        g.add(t);
      }
    }
    group.add(g);
  }
  // pagar beton jalan raya yang melintas di atas sungai
  {
    const [x] = SUNGAI[1][3], m = bahan(0xa7a59c);
    for (const s of [-1, 1]) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(LEBAR_SUNGAI + 1.8, 0.55, 0.3), m);
      o.position.set(x, 0.28, 17.8 + s * 2.95);
      o.castShadow = true;
      group.add(o);
    }
  }

  // ---------- Alun-alun ----------
  const tanahAlun = bahan(0xa98a5f, { flatShading: false });
  {
    const lantai = new THREE.Mesh(new THREE.CircleGeometry(ALUN.r, 56).rotateX(-Math.PI / 2), tanahAlun);
    lantai.position.set(ALUN.x, 0.006, ALUN.z);
    lantai.receiveShadow = true;
    group.add(lantai);
    const tepiMat = bahan(0x9a958a), tepiGeo = new THREE.DodecahedronGeometry(1);
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2, d = ALUN.r + 0.1;
      const x = ALUN.x + Math.cos(a) * d, z = ALUN.z + Math.sin(a) * d;
      if (Math.abs(x) < 2.4 && z > 6) continue; // jalan masuk dari gerbang
      if (Math.abs(x - 0.5) < 1.6 && z < -6) continue; // ke jembatan utara
      const o = new THREE.Mesh(tepiGeo, tepiMat);
      o.position.set(x, 0.08, z);
      o.scale.set(0.32, 0.18, 0.28);
      o.rotation.y = acak() * 6;
      group.add(o);
    }
  }
  // tiang lampu dan bangku kayu mengelilingi alun-alun
  const lampuMat = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, emissive: 0xffb84a, emissiveIntensity: 0 });
  const TIANG: [number, number][] = [[-7.6, -4.6], [8.4, -4.4], [-8.2, 4.8], [9.2, 3.8], [-3.6, -8.4], [5.4, -7.8]];
  TIANG.forEach(([dx, dz]) => {
    const g = new THREE.Group();
    g.position.set(ALUN.x + dx, 0, ALUN.z + dz);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.6, 6), bahan(0x3d3a36));
    t.position.y = 1.3;
    g.add(t);
    const kap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.42), lampuMat);
    kap.position.y = 2.75;
    g.add(kap);
    const atap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.3, 4).rotateY(Math.PI / 4), bahan(0x3d3a36));
    atap.position.y = 3.15;
    g.add(atap);
    group.add(g);
    rintangan.push({ x: g.position.x, z: g.position.z, r: 0.3 });
  });
  const BANGKU: [number, number, number][] = [[-6, -1.5, Math.PI / 2], [7.6, 0.4, -Math.PI / 2], [-1.8, -6.6, 0], [3.8, -6.4, 0]];
  for (const [dx, dz, r] of BANGKU) {
    const g = new THREE.Group();
    g.position.set(ALUN.x + dx, 0, ALUN.z + dz);
    g.rotation.y = r;
    const dudukan = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.5), papanMat);
    dudukan.position.y = 0.48;
    dudukan.castShadow = true;
    g.add(dudukan);
    const sandaran = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.08), papanMat);
    sandaran.position.set(0, 0.8, -0.22);
    g.add(sandaran);
    for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.45), tiangMat); k.position.set(s * 0.75, 0.24, 0); g.add(k); }
    group.add(g);
    rintangan.push({ x: g.position.x, z: g.position.z, r: 0.9 });
  }

  const airSiang = new THREE.Color(0x4fa3b5), airMalam = new THREE.Color(0x1d4a5e), alunSiang = new THREE.Color(0xa98a5f), alunMalam = new THREE.Color(0x5a4c38);
  const terjunSiang = new THREE.Color(0x8fd0dc), terjunMalam = new THREE.Color(0x2e6478);
  return {
    group, rintangan, tinggi,
    setMalam(malam: number) {
      airMat.color.copy(airSiang).lerp(airMalam, malam);
      terjunMat.color.copy(terjunSiang).lerp(terjunMalam, malam);
      tanahAlun.color.copy(alunSiang).lerp(alunMalam, malam);
      lampuMat.emissiveIntensity = malam * 1.4;
    },
    /** tanah alun-alun tertutup salju tipis (musim Natal); dipanggil sesudah setMalam */
    setSalju(putih: THREE.Color, k: number) { tanahAlun.color.lerp(putih, k); },
    animate(t: number) {
      for (const o of busaTerjun) {
        const { mulai, l, titik } = o.userData, u = (mulai + t * 0.45) % 1, p = titik(u, l * (0.45 + u * 0.75) / 1.2, 0.2);
        o.position.copy(p);
        const s = 0.12 + u * 0.16;
        o.scale.set(s, s * 0.45, s * 1.8);
      }
      for (const o of kabut) {
        const { asal, fase } = o.userData, k = (Math.sin(t * 2.2 + fase) + 1) / 2;
        o.position.set(asal.x, asal.y + k * 0.35, asal.z);
        o.scale.setScalar(0.45 + k * 0.35);
        (o.material as THREE.MeshBasicMaterial).opacity = 0.18 + (1 - k) * 0.22;
      }
      buih.forEach((o, i) => { (o.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(t * 2 + i) * 0.15; o.position.y = Math.sin(t * 1.5 + i) * 0.01; });
    },
  };
}
