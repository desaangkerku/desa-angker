// Ikon vektor (SVG) untuk menu dan tombol. Warnanya mengikuti warna teks tombol.
const svg = (isi: string) =>
  `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${isi}</svg>`;
const titik = (x: number, y: number, r = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const speaker = '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>';

export const IKON = {
  /** peta lipat */
  peta: svg('<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20z"/><path d="M9 4v13.5M15 6.5V20"/>'),
  /** gulungan pengumuman */
  kabar: svg('<path d="M7 17V5.5A2.5 2.5 0 0 0 4.5 3H16a2.5 2.5 0 0 1 2.5 2.5V14"/><path d="M4.5 3A2.5 2.5 0 0 0 2 5.5V8h5"/><path d="M7 17v1.5A2.5 2.5 0 0 0 9.5 21h10a2.5 2.5 0 0 0 2.5-2.5V17H12v1.5A2.5 2.5 0 0 1 9.5 21"/><path d="M10.5 7.5h5M10.5 11h5"/>'),
  /** kartu identitas berfoto arwah */
  kartu: svg(`<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M6 15.5v-4a2.5 2.5 0 0 1 5 0v4l-1.25-1-1.25 1-1.25-1z"/><path d="M14.5 10h3.5M14.5 14h3.5"/>`),
  /** rumah-rumah kampung */
  blok: svg('<path d="M2.5 12 8 7l5.5 5"/><path d="M4 11v8.5h8V11"/><path d="M8 19.5V16"/><path d="M11 7.5 15.5 4l6 5"/><path d="M20 8v11.5h-8"/><path d="M16 12.5v2"/>'),
  /** gelembung obrolan */
  ngobrol: svg(`<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"/>${titik(8.5, 9.5, 1.1)}${titik(12, 9.5, 1.1)}${titik(15.5, 9.5, 1.1)}`),
  suaraNyala: svg(`${speaker}<path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18 6.5a7.8 7.8 0 0 1 0 11"/>`),
  suaraMati: svg(`${speaker}<path d="m16 9.5 5 5M21 9.5l-5 5"/>`),
  dekat: svg('<path d="M12 5v14M5 12h14"/>'),
  jauh: svg('<path d="M5 12h14"/>'),
  /** bidik: kembali ke tengah desa */
  pusat: svg(`<circle cx="12" cy="12" r="6"/><path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5"/>${titik(12, 12, 1.6)}`),
  /** papan nama tempat */
  labelNyala: svg(`<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H15l6 6-6 6H5.5A2.5 2.5 0 0 1 3 15.5z"/>${titik(15, 12, 1.4)}<path d="M6.5 12h5"/>`),
  labelMati: svg('<path d="M9.5 6H15l6 6-3.6 3.6M15 18H5.5A2.5 2.5 0 0 1 3 15.5v-7A2.5 2.5 0 0 1 5 6"/><path d="m4 3 16 18"/>'),
  /** arwah melayang maju */
  jalan: svg(`<path d="M8 20.5V10a6 6 0 0 1 12 0v10.5l-3-2.2-3 2.2-3-2.2z"/>${titik(13, 10.5, 1.1)}${titik(17, 10.5, 1.1)}<path d="M2.5 9.5H5M1.5 13.5H5M2.5 17.5H5"/>`),
};
