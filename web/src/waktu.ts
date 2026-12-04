// Jam desa mengikuti waktu asli WIB, apa pun zona waktu HP pengunjung.
export type FaseId = 'pagi' | 'siang' | 'sore' | 'malam' | 'dini';
export interface Fase { id: FaseId; nama: string; mulai: number; kabar: string }

export const FASE: Fase[] = [
  { id: 'dini', nama: 'Dini hari', mulai: 0, kabar: 'Jam paling angker. Yang masih bangun, hati-hati.' },
  { id: 'pagi', nama: 'Pagi', mulai: 5, kabar: 'Para hantu mulai mengantuk. Cek spot baru semalam.' },
  { id: 'siang', nama: 'Siang', mulai: 10, kabar: 'Pak Bono sedang survei. Semua hantu menyamar!' },
  { id: 'sore', nama: 'Sore', mulai: 15, kabar: 'Pak Bono pulang. Mbah Kunci menyalakan lentera.' },
  { id: 'malam', nama: 'Malam', mulai: 18, kabar: 'Semua hantu keluar. Waktunya menakuti.' },
];

export const faseDari = (jam: number): Fase => [...FASE].reverse().find(f => jam >= f.mulai) ?? FASE[0];

const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** Jam WIB desimal (13.5 = 13.30). Saat `npm run dev`, bisa dipaksa lewat ?jam=13.5 untuk uji coba. */
export function jamWib(d = new Date()): number {
  if (import.meta.env.DEV) {
    const uji = new URLSearchParams(location.search).get('jam');
    if (uji !== null && uji !== '' && Number.isFinite(Number(uji))) return ((Number(uji) % 24) + 24) % 24;
  }
  const [h, m] = fmt.format(d).split(':').map(Number);
  return h + m / 60;
}

export const tulisJam = (jam: number) => {
  const menit = Math.round(jam * 60);
  return `${String(Math.floor(menit / 60) % 24).padStart(2, '0')}.${String(menit % 60).padStart(2, '0')}`;
};
