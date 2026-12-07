// Arwah lain yang sedang online, lewat Supabase Realtime (Presence + Broadcast). Tidak menulis ke tabel apa pun.
// Yang dikirim hanya wujud, level tampilan, nomor acak 3 angka, posisi, dan id kartu: tanpa username atau nama ketikan.
// Nama dan status di peta diambil dari database (penghuni.ts), bukan dari kiriman ini.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './db';
import { LUAS } from './pinggiran';
import { hantuById, type HantuId } from './hantu';

/** r = 1: sedang di Lapangan Gentayangan (x, z relatif ke pusat lapangan) */
export interface ArwahLain { id: string; wujud: HantuId | null; level: 1 | 2; kode: number; kartu: string | null; x: number; z: number; r: 0 | 1 }
interface Kirim { w: string | null; l?: number; k: number; a?: string | null; x: number; z: number; r?: number; t: number }

/** Batas per ruang menjaga HP tetap lancar dan kuota pesan Supabase tetap hemat. */
export const MAKS_RUANG = 15;
const JUMLAH_RUANG = 10;
/** Anggaran pesan per detik untuk satu ruang (paket gratis: 100 per detik untuk seluruh project). */
const ANGGARAN = 60;

const angka = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-LUAS, Math.min(LUAS, v)) : null);

/** Data dari pengunjung lain tidak dipercaya: yang bentuknya aneh dibuang. */
function periksa(id: string, d: Partial<Kirim> | undefined): ArwahLain | null {
  const x = angka(d?.x), z = angka(d?.z);
  if (!d || x === null || z === null) return null;
  const k = Number.isInteger(d.k) && d.k! >= 100 && d.k! <= 999 ? d.k! : 100;
  return { id, wujud: hantuById(typeof d.w === 'string' ? d.w : null)?.id ?? null, level: d.l === 2 ? 2 : 1, kode: k, kartu: typeof d.a === 'string' && /^[0-9a-f-]{36}$/.test(d.a) ? d.a : null, x, z, r: d.r === 1 ? 1 : 0 };
}

