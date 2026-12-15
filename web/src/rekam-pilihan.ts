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
  mundur: 'video diputar mundur seperti kaset dengan tulisan BEBERAPA SAAT SEBELUMNYA (sesudah cuplikan pembuka)',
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

// ── Editing gaya baru (Kumpul Arwah): panel ilustrasi 2D, hitung mundur, cap, freeze-frame, kilas mundur ──
// Waktu-waktu di bawah dipakai bersama oleh gambar (src/rekam-panel.ts) dan efek suara (rekam/musik.mjs).

/** Gaya panel ilustrasi 2D layar penuh: kapur = papan tulis (gambar tergambar sendiri), kelir = layar wayang kulit, komik = panel komik. */
export const GAYA_PANEL = ['kapur', 'kelir', 'komik'] as const;
export type GayaPanel = typeof GAYA_PANEL[number];
/** Gerak gambar di panel: masuk = muncul biasa; sisanya terjadi di tengah adegan (lihat saatAksiPanel). */
export const GERAK_PANEL = {
  masuk: 'muncul biasa',
  goyang: 'bergoyang terus (gelisah, lucu)',
  lompat: 'melompat-lompat (senang, heboh)',
  serang: 'menerjang ke tengah (bertarung, menyerang)',
  hilang: 'lenyap jadi asap (menghilang, dikutuk, mati)',
  jatuh: 'roboh jatuh (kalah, tumbang)',
  besar: 'membesar pelan (makin kuat, raksasa, gunung tumbuh)',
} as const;
export type GerakPanel = keyof typeof GERAK_PANEL;
/** Latar panel. kelir: siluet bayangan di layar; komik: warna latar. */
export const LATAR_KELIR = ['kosong', 'gunungan', 'gunung', 'gunung_api', 'istana', 'hutan', 'laut', 'danau', 'rumah'] as const;
export const LATAR_KOMIK = { malam: ['#2b2453', '#463a86'], kamar: ['#5a3d7a', '#8a63b5'], hutan: ['#1f4d3a', '#2f7a56'], kuburan: ['#3a3f52', '#5d6680'], kota: ['#1e3d6b', '#2f63a8'], siang: ['#ffb84d', '#ffd98a'] } as const;
export type LatarKomik = keyof typeof LATAR_KOMIK;

export const PANEL_BUKA = 0.45;
/** Detik (sejak adegan mulai) gambar ke-k dari n muncul di panel. */
export const saatPanel = (k: number, n: number, detik: number) => PANEL_BUKA + 0.15 + k * Math.min(1.1, Math.max(0.55, (detik - 1.8) / Math.max(1, n)));
/** Detik gerak tengah adegan (serang, hilang, jatuh) untuk gambar ke-k. */
export const saatAksiPanel = (k: number, n: number, detik: number) => Math.max(saatPanel(k, n, detik) + 0.9, detik * 0.62);
/** Lama gambar kapur tergambar. */
export const LAMA_KAPUR = 0.9;

/** Tiga ketukan hitung mundur 3-2-1. */
export const saatHitung = (detik: number) => [0, 1, 2].map(k => 0.3 + k * Math.max(0.65, (detik - 0.8) / 3));
export const SAAT_CAP = 0.35;
/** Freeze-frame lucu di 1,6 detik terakhir adegan. */
export const LAMA_BEKU = 1.6;
export const saatBeku = (detik: number) => Math.max(0.4, detik - LAMA_BEKU);
