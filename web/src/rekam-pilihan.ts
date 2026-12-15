// Pilihan efek editing video (dipakai web/src/rekam-efek.ts di browser dan rekam/musik.mjs di Node).
// Murni data dan hitungan, tanpa import, supaya bisa dibaca Node langsung.
export const TRANSISI = {
  kilat: 'kilatan putih cepat (kejutan)',
  kabur: 'buram sekejap lalu tajam (pergantian halus)',
  geser_kiri: 'layar disapu cepat ke kiri seperti kamera dikibas (pindah tempat, cerita berlanjut)',
  geser_kanan: 'layar disapu cepat ke kanan (pindah tempat)',
  zoom_masuk: 'meluncur masuk dari dekat sekali (fokus ke sesuatu)',
  zoom_keluar: 'muncul dari kecil lalu membesar (reveal)',
  putar: 'berputar sambil membesar (heboh, lucu)',
  glitch: 'gambar rusak seperti sinyal hantu (seram, gaib)',
  tirai: 'tirai hitam terbuka ke atas (babak baru)',
  lingkaran: 'lubang lingkaran membesar dari tengah (pembuka, kartun)',
  hitam: 'muncul pelan dari gelap (pembuka, suasana malam)',
  asap: 'muncul dari kabut putih (gaib, kenangan)',
} as const;
export type Transisi = keyof typeof TRANSISI;

export const EFEK = {
  vhs: 'rekaman kaset lama bergaris dengan tulisan PLAY (kenangan, bukti rekaman)',
  horor: 'warna pucat, pinggiran merah berdenyut seperti detak jantung (tegang, seram)',
  mimpi: 'cahaya lembut berkilau seperti mimpi (khayalan, rencana Mbah)',
  kamera_hp: 'bingkai rekaman HP dengan titik REC merah (seolah direkam warga)',
  hujan: 'hujan rintik turun (sedih, suasana)',
  kenangan: 'warna sepia dan goresan film tua (cerita masa lalu)',
} as const;
export type Efek = keyof typeof EFEK;

export const ZOOM = {
  masuk: 'gambar perlahan mendekat sepanjang adegan',
  keluar: 'gambar perlahan menjauh sepanjang adegan',
  denyut: 'zoom menghentak di awal lalu mengendur (penekanan, punchline)',
  miring: 'kamera miring bergoyang pelan (tidak tenang, lucu)',
  diam: 'tanpa zoom',
} as const;
export type Zoom = keyof typeof ZOOM;

/** Tangkapan layar web yang bisa ditampilkan di HP (dipotret otomatis oleh rekam/rekam.mjs sebelum merekam). */
export const LAYAR = {
  peta: { teks: 'peta desa 3D di desaangker.pages.dev (arwah warga berkeliaran)', fokus: [0.5, 0.48], ketuk: [0.5, 0.48] },
  kartu: { teks: 'tab Kartu Arwah: kartu identitas, Poin Seram, tombol check-in', fokus: [0.5, 0.34], ketuk: [0.5, 0.62] },
  rumah: { teks: 'rumah ghaib milik warga di peta malam hari, bertuliskan "Rumahku"', fokus: [0.5, 0.45], ketuk: [0.5, 0.42] },
  energi: { teks: 'arwah mengambil bola energi bercahaya di peta, poin bertambah', fokus: [0.5, 0.5], ketuk: [0.55, 0.5] },
  wujud: { teks: 'daftar 6 wujud hantu yang bisa dipilih saat Poin Seram cukup (80 poin)', fokus: [0.5, 0.42], ketuk: [0.3, 0.42] },
  jalan: { teks: 'tombol Jalan untuk keliling desa dengan arwahmu', fokus: [0.82, 0.86], ketuk: [0.86, 0.89] },
  petakumpet: { teks: 'Petak Umpet Ocong di peta: Ocong jongkok ngumpet di balik pohon, pita petunjuk "Ocong ngumpet dekat ..." di bawah', fokus: [0.5, 0.5], ketuk: [0.5, 0.79] },
  ketemu: { teks: 'Ocong ketahuan di peta: Ocong melompat kesal "YAAAH KETAHUAN!", arwah dapat "Penemu ke-1! +30 poin"', fokus: [0.5, 0.45], ketuk: [0.5, 0.5] },
  gantiwujud: { teks: 'tab Kartu: pilihan ganti wujud hantu (bayar 25 poin, seminggu sekali)', fokus: [0.5, 0.45], ketuk: [0.3, 0.5] },
  pasar: { teks: 'Pasar Ghaib di Lapangan Gentayangan: dua lapak berlampion (Tuyul Juragan, Mbak Kunti), spanduk panggung Pasar Ghaib, pita "Pasar Ghaib buka!"', fokus: [0.5, 0.42], ketuk: [0.5, 0.3] },
  belanja: { teks: 'halaman belanja Pasar Ghaib: daftar aksesoris malam ini dengan harga poin dan tombol Beli', fokus: [0.5, 0.45], ketuk: [0.86, 0.5] },
  studio: { teks: 'Studio Kumpul Arwah di samping Gapura Gaib saat ON AIR: Mbah di depan api unggun, Tuyul memegang kamera, Mbak Kunti di papan tulis', fokus: [0.5, 0.45], ketuk: [0.5, 0.5] },
  aksesori: { teks: 'arwah Pocong di peta memakai Mahkota Kertas Emas dengan Kelelawar Peliharaan terbang di sekitarnya', fokus: [0.5, 0.45], ketuk: [0.5, 0.5] },
} as const;
export type Layar = keyof typeof LAYAR;