export function pasangDaring(cb: {
  posisi: () => { x: number; z: number; r?: 0 | 1 };
  daftar: (lain: ArwahLain[]) => void;
  gerak: (id: string, x: number, z: number, r: 0 | 1) => void;
  jumlah: (n: number | null) => void;
  /** seseorang baru mengganti statusnya */
  kabar: () => void;
  /** ada pesan obrolan baru */
  obrolan?: () => void;
}) {
  const saya = crypto.randomUUID();
  const kode = 100 + Math.floor(Math.random() * 900);
  const masuk = Date.now();
  let wujud: HantuId | null = null;
  let level: 1 | 2 = 1;
  let kartu: string | null = null;
  let lain: ArwahLain[] = [];
  let kanal: RealtimeChannel | null = null;
  let ruang = 1;
  let orang = 1;
  let tersambung = false;
  let akhir = { x: NaN, z: NaN };
  let kirimTerakhir = 0;
  let paksa = false;
  let jedaSembunyi: number | undefined;
  let coba = 0;

  const isi = (): Kirim => {
    const p = cb.posisi();
    return { w: wujud, l: level, k: kode, a: kartu, x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: p.r ?? 0, t: masuk };
  };

  function sinkron(k: RealtimeChannel) {
    const semua = Object.entries(k.presenceState<Kirim>()).map(([id, v]) => ({ id, d: v[v.length - 1] }));
    semua.sort((a, b) => (Number(a.d?.t) || 0) - (Number(b.d?.t) || 0) || (a.id < b.id ? -1 : 1));
    const urutan = semua.findIndex(o => o.id === saya);
    if (urutan >= MAKS_RUANG && ruang < JUMLAH_RUANG) { // ruang penuh: yang datang terakhir pindah
      ruang++;
      sambung();
      return;
    }
    lain = semua.filter(o => o.id !== saya).slice(0, MAKS_RUANG - 1).map(o => periksa(o.id, o.d)).filter(o => o !== null);
    orang = lain.length + 1;
    cb.daftar(lain);
    cb.jumlah(orang);
  }

  function putus() {
    tersambung = false;
    const k = kanal;
    kanal = null;
    if (k) void supabase!.removeChannel(k);
    lain = [];
    cb.daftar([]);
    cb.jumlah(null);
  }

  function sambung() {
    if (!supabase) return;
    if (kanal) putus();
    const k = supabase.channel(`desa-${ruang}`, { config: { presence: { key: saya }, broadcast: { self: false } } });
    kanal = k;
    k.on('presence', { event: 'sync' }, () => { if (kanal === k) sinkron(k); })
      .on('presence', { event: 'join' }, ({ key }) => { if (key !== saya) paksa = true; }) // beri tahu posisi terbaru ke pendatang
      .on('broadcast', { event: 'g' }, ({ payload }) => {
        const x = angka(payload?.x), z = angka(payload?.z);
        if (kanal === k && typeof payload?.i === 'string' && x !== null && z !== null) cb.gerak(payload.i, x, z, payload?.r === 1 ? 1 : 0);
      })
      .on('broadcast', { event: 'u' }, () => { if (kanal === k) cb.kabar(); })
      .on('broadcast', { event: 'o' }, () => { if (kanal === k) cb.obrolan?.(); })
      .subscribe(status => {
        if (kanal !== k) return;
        if (status === 'SUBSCRIBED') { tersambung = true; coba = 0; void k.track(isi()); }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          putus();
          if (coba++ < 4) setTimeout(() => { if (!kanal && !document.hidden) sambung(); }, 5000 * coba); // peta tetap jalan tanpa daring
        }
      });
  }

  setInterval(() => {
    if (!tersambung || !kanal || orang < 2) return;
    const jeda = Math.max(400, ((orang * orang) / ANGGARAN) * 1000 * ruang);
    const p = cb.posisi();
    const pindah = !(Math.hypot(p.x - akhir.x, p.z - akhir.z) < 0.15);
    if ((!pindah && !paksa) || Date.now() - kirimTerakhir < jeda) return;
    kirimTerakhir = Date.now();
    paksa = false;
    akhir = { x: p.x, z: p.z };
    void kanal.send({ type: 'broadcast', event: 'g', payload: { i: saya, x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: p.r ?? 0 } });
  }, 200);

  // Sendirian di ruang lanjutan: coba kembali ke ruang 1, siapa tahu sudah lengang
  setInterval(() => {
    if (tersambung && ruang > 1 && orang < 2) { ruang = 1; sambung(); }
  }, 45_000);

  // Tab yang lama disembunyikan melepas sambungan, supaya tidak memakan kuota 200 sambungan
  document.addEventListener('visibilitychange', () => {
    clearTimeout(jedaSembunyi);
    if (document.hidden) jedaSembunyi = window.setTimeout(putus, 20_000);
    else if (!kanal) { coba = 0; ruang = 1; sambung(); }
  });

  if (supabase && !document.hidden) sambung();
  return {
    /** minta arwah lain di ruang ini mengambil status terbaru */
    kabari() { if (tersambung && kanal && orang > 1) void kanal.send({ type: 'broadcast', event: 'u', payload: {} }); },
    /** minta arwah lain di ruang ini mengambil obrolan terbaru (isi pesannya tetap dari database) */
    kabariObrolan() { if (tersambung && kanal && orang > 1) void kanal.send({ type: 'broadcast', event: 'o', payload: {} }); },
    /** baru lewat gapura: kabari arwah lain segera (posisi dan wilayah baru) */
    pindahWilayah() { paksa = true; if (tersambung && kanal) void kanal.track(isi()); },
    setWujud(w: HantuId | null, l: 1 | 2, id: string | null = null) {
      if (w === wujud && l === level && id === kartu) return;
      kartu = id;
      wujud = w;
      level = l;
      if (tersambung && kanal) void kanal.track(isi());
    },
  };
}
