// Acara mengikuti tanggal WIB asli. Menambah acara baru: tambahkan pengecekan di acaraKini, lalu hiasannya di dekorasi.ts.
export interface Tanggal { th: number; bln: number; tgl: number }
export interface Acara {
  natal: boolean;
  /** tahun yang sedang disambut, null di luar 31 Des - 1 Jan */
  tahunBaru: number | null;
  /** 0 = tanpa kembang api, 1 = paling ramai (tengah malam pergantian tahun) */
  kembangApi: number;
  /** pengganti kalimat di papan desa */
  kabar: string | null;
}

const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });

/** Tanggal WIB. Saat `npm run dev`, bisa dipaksa lewat ?tanggal=2026-12-31 untuk uji coba. */
export function tanggalWib(d = new Date()): Tanggal {
  let teks = fmt.format(d);
  if (import.meta.env.DEV) {
    const uji = new URLSearchParams(location.search).get('tanggal');
    if (uji && /^\d{4}-\d{2}-\d{2}$/.test(uji)) teks = uji;
  }
  const [th, bln, tgl] = teks.split('-').map(Number);
  return { th, bln, tgl };
}

const sisa = (jam: number) => {
  const menit = Math.max(1, Math.ceil((24 - jam) * 60));
  return menit >= 60 ? `${Math.floor(menit / 60)} jam ${menit % 60} menit` : `${menit} menit`;
};

export function acaraKini(jam: number, t: Tanggal = tanggalWib()): Acara {
  const malamTahunBaru = t.bln === 12 && t.tgl === 31, tahunBaru = t.bln === 1 && t.tgl === 1;
  const natal = t.bln === 12; // musim salju angker sepanjang Desember
  let kembangApi = 0;
  if (malamTahunBaru) kembangApi = jam >= 23.5 ? 1 : jam >= 20 ? 0.35 : jam >= 18 ? 0.12 : 0;
  if (tahunBaru) kembangApi = jam < 0.75 ? 1 : jam < 3 ? 0.3 : 0;

  let kabar: string | null = null;
  if (malamTahunBaru) kabar = jam >= 18 ? `Menuju ${t.th + 1}: ${sisa(jam)} lagi. Kembang api mulai dinyalakan.` : `Nanti malam tahun baru. Mbah Kunci sudah menyiapkan kembang api.`;
  else if (tahunBaru) kabar = `Selamat Tahun Baru ${t.th}! Desa masih berdiri. Pak Bono gagal lagi.`;
  else if (natal) kabar = t.tgl === 24 || t.tgl === 25
    ? 'Selamat Natal bagi yang merayakan. Salju turun di desa, entah dari mana. Manusia saljunya dari tadi melihat ke sini.'
    : t.tgl > 25
      ? 'Salju masih turun. Kado di bawah pohon Natal belum ada yang berani membuka.'
      : 'Salju turun di desa. Kata Mbah Kunci ini salju kiriman, jangan ditanya dari mana. Kado di alun-alun jangan dibuka.';
  return { natal, tahunBaru: malamTahunBaru ? t.th + 1 : tahunBaru ? t.th : null, kembangApi, kabar };
}