export interface AdeganEfek {
  detik: number; kamera: string; gaya?: string; aksi?: string; gerak?: string;
  transisi?: Transisi; efek?: Efek; zoom?: Zoom; layar?: { halaman: Layar }; deret?: 'hantu';
}

function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

/** Transisi dan zoom untuk adegan yang tidak menyebutnya: bervariasi, tidak berulang berturut-turut. */
export function lengkapiEfek<A extends AdeganEfek>(adegan: A[], judul: string): A[] {
  let h = hash(judul) || 1;
  const acak = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
  const biasa: Transisi[] = ['kabur', 'geser_kiri', 'geser_kanan', 'zoom_masuk', 'putar', 'tirai', 'asap', 'zoom_keluar', 'lingkaran'];
  const kaget: Transisi[] = ['kilat', 'glitch', 'zoom_masuk'];
  let lalu: string | undefined;
  return adegan.map((a, i) => {
    const b = { ...a };
    const terkejut = a.gaya === 'besar' || a.aksi === 'takuti' || a.kamera === 'kaget';
    if (!b.transisi || !TRANSISI[b.transisi]) {
      const pool = (i === 0 ? ['hitam', 'lingkaran', 'glitch', 'zoom_masuk'] as Transisi[] : terkejut ? kaget : biasa).filter(t => t !== lalu);
      b.transisi = pool[Math.floor(acak() * pool.length)];
    }
    lalu = b.transisi;
    if (b.zoom && !ZOOM[b.zoom]) delete b.zoom;
    if (!b.zoom) {
      // 'diam' = sengaja tanpa zoom, supaya rencana yang sudah dilengkapi tidak diundi ulang
      const r = acak();
      if (a.gaya === 'akhir' || b.layar || b.deret) b.zoom = 'diam';
      else if (terkejut) b.zoom = 'denyut';
      else if (r < 0.22) b.zoom = 'masuk';
      else if (r < 0.4) b.zoom = 'keluar';
      else if (r < 0.48) b.zoom = 'miring';
      else b.zoom = 'diam';
    }
    if (b.efek && !EFEK[b.efek]) delete b.efek;
    return b;
  });
}


// ============ Batu keramat (tanda rumah ghaib di siang hari) ============
/** Paling banyak batu keramat di video (kavling Blok Rawa terdekat). */
export const BATU_MAKS = 40;
/** Detik munculnya batu ke-k dari n batu baru dalam adegan sepanjang `lama`: makin lama makin cepat (plop… plop.plop.plop).
 *  Dipakai panggung.ts (gambar) dan rekam/musik.mjs (bunyi plop), jadi selalu pas. */
export function saatBatu(k: number, n: number, lama: number) {
  const mulai = 0.35, akhir = Math.max(mulai + 0.4, lama - 0.7);
  return mulai + Math.pow((k + 0.5) / Math.max(1, n), 0.62) * (akhir - mulai);
}
