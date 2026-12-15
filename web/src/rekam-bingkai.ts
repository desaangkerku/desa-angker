// Bingkai penjelasan: kartu berbingkai di bagian atas layar berisi judul, ilustrasi bertahap, keterangan, dan sumber
// (gaya video edukasi), sementara tokoh tetap bercerita di bawahnya. Bingkai tetap di layar selama adegan berturut-turut
// memakainya; isinya saja yang berganti.
import { svgGambar, LABEL_DALAM } from './rekam-gambar';

export interface Bingkai {
  /** tulisan kecil di bilah atas bingkai, misalnya "Kelas Mbah" */
  label?: string;
  /** judul besar; *kata* = disorot */
  judul: string;
  /** ilustrasi yang muncul satu per satu dari kiri ke kanan (nama gambar stiker, lihat rekam-gambar.ts) */
  isi?: { nama: string; label?: string }[];
  /** penghubung antar-ilustrasi: panah (lalu), silang (tidak nyambung), tambah (dan) */
  sambung?: 'panah' | 'silang' | 'tambah';
  /** satu kalimat penjelasan di bawah ilustrasi */
  keterangan?: string;
  /** sumber fakta, tulisan kecil di kaki bingkai */
  sumber?: string;
}

const aman = (s: string) => s.replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]!));
const sorot = (s: string) => aman(s).replace(/\*([^*]+)\*/g, '<mark>$1</mark>').replace(/\n/g, '<br>');
const halus = (x: number) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };
const pegas = (x: number) => { // sedikit kelewatan lalu kembali (pop)
  const v = Math.min(1, Math.max(0, x));
  return 1 + 2.2 * Math.pow(v - 1, 3) + 1.2 * Math.pow(v - 1, 2);
};

const PENGHUBUNG = {
  panah: '<svg viewBox="0 0 60 40"><path d="M6 20 H44" stroke="#140b1f" stroke-width="7" stroke-linecap="round"/><path d="M36 8 L52 20 L36 32" fill="none" stroke="#140b1f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  silang: '<svg viewBox="0 0 60 40"><path d="M6 20 H54" stroke="#140b1f" stroke-width="6" stroke-dasharray="7 7" stroke-linecap="round"/><circle cx="30" cy="20" r="15" fill="#ff5d73" stroke="#140b1f" stroke-width="5"/><path d="M24 14 L36 26 M36 14 L24 26" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>',
  tambah: '<svg viewBox="0 0 60 40"><circle cx="30" cy="20" r="15" fill="#ffe066" stroke="#140b1f" stroke-width="5"/><path d="M30 12 V28 M22 20 H38" stroke="#140b1f" stroke-width="5" stroke-linecap="round"/></svg>',
};

export class BingkaiGerak {
  private el = document.getElementById('rekam-bingkai')!;
  private ada = false;
  private masuk = -99;
  private ganti = -99;
  private keluar = -99;
  private potong: HTMLElement[] = [];

  /** dipanggil saat adegan berganti; w = waktu video (detik) */
  isi(b: Bingkai | undefined, w: number, langkah: number, total: number) {
    if (!b) {
      if (this.ada) { this.ada = false; this.keluar = w; }
      document.body.classList.remove('ada-bingkai');
      return;
    }
    if (!this.ada) { this.masuk = w; this.el.hidden = false; }
    this.ada = true;
    this.ganti = w;
    document.body.classList.add('ada-bingkai');
    const isi = b.isi ?? [];
    const sambung = PENGHUBUNG[b.sambung ?? 'panah'];
    this.el.innerHTML = `
      <div class="bilah"><span class="lampu"></span><b>${aman(b.label ?? 'Kelas Mbah')}</b><i>${total > 1 ? `${langkah}/${total}` : ''}</i></div>
      <div class="badan">
        <h2 class="potong">${sorot(b.judul)}</h2>
        ${isi.length ? `<div class="deret">${isi.map((g, k) => `${k ? `<div class="sambung potong">${sambung}</div>` : ''}
          <figure class="potong">${svgGambar(g.nama, g.label ?? '')}${g.label && !LABEL_DALAM.includes(g.nama) ? `<figcaption>${aman(g.label)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
        ${b.keterangan ? `<p class="ket potong">${sorot(b.keterangan)}</p>` : ''}
        ${b.sumber ? `<small class="potong">Sumber: ${aman(b.sumber)}</small>` : ''}
      </div>`;
    this.potong = [...this.el.querySelectorAll<HTMLElement>('.potong')];
  }

  /** 0..1: seberapa jauh tokoh perlu digeser ke bawah layar supaya tidak tertutup bingkai */
  turun(w: number) {
    return this.ada ? halus((w - this.masuk) / 0.45) : 1 - halus((w - this.keluar) / 0.35);
  }

  gerak(w: number) {
    if (!this.ada && w - this.keluar > 0.4) { this.el.hidden = true; return; }
    const datang = this.ada ? pegas((w - this.masuk) / 0.45) : 1 - halus((w - this.keluar) / 0.3);
    this.el.style.opacity = String(Math.min(1, Math.max(0, this.ada ? (w - this.masuk) / 0.2 : datang)).toFixed(3));
    this.el.style.transform = `translateY(${((1 - datang) * -40).toFixed(1)}px) scale(${(0.86 + 0.14 * datang).toFixed(4)})`;
    // isi muncul berurutan: judul, lalu ilustrasi satu per satu, lalu keterangan
    const mulai = w - this.ganti - (w - this.masuk < 0.5 ? 0.25 : 0.05);
    this.potong.forEach((e, k) => {
      const p = pegas((mulai - k * 0.38) / 0.4);
      e.style.opacity = String(Math.min(1, Math.max(0, (mulai - k * 0.38) / 0.15)).toFixed(3));
      e.style.transform = e.tagName === 'FIGURE' ? `scale(${(0.4 + 0.6 * p).toFixed(4)}) rotate(${(Math.sin(w * 2.2 + k) * 2).toFixed(2)}deg)` : `translateY(${((1 - p) * 14).toFixed(1)}px)`;
    });
  }
}
