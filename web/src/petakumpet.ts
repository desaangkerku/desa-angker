// Petak Umpet Ocong: event harian. Tiap malam 19.00–23.00 WIB Ocong ngumpet (berjongkok di balik pohon atau bangunan)
// di satu tempat yang sama untuk semua orang, dihitung dari tanggal. Arwah yang menyentuhnya (tombol Jalan) dapat poin:
// penemu ke-1 +30, ke-2 +20, ke-3 +15, berikutnya +5. Sekali per malam.
import type { DesaScene } from './scene';
import { terpakai, DANAU, KUBURAN } from './alam';
import { ALUN, DUSUN, GAPURA } from './tataletak';
import { hariIni } from './hantu';
import { jamWib } from './waktu';
import { PETAK_UMPET, temukanOcong, penemuOcong, DesaError, type HasilPetakUmpet, type PenemuOcong } from './db';

/** Angka acak yang sama untuk semua orang dari satu benih (mulberry32). */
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
const benihHari = (hari: string) => [...hari].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

/** Nama tempat untuk petunjuk ("di sekitar Dusun Rawa"). */
const PATOKAN = [
  { nama: 'Dusun Rawa', ...DUSUN.rawa }, { nama: 'Dusun Beringin', ...DUSUN.beringin }, { nama: 'Dusun Sumur', ...DUSUN.sumur },
  { nama: 'alun-alun', ...ALUN }, { nama: 'danau', ...DANAU }, { nama: 'kuburan', ...KUBURAN[0] }, { nama: 'Gapura Gaib', ...GAPURA },
];
export const patokanTerdekat = (x: number, z: number) =>
  PATOKAN.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a)).nama;

export interface TempatOcong { x: number; z: number; hadap: number; petunjuk: string }

/** Tempat Ocong ngumpet pada tanggal `hari` (YYYY-MM-DD): di samping pohon/bangunan, tidak di jalan, sungai, danau, atau kuburan. */
export function tempatOcong(hari: string, rintangan: { x: number; z: number; r: number }[]): TempatOcong {
  const r = acak(benihHari(hari));
  // Hanya di sekitar tengah desa, jauh dari dusun: pohon di dusun bisa ditebang untuk rumah warga baru,
  // dan tempatnya harus sama di web dan di video, kapan pun dihitung.
  const calon = rintangan.filter(o => o.r >= 0.45 && o.r <= 3 && Math.hypot(o.x - ALUN.x, o.z - ALUN.z) < 22
    && Object.values(DUSUN).every(d => Math.hypot(o.x - d.x, o.z - d.z) > 13));
  for (let coba = 0; coba < 300 && calon.length; coba++) {
    const o = calon[Math.floor(r() * calon.length)], a = r() * Math.PI * 2, d = o.r + 0.75;
    const x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d;
    if (terpakai(x, z, 0.5) || rintangan.some(q => q !== o && Math.hypot(q.x - x, q.z - z) < q.r + 0.5)) continue;
    return { x, z, hadap: a, petunjuk: patokanTerdekat(x, z) };
  }
  return { x: ALUN.x + 4, z: ALUN.z + 4, hadap: 0, petunjuk: 'alun-alun' };
}

/** Ocong ngumpet sekarang? (19.00–23.00 WIB) */
export const ocongNgumpet = (jam = jamWib()) => jam >= PETAK_UMPET.mulai && jam < PETAK_UMPET.selesai;

export interface PetakUmpet {
  /** ada kartu yang boleh ikut event atau tidak */
  setKartu: (boleh: boolean) => void;
  /** dipanggil setelah Ocong ditemukan (poin kartu berubah) */
  onKetemu: (cb: (h: HasilPetakUmpet) => void) => void;
  /** tempat ngumpet malam ini */
  tempat: () => TempatOcong;
  /** penemu malam ini (untuk tab Kartu), null kalau belum dimuat */
  penemu: () => PenemuOcong | null;
  muatPenemu: () => Promise<void>;
  /** mode demo (tangkapan layar video): Ocong dipaksa ngumpet walau belum jam 19.00 */
  paksa: (ya: boolean) => void;
}

