// Gambar ilustrasi untuk video (gaya stiker): digambar dengan kode, jadi gratis dan gayanya seragam.
// Nama-nama di sini juga dipakai bot Telegram (supabase/functions/telegram, GAMBAR) saat menyusun rencana video.
import { WAYANG } from './rekam-wayang';
const G = '#1a1226'; // garis tepi
const garis = `stroke="${G}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
const judul = `font-family="Luckiest Guy, Fredoka, sans-serif"`;
const aman = (t: string) => t.replace(/[<>&"]/g, '');

/** Isi SVG (viewBox 0 0 200 200). `label` hanya dipakai gambar yang menaruh tulisan di dalamnya. */
export const GAMBAR: Record<string, (label: string) => string> = {
  otak: () => `
    <path d="M100 40 c-20-16-52-8-56 16 c-24 4-30 34-14 48 c-10 20 6 44 30 40 c8 18 32 20 40 6 c8 14 32 12 40-6 c24 4 40-20 30-40 c16-14 10-44-14-48 c-4-24-36-32-56-16z" fill="#ffb3c7" ${garis}/>
    <path d="M100 42 V150 M64 72 q14 8 8 24 M136 72 q-14 8-8 24 M58 118 q16-6 24 6 M142 118 q-16-6-24 6" fill="none" ${garis} stroke-width="5"/>
    <circle cx="160" cy="34" r="16" fill="#ffe066" ${garis} stroke-width="4"/><path d="M160 24 v12 M160 42 v2" ${garis} stroke-width="5"/>`,
  kasur: () => `
    <rect x="20" y="110" width="160" height="40" rx="10" fill="#9fd3ff" ${garis}/>
    <rect x="28" y="92" width="46" height="26" rx="12" fill="#fff" ${garis}/>
    <path d="M70 106 h104 v8 H70z" fill="#c9b8ff" ${garis} stroke-width="5"/>
    <path d="M24 150 v22 M176 150 v22" ${garis}/>
    <text x="120" y="74" ${judul} font-size="30" fill="#7f77dd">Z</text><text x="146" y="52" ${judul} font-size="24" fill="#7f77dd">z</text><text x="164" y="34" ${judul} font-size="18" fill="#7f77dd">z</text>`,
  kalender: l => `
    <rect x="30" y="40" width="140" height="135" rx="16" fill="#fff" ${garis}/>
    <path d="M30 58 a18 18 0 0 1 18-18 h104 a18 18 0 0 1 18 18 v22 H30z" fill="#ff5d73" ${garis}/>
    <rect x="58" y="24" width="14" height="32" rx="7" fill="#ffe066" ${garis}/>
    <rect x="128" y="24" width="14" height="32" rx="7" fill="#ffe066" ${garis}/>
    <text x="100" y="153" text-anchor="middle" ${judul} font-size="${aman(l).length > 2 ? 46 : 66}" fill="${G}">${aman(l).slice(0, 4) || '30'}</text>`,
  buldoser: () => `
    <path d="M10 98 q14 36 0 76 h20 v-76z" fill="#c9c2d6" ${garis}/>
    <path d="M30 128 L52 120" ${garis}/>
    <path d="M48 140 V100 h52 l10-36 h40 v76z" fill="#ffcc33" ${garis}/>
    <rect x="114" y="72" width="28" height="30" rx="5" fill="#9fe0ff" ${garis} stroke-width="4"/>
    <rect x="72" y="76" width="11" height="24" fill="#3a3346" ${garis} stroke-width="4"/>
    <circle cx="80" cy="56" r="9" fill="#d8d3e3"/><circle cx="92" cy="40" r="12" fill="#e9e5f0"/>
    <rect x="38" y="138" width="130" height="38" rx="19" fill="#3a3346" ${garis}/>
    <circle cx="60" cy="157" r="10" fill="#8a8299"/><circle cx="103" cy="157" r="10" fill="#8a8299"/><circle cx="146" cy="157" r="10" fill="#8a8299"/>`,
  papan: () => `
    <rect x="92" y="112" width="16" height="78" fill="#8b5a2b" ${garis}/>
    <rect x="16" y="38" width="168" height="84" rx="10" fill="#fff6d8" ${garis}/>
    <text x="100" y="66" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="15" fill="#6c5a3a">GRIYA MULUS</text>
    <text x="100" y="105" text-anchor="middle" ${judul} font-size="34" fill="#e63946">DIGUSUR!</text>`,
  kunci: () => `
    <g transform="rotate(-32 100 100)">
      <rect x="84" y="88" width="98" height="20" rx="6" fill="#ffcc33" ${garis}/>
      <rect x="146" y="104" width="13" height="26" fill="#ffcc33" ${garis}/>
      <rect x="165" y="104" width="13" height="20" fill="#ffcc33" ${garis}/>
      <circle cx="56" cy="98" r="36" fill="#ffcc33" ${garis}/>
      <circle cx="56" cy="98" r="14" fill="${G}"/>
    </g>`,
  sendal: () => `
    <g transform="rotate(-14 70 105)"><ellipse cx="70" cy="105" rx="32" ry="70" fill="#c47a3a" ${garis}/>
      <path d="M46 96 Q70 58 94 96" fill="none" stroke="${G}" stroke-width="18" stroke-linecap="round"/>
      <path d="M46 96 Q70 58 94 96" fill="none" stroke="#2a9d8f" stroke-width="9" stroke-linecap="round"/></g>
    <g transform="rotate(12 134 112)"><ellipse cx="134" cy="112" rx="32" ry="70" fill="#c47a3a" ${garis}/>
      <path d="M110 103 Q134 65 158 103" fill="none" stroke="${G}" stroke-width="18" stroke-linecap="round"/>
      <path d="M110 103 Q134 65 158 103" fill="none" stroke="#2a9d8f" stroke-width="9" stroke-linecap="round"/></g>`,
  peta: () => `
    <path d="M16 50 L70 34 L130 54 L184 38 V160 L130 176 L70 156 L16 172Z" fill="#f4e3b5" ${garis}/>
    <path d="M70 34 V156 M130 54 V176" ${garis} stroke-width="4"/>
    <path d="M32 146 Q66 100 98 122 T150 82" fill="none" stroke="#8b5a2b" stroke-width="5" stroke-dasharray="9 9" stroke-linecap="round"/>
    <path d="M136 66 L164 94 M164 66 L136 94" stroke="${G}" stroke-width="16" stroke-linecap="round"/>
    <path d="M136 66 L164 94 M164 66 L136 94" stroke="#e63946" stroke-width="9" stroke-linecap="round"/>`,
  hp: l => `
    <rect x="52" y="12" width="96" height="176" rx="20" fill="#2b2140" ${garis}/>
    <rect x="61" y="30" width="78" height="140" rx="9" fill="#fff"/>
    <rect x="67" y="52" width="66" height="36" rx="11" fill="#7affd0" ${garis} stroke-width="3"/>
    <text x="100" y="77" text-anchor="middle" ${judul} font-size="${Math.min(18, Math.floor(110 / Math.max(4, aman(l).length)))}" fill="${G}">${aman(l).slice(0, 9) || 'ARWAH'}</text>
    <rect x="67" y="98" width="52" height="14" rx="7" fill="#e6e1ef"/><rect x="67" y="118" width="40" height="14" rx="7" fill="#e6e1ef"/>
    <path d="M110 150 c-8-8-18 0-10 8 l10 9 l10-9 c8-8-2-16-10-8z" fill="#ff5d73"/>`,
  kartu: () => `
    <rect x="20" y="46" width="160" height="112" rx="14" fill="#2b2140" ${garis}/>
    <path d="M44 132 V104 a20 20 0 0 1 40 0 V132 l-7-6 -6 6 -7-6 -7 6 -6-6z" fill="#e8fff6" ${garis} stroke-width="3"/>
    <circle cx="57" cy="104" r="3.5" fill="${G}"/><circle cx="71" cy="104" r="3.5" fill="${G}"/>
    <text x="96" y="86" font-family="Fredoka, sans-serif" font-weight="700" font-size="15" fill="#7affd0">KARTU</text>
    <text x="96" y="104" font-family="Fredoka, sans-serif" font-weight="700" font-size="15" fill="#7affd0">ARWAH</text>
    <rect x="96" y="114" width="64" height="8" rx="4" fill="#5b4b7d"/><rect x="96" y="128" width="44" height="8" rx="4" fill="#5b4b7d"/>`,
  lentera: () => `
    <circle cx="100" cy="118" r="80" fill="#ffcc66" opacity="0.28"/>
    <path d="M100 8 V34" ${garis}/>
    <path d="M70 52 L80 34 h40 l10 18z" fill="#3a3346" ${garis}/>
    <rect x="66" y="52" width="68" height="100" rx="14" fill="#ffd56b" ${garis}/>
    <path d="M100 74 q16 22 0 44 q-16-22 0-44z" fill="#ff8a3d"/>
    <rect x="60" y="150" width="80" height="18" rx="6" fill="#3a3346" ${garis}/>`,
  hantu: () => `
    <path d="M48 176 V96 a52 52 0 0 1 104 0 V176 l-17-14 -18 14 -17-14 -17 14 -18-14z" fill="#f4fbff" ${garis}/>
    <ellipse cx="82" cy="98" rx="9" ry="13" fill="${G}"/><ellipse cx="118" cy="98" rx="9" ry="13" fill="${G}"/>
    <ellipse cx="68" cy="120" rx="9" ry="5" fill="#ffb3c1"/><ellipse cx="132" cy="120" rx="9" ry="5" fill="#ffb3c1"/>
    <ellipse cx="100" cy="128" rx="8" ry="10" fill="${G}"/>`,
  nisan: () => `
    <path d="M52 176 V86 a48 48 0 0 1 96 0 V176z" fill="#b9b4c7" ${garis}/>
    <text x="100" y="120" text-anchor="middle" ${judul} font-size="34" fill="#6c6680">RIP</text>
    <path d="M18 180 q12-22 24 0 q12-22 24 0 q12-22 24 0 q12-22 24 0 q12-22 24 0 q12-22 24 0 q12-22 24 0z" fill="#6cc46c" ${garis} stroke-width="4"/>`,
  uang: () => `
    <path d="M100 58 C38 70 26 178 100 178 C174 178 162 70 100 58Z" fill="#9ccc65" ${garis}/>
    <path d="M76 46 L100 62 L124 46 L114 34 L100 46 L86 34Z" fill="#9ccc65" ${garis}/>
    <rect x="80" y="56" width="40" height="12" rx="5" fill="#c47a3a" ${garis} stroke-width="4"/>
    <text x="100" y="140" text-anchor="middle" ${judul} font-size="44" fill="#2d6a2f">Rp</text>`,
  jam: () => `
    <circle cx="56" cy="50" r="20" fill="#ff5d73" ${garis}/><circle cx="144" cy="50" r="20" fill="#ff5d73" ${garis}/>
    <path d="M62 168 L52 186 M138 168 L148 186" ${garis}/>
    <circle cx="100" cy="112" r="64" fill="#ff5d73" ${garis}/>
    <circle cx="100" cy="112" r="49" fill="#fff" ${garis} stroke-width="4"/>
    <text x="100" y="82" text-anchor="middle" ${judul} font-size="16" fill="${G}">12</text>
    <path d="M100 112 V74 M100 112 L104 84" ${garis} stroke-width="7"/>
    <circle cx="100" cy="112" r="6" fill="${G}"/>`,
  ledakan: l => {
    const titik = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2, r = i % 2 ? 58 : 92;
      return `${(100 + Math.cos(a) * r).toFixed(1)},${(100 + Math.sin(a) * r * 0.86).toFixed(1)}`;
    }).join(' ');
    const t = aman(l).slice(0, 8) || 'DOR!';
    return `<polygon points="${titik}" fill="#ffe066" ${garis}/>
      <text x="100" y="${100 + (t.length > 5 ? 11 : 16)}" text-anchor="middle" ${judul} font-size="${t.length > 5 ? 32 : 46}" fill="#e63946" stroke="${G}" stroke-width="5" paint-order="stroke">${t}</text>`;
  },
  kucing: () => `
    <path d="M140 170 q48 0 40-50 q-4-20 -16-14 q8 10 4 30 q-6 24 -30 24z" fill="#2b2433" ${garis} stroke-width="5"/>
    <ellipse cx="100" cy="146" rx="46" ry="38" fill="#2b2433" ${garis} stroke-width="5"/>
    <path d="M62 64 L70 26 L92 52 Z M138 64 L130 26 L108 52 Z" fill="#2b2433" ${garis} stroke-width="5"/>
    <circle cx="100" cy="84" r="42" fill="#2b2433" ${garis} stroke-width="5"/>
    <ellipse cx="82" cy="82" rx="11" ry="12" fill="#ffe066"/><ellipse cx="118" cy="82" rx="11" ry="12" fill="#ffe066"/>
    <ellipse cx="82" cy="82" rx="3" ry="10" fill="${G}"/><ellipse cx="118" cy="82" rx="3" ry="10" fill="${G}"/>
    <path d="M94 100 l6 5 l6-5" fill="none" stroke="#ff8fab" stroke-width="3" stroke-linecap="round"/>`,
  helm: () => `
    <path d="M40 132 a60 60 0 0 1 120 0z" fill="#ffcc33" ${garis}/>
    <rect x="91" y="72" width="18" height="60" rx="6" fill="#ffdb66" ${garis} stroke-width="4"/>
    <rect x="22" y="128" width="156" height="22" rx="11" fill="#ffcc33" ${garis}/>`,
  ...WAYANG, // set wayang untuk kartu Dongeng Mbah (rekam-wayang.ts)
  tanya: () => `<text x="100" y="168" text-anchor="middle" ${judul} font-size="170" fill="#7affd0" stroke="${G}" stroke-width="10" paint-order="stroke">?</text>`,
};

/** Gambar yang menaruh label di dalam gambarnya sendiri (tidak perlu pita tulisan di bawahnya). */
export const LABEL_DALAM = ['kalender', 'hp', 'ledakan'];
/** Gambar yang bergoyang cepat (mesin menyala, jam berdering). */
export const GAMBAR_BERGETAR = ['buldoser', 'jam', 'ledakan'];

export const svgGambar = (nama: string, label = '') =>
  `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${(GAMBAR[nama] ?? GAMBAR.tanya)(label)}</svg>`;