export function pasangPetakUmpet(scene: DesaScene, ucap: (teks: string) => void, pita: HTMLElement, onPita: () => void): PetakUmpet {
  let boleh = false, paksa = false, minta = false, ketemuHari = '', tempatKini: TempatOcong | null = null, hariTempat = '';
  let tegurDekat = 0, tegurTamu = 0, data: PenemuOcong | null = null, aktifLama: boolean | null = null;
  let cbKetemu: (h: HasilPetakUmpet) => void = () => {};

  const tempat = () => {
    const h = hariIni();
    if (!tempatKini || hariTempat !== h) { tempatKini = tempatOcong(h, scene.rintangan().rintangan); hariTempat = h; }
    return tempatKini;
  };
  const muatPenemu = async () => {
    data = await penemuOcong().catch(() => null);
    if (data?.saya) ketemuHari = data.hari;
  };
  pita.addEventListener('click', onPita);

  async function temukan() {
    minta = true;
    try {
      const h = await temukanOcong();
      ketemuHari = hariIni();
      cbKetemu(h); // dulu, karena arwah bisa digambar ulang (gelembung ucapan ikut hilang)
      scene.umpetOcong({ ...tempat() }, true);
      scene.ucap('ocong', h.urutan === 1 ? 'YAAAH KETAHUAN! Kamu yang pertama 😭' : 'Yaaah ketahuan lagi! 😭');
      ucap(h.urutan <= 3 ? `Penemu ke-${h.urutan}! +${h.dapat} poin 🏆` : `Ketemu! +${h.dapat} poin 🙈`);
      void muatPenemu();
    } catch (e) {
      const pesan = e instanceof DesaError ? e.message : 'Ocong licin, coba sentuh lagi.';
      if (/sudah menemukan/.test(pesan)) ketemuHari = hariIni();
      ucap(pesan);
      setTimeout(() => { minta = false; }, 4000);
      return;
    }
    minta = false;
  }

  setInterval(() => {
    const aktif = paksa || ocongNgumpet();
    const jam = jamWib(), t = tempat();
    if (aktif !== aktifLama) {
      aktifLama = aktif;
      scene.umpetOcong(aktif ? { ...t } : null, aktif && ketemuHari === hariIni());
      if (aktif) void muatPenemu();
    }
    const sudah = ketemuHari === hariIni();
    pita.hidden = !(aktif || (jam >= 17 && jam < PETAK_UMPET.mulai));
    pita.textContent = !aktif ? `🙈 Petak Umpet Ocong mulai jam ${PETAK_UMPET.mulai}.00 WIB`
      : sudah ? `🙈 Kamu sudah menemukan Ocong malam ini${data?.total ? ` · ${data.total} arwah ketemu` : ''}`
      : `🙈 Ocong ngumpet dekat ${t.petunjuk}! Cari dia`;
    if (!aktif || sudah || minta) return;
    const p = scene.posisi(), jarak = Math.hypot(p.x - t.x, p.z - t.z);
    if (jarak < 1.7) {
      if (!boleh) {
        if (performance.now() - tegurTamu > 15000) { tegurTamu = performance.now(); ucap('Ketemu Ocong! Tapi bikin Kartu Arwah dulu biar dapat poin 🙈'); }
        return;
      }
      void temukan();
    } else if (jarak < 7 && performance.now() - tegurDekat > 25000) {
      tegurDekat = performance.now();
      ucap('Hihihi... kok ada yang cekikikan di dekat sini? 👀');
    }
  }, 250);

  return {
    setKartu(b) { boleh = b; if (b) void muatPenemu(); },
    onKetemu(cb) { cbKetemu = cb; },
    tempat,
    penemu: () => data,
    muatPenemu,
    paksa(ya) { paksa = ya; aktifLama = null; },
  };
}
