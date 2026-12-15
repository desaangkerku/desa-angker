// Gambar bergaya wayang untuk kartu Dongeng Mbah (tokoh menghadap samping, mahkota emas, tatahan titik, tongkat gapit).
// Digambar dengan kode (gratis, gayanya seragam). Nama-namanya juga dipakai bot Telegram (GAMBAR_DONGENG).
const G = '#1a1226';
const garis = `stroke="${G}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
const tipis = `stroke="${G}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const W = {
  emas: '#e2b23f', emasTua: '#b8862b', merah: '#b8392c', merahTua: '#8a2f24', hitam: '#2b2433', krem: '#f6e7bf',
  hijau: '#3f8a52', biru: '#4a90c8', coklat: '#8b5a2b', kulit: '#e9b98a', ungu: '#6d4c9f',
};
/** titik-titik tatahan (ukiran kulit wayang) */
const tatah = (pts: [number, number][], warna: string = W.krem) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${warna}"/>`).join('');
/** lengan berkontur: garis gelap tebal lalu warna kulit di atasnya */
const lengan = (d: string, warna: string) => `<path d="${d}" fill="none" stroke="${G}" stroke-width="15" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${warna}" stroke-width="8" stroke-linecap="round"/>`;

/** Kepala halus (satria, raja, putri) menghadap kanan. */
const kepalaHalus = (kulit: string, hidung = 134) => `
  <path d="M92 42 Q104 36 112 46 L${hidung} 62 Q122 64 114 63 Q110 72 102 76 Q90 76 86 64 Q84 50 92 42Z" fill="${kulit}" ${garis}/>
  <path d="M103 53 q6 -3 12 1" fill="none" stroke="${G}" stroke-width="3" stroke-linecap="round"/>
  <path d="M110 68 h5" stroke="${G}" stroke-width="2.5" stroke-linecap="round"/>`;

/** Tubuh wayang: tongkat gapit, lengan, badan, kain dodot bertatah, kaki. */
function tubuh(o: { kulit: string; kain: string; kain2: string; besar?: number; tangan?: string }) {
  const b = o.besar ?? 1;
  return `<g transform="translate(${100 - 100 * b} ${200 - 200 * b}) scale(${b})">
    <path d="M98 118 V200" stroke="${W.coklat}" stroke-width="5"/>
    ${lengan('M88 88 Q70 120 84 152', o.kulit)}
    <path d="M94 78 Q80 82 76 98 L80 126 H112 L116 98 Q112 82 104 78Z" fill="${o.kulit}" ${garis}/>
    <path d="M74 124 H116 L126 170 Q100 182 66 176 Z" fill="${o.kain}" ${garis}/>
    <path d="M108 128 L134 182 L116 184 Z" fill="${o.kain2}" ${tipis}/>
    ${tatah([[72, 168], [82, 172], [92, 174], [102, 174], [112, 172], [80, 140], [96, 146], [110, 140]])}
    <rect x="72" y="119" width="46" height="9" rx="3" fill="${W.emas}" ${tipis}/>
    <path d="M70 176 L62 190 H86 L86 178" fill="${o.kulit}" ${tipis}/>
    <path d="M104 182 L110 192 H136 L122 182" fill="${o.kulit}" ${tipis}/>
    ${lengan('M108 88 Q128 106 146 98', o.kulit)}
    <path d="M146 98 L150 200" stroke="${W.coklat}" stroke-width="3"/>
    <path d="M86 150 L80 200" stroke="${W.coklat}" stroke-width="3"/>
    ${o.tangan ?? ''}
    <path d="M86 82 Q98 90 110 82" fill="none" stroke="${W.emas}" stroke-width="6" stroke-linecap="round"/>
  </g>`;
}

export const WAYANG: Record<string, (label: string) => string> = {
  raja: () => tubuh({ kulit: W.emas, kain: W.merah, kain2: W.emasTua }) + kepalaHalus(W.emas) + `
    <path d="M86 44 q-18 -4 -20 12 q10 -2 14 6 q-10 6 -4 14 q8 -10 12 -14z" fill="${W.emas}" ${tipis}/>
    <path d="M84 46 L86 22 L92 30 L96 8 L102 30 L108 22 L111 45 Q98 38 84 46Z" fill="${W.emas}" ${tipis}/>
    <circle cx="96" cy="26" r="3.5" fill="${W.merah}"/><circle cx="104" cy="36" r="3" fill="${W.merah}"/><circle cx="90" cy="36" r="3" fill="${W.merah}"/>`,
  ratu: () => tubuh({ kulit: W.kulit, kain: W.ungu, kain2: W.emas }) + kepalaHalus(W.kulit, 126) + `
    <circle cx="82" cy="50" r="14" fill="${W.hitam}" ${tipis}/>
    <path d="M88 40 Q102 32 113 45 Q100 40 90 50Z" fill="${W.hitam}" ${tipis}/>
    <path d="M90 40 Q100 34 110 42" fill="none" stroke="${W.emas}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="76" cy="40" r="6" fill="${W.merah}" ${tipis}/><circle cx="76" cy="40" r="2" fill="${W.emas}"/>`,
  satria: () => tubuh({ kulit: W.hitam, kain: W.hijau, kain2: W.emas }) + kepalaHalus(W.hitam) + `
    <path d="M88 44 Q96 30 111 43 Q96 28 82 34 Q74 46 86 56Z" fill="${W.hitam}" ${tipis}/>
    <path d="M84 34 q-12 -14 4 -22 q-2 10 9 13" fill="${W.hitam}" ${tipis}/>
    <path d="M90 42 Q100 36 110 44" fill="none" stroke="${W.emas}" stroke-width="5" stroke-linecap="round"/>
    <path d="M103 53 q6 -3 12 1" fill="none" stroke="${W.krem}" stroke-width="3" stroke-linecap="round"/>`,
  resi: () => tubuh({ kulit: W.kulit, kain: W.krem, kain2: W.coklat, tangan: `<path d="M146 92 V190" stroke="${W.coklat}" stroke-width="7" stroke-linecap="round"/>` }) + kepalaHalus(W.kulit, 124) + `
    <path d="M84 47 Q84 26 104 27 Q118 31 113 47 Q98 40 84 47Z" fill="${W.krem}" ${tipis}/>
    <path d="M88 36 Q100 30 112 38" fill="none" stroke="${W.emasTua}" stroke-width="3"/>
    <path d="M102 74 Q108 94 98 110 Q90 94 90 76Z" fill="#eeeaf4" ${tipis}/>`,
  raksasa: () => tubuh({ kulit: W.merah, kain: W.hitam, kain2: W.emas, besar: 1.08 }) + `
    <path d="M78 46 Q96 22 122 34 Q144 48 146 66 Q136 70 130 68 Q126 86 108 90 Q84 90 78 72Z" fill="${W.merah}" ${garis}/>
    <path d="M78 46 q-14 -10 -6 -26 q4 10 12 8 q-4 -16 12 -20 q0 10 8 10 q2 -14 18 -8 q-6 6 0 14" fill="${W.hitam}" ${tipis}/>
    <circle cx="116" cy="52" r="10" fill="#fff" ${tipis}/><circle cx="119" cy="52" r="4.5" fill="${G}"/>
    <path d="M118 76 l4 11 l4 -11z M108 78 l3 9 l3 -9z" fill="#fff" ${tipis}/>
    <path d="M100 40 q10 -6 22 2" fill="none" stroke="${G}" stroke-width="5" stroke-linecap="round"/>`,
  naga: () => `
    <path d="M34 166 Q16 120 60 118 Q104 114 98 82 Q92 54 122 46" fill="none" stroke="${G}" stroke-width="32" stroke-linecap="round"/>
    <path d="M34 166 Q16 120 60 118 Q104 114 98 82 Q92 54 122 46" fill="none" stroke="${W.hijau}" stroke-width="20" stroke-linecap="round"/>
    <path d="M34 166 Q16 120 60 118 Q104 114 98 82 Q92 54 122 46" fill="none" stroke="${W.emas}" stroke-width="6" stroke-dasharray="2 11" stroke-linecap="round"/>
    <path d="M34 166 q-12 14 4 26 q0 -12 10 -16z" fill="${W.emas}" ${tipis}/>
    <path d="M112 32 Q140 22 164 36 L178 46 Q162 52 150 50 Q140 64 124 60 Q108 54 112 32Z" fill="${W.hijau}" ${garis}/>
    <path d="M116 34 L120 14 L127 27 L134 8 L139 29" fill="${W.emas}" ${tipis}/>
    <circle cx="146" cy="38" r="6" fill="${W.emas}" ${tipis}/><circle cx="147" cy="38" r="2.4" fill="${G}"/>
    <path d="M178 46 l14 3 l-7 3 l7 5" fill="none" stroke="${W.merah}" stroke-width="3.5" stroke-linecap="round"/>`,
  kancil: () => `
    ${lengan('M72 132 L68 178', '#c98a4a')}${lengan('M84 136 L86 178', '#c98a4a')}${lengan('M112 134 L116 178', '#c98a4a')}${lengan('M124 128 L132 176', '#c98a4a')}
    <path d="M54 112 q-12 -4 -10 -18" fill="none" stroke="${G}" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="94" cy="116" rx="44" ry="24" fill="#c98a4a" ${garis}/>
    <ellipse cx="94" cy="128" rx="28" ry="8" fill="${W.krem}"/>
    <path d="M124 108 Q134 78 146 70 L174 80 Q168 90 156 92 Q148 106 136 120Z" fill="#c98a4a" ${garis}/>
    <path d="M146 72 L140 46 L155 66Z" fill="#c98a4a" ${tipis}/>
    <circle cx="157" cy="79" r="3.6" fill="${G}"/>
    ${tatah([[78, 108], [94, 104], [110, 108], [86, 118], [102, 118]])}`,
  buaya: () => `
    ${lengan('M70 140 L62 166', W.hijau)}${lengan('M122 140 L130 166', W.hijau)}
    <path d="M14 128 Q40 108 80 110 L150 110 Q180 112 192 124 L190 134 Q170 136 150 134 Q120 148 80 148 Q46 148 14 128Z" fill="${W.hijau}" ${garis}/>
    <path d="M150 126 l5 6 l5 -6 l5 6 l5 -6 l5 6 l5 -6" fill="#fff" stroke="${G}" stroke-width="2"/>
    <path d="M38 118 l6 -9 l6 9 l6 -9 l6 9 l6 -9 l6 9 l6 -9 l6 9 l6 -9 l6 9 l6 -9 l6 9" fill="${W.emas}" stroke="${G}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="150" cy="104" r="9" fill="${W.hijau}" ${tipis}/><circle cx="152" cy="104" r="3.4" fill="${G}"/>
    ${tatah([[60, 130], [80, 134], [100, 134], [120, 130]], W.emas)}`,
  harimau: () => `
    ${lengan('M66 136 L62 176', '#e8873a')}${lengan('M84 140 L84 178', '#e8873a')}${lengan('M112 140 L114 178', '#e8873a')}${lengan('M128 134 L134 176', '#e8873a')}
    <path d="M44 112 q-24 -6 -18 -36" fill="none" stroke="${G}" stroke-width="12" stroke-linecap="round"/><path d="M44 112 q-24 -6 -18 -36" fill="none" stroke="#e8873a" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="94" cy="120" rx="52" ry="28" fill="#e8873a" ${garis}/>
    <path d="M70 96 l6 20 M90 93 l4 22 M110 94 l2 22 M128 100 l-2 18" stroke="${G}" stroke-width="6" stroke-linecap="round"/>
    <path d="M136 74 L128 54 L148 66 Z M170 70 L176 50 L160 62Z" fill="#e8873a" ${tipis}/>
    <circle cx="152" cy="92" r="28" fill="#e8873a" ${garis}/>
    <ellipse cx="160" cy="104" rx="15" ry="10" fill="${W.krem}" ${tipis}/>
    <circle cx="146" cy="86" r="4" fill="${G}"/><circle cx="164" cy="86" r="4" fill="${G}"/>
    <path d="M156 98 h8 l-4 5z" fill="${G}"/><path d="M134 84 l-8 -2 M134 100 l-8 4" stroke="${G}" stroke-width="4" stroke-linecap="round"/>`,
  garuda: () => `
    <path d="M100 104 Q44 36 8 58 Q40 68 28 88 Q58 84 56 108 Q78 100 98 124Z" fill="${W.emas}" ${garis}/>
    <path d="M100 104 Q156 36 192 58 Q160 68 172 88 Q142 84 144 108 Q122 100 102 124Z" fill="${W.emas}" ${garis}/>
    <path d="M40 64 Q60 70 70 88 M160 64 Q140 70 130 88" fill="none" stroke="${W.merah}" stroke-width="4"/>
    <path d="M84 148 L68 192 L100 174 L132 192 L116 148Z" fill="${W.emas}" ${garis}/>
    <ellipse cx="100" cy="122" rx="22" ry="34" fill="${W.merah}" ${garis}/>
    <circle cx="100" cy="72" r="20" fill="${W.merah}" ${garis}/>
    <path d="M114 68 L138 77 L114 82Z" fill="${W.emas}" ${tipis}/>
    <path d="M88 56 L92 40 L98 52 L104 36 L108 54" fill="${W.emas}" ${tipis}/>
    <circle cx="106" cy="68" r="4" fill="#fff"/><circle cx="107" cy="68" r="2" fill="${G}"/>
    ${tatah([[92, 110], [108, 110], [100, 124], [92, 138], [108, 138]], W.emas)}`,
  gunungan: () => `
    <path d="M100 8 Q150 70 162 130 Q166 172 150 188 H50 Q34 172 38 130 Q50 70 100 8Z" fill="${W.merah}" ${garis}/>
    <path d="M100 26 Q140 78 146 128 Q148 160 138 172 H62 Q52 160 54 128 Q60 78 100 26Z" fill="${W.emas}" stroke="${G}" stroke-width="3"/>
    <path d="M100 172 V56" stroke="${W.coklat}" stroke-width="6"/>
    <path d="M100 140 q-24 -6 -30 -26 M100 140 q24 -6 30 -26 M100 112 q-20 -6 -24 -24 M100 112 q20 -6 24 -24 M100 84 q-14 -4 -16 -18 M100 84 q14 -4 16 -18" stroke="${W.hijau}" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${tatah([[70, 112], [130, 112], [76, 88], [124, 88], [84, 64], [116, 64], [100, 46]], W.hijau)}
    <path d="M82 172 V152 L100 140 L118 152 V172Z" fill="${W.merah}" stroke="${G}" stroke-width="3"/>
    ${tatah([[60, 176], [74, 180], [88, 182], [112, 182], [126, 180], [140, 176]])}`,
  gunung: () => `
    <path d="M18 62 q6 -16 22 -10 q8 -14 24 -4 q14 0 12 14 H18Z" fill="#fff" ${tipis}/>
    <path d="M8 182 L80 58 L104 92 L130 48 L192 182Z" fill="#6f8f5a" ${garis}/>
    <path d="M68 78 L80 58 L92 78 L86 74 L80 82 L74 74Z M118 68 L130 48 L142 68 L136 64 L130 72 L124 64Z" fill="#fff" stroke="${G}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M46 150 q20 -10 40 0 M110 160 q24 -12 48 0" fill="none" stroke="#4d6b3e" stroke-width="5" stroke-linecap="round"/>`,
  gunung_api: () => `
    <path d="M78 46 q-14 -14 2 -26 q4 -16 22 -10 q16 -8 24 8 q16 4 8 20Z" fill="#b9b4c7" ${tipis}/>
    <path d="M8 182 L76 58 H124 L192 182Z" fill="#7a5a48" ${garis}/>
    <path d="M76 58 Q100 70 124 58" fill="#e4572e" stroke="${G}" stroke-width="4"/>
    <path d="M92 64 Q86 100 70 128 Q90 110 96 84 Q104 120 120 150 Q112 106 108 64Z" fill="#f08a24" stroke="${G}" stroke-width="3" stroke-linejoin="round"/>`,
  danau: () => `
    <path d="M10 112 Q50 70 90 100 Q130 62 190 104 V120 H10Z" fill="#6f8f5a" ${tipis}/>
    <ellipse cx="100" cy="138" rx="88" ry="44" fill="${W.biru}" ${garis}/>
    <path d="M44 130 q10 -6 20 0 t20 0 M104 148 q10 -6 20 0 t20 0 M70 160 q8 -5 16 0" fill="none" stroke="#dff1ff" stroke-width="4" stroke-linecap="round"/>
    <path d="M20 140 V108 M28 144 V114 M180 140 V108 M172 144 V116" stroke="${W.hijau}" stroke-width="5" stroke-linecap="round"/>`,
  laut: () => [64, 106, 148].map((y, i) => {
    const d = `M${i % 2 ? -10 : 10} ${y} q20 -26 40 0 t40 0 t40 0 t40 0 t40 0`;
    return `<path d="${d}" fill="none" stroke="${G}" stroke-width="16" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${i === 1 ? '#7fc3ec' : W.biru}" stroke-width="9" stroke-linecap="round"/>`;
  }).join(''),
  hutan: () => `
    <rect x="44" y="140" width="12" height="40" fill="${W.coklat}" ${tipis}/><rect x="142" y="140" width="12" height="40" fill="${W.coklat}" ${tipis}/><rect x="94" y="130" width="14" height="50" fill="${W.coklat}" ${tipis}/>
    <path d="M50 40 L80 100 H66 L88 146 H12 L34 100 H20Z" fill="${W.hijau}" ${garis}/>
    <path d="M148 46 L178 104 H164 L186 148 H110 L132 104 H118Z" fill="#2f6e40" ${garis}/>
    <circle cx="101" cy="92" r="46" fill="#4f9a5e" ${garis}/>
    ${tatah([[86, 80], [112, 74], [100, 102], [80, 110], [120, 108]], '#9fd29b')}`,
  perahu: () => `
    <path d="M100 118 V26" stroke="${G}" stroke-width="6"/>
    <path d="M104 30 Q152 70 104 112Z" fill="${W.krem}" ${garis}/>
    <path d="M96 40 Q62 74 96 108Z" fill="${W.merah}" ${garis}/>
    <path d="M14 118 H186 Q174 158 132 162 H68 Q26 158 14 118Z" fill="${W.coklat}" ${garis}/>
    <path d="M24 132 H176" stroke="${W.emas}" stroke-width="5"/>
    ${tatah([[40, 144], [60, 148], [80, 150], [100, 150], [120, 150], [140, 148], [160, 144]])}
    <path d="M6 180 q16 -12 32 0 t32 0 t32 0 t32 0 t32 0 t32 0" fill="none" stroke="${W.biru}" stroke-width="7" stroke-linecap="round"/>`,
  istana: () => `
    <rect x="26" y="150" width="148" height="22" fill="#b9a58a" ${garis}/>
    <rect x="40" y="108" width="120" height="44" fill="${W.krem}" ${garis}/>
    <path d="M54 110 V150 M146 110 V150" stroke="${W.coklat}" stroke-width="6"/>
    <path d="M88 152 V128 a12 12 0 0 1 24 0 V152Z" fill="${W.coklat}" ${tipis}/>
    <path d="M16 112 L58 82 H142 L184 112Z" fill="${W.merah}" ${garis}/>
    <path d="M58 84 L84 40 H116 L142 84Z" fill="${W.merahTua}" ${garis}/>
    <circle cx="100" cy="34" r="8" fill="${W.emas}" ${tipis}/>
    ${tatah([[40, 102], [60, 96], [80, 96], [100, 96], [120, 96], [140, 96], [160, 102]], W.emas)}`,
  rumah: () => `
    <rect x="44" y="104" width="112" height="70" fill="#d9b77a" ${garis}/>
    <path d="M44 120 H156 M44 138 H156 M44 156 H156" stroke="#b08a4e" stroke-width="3"/>
    <rect x="86" y="128" width="28" height="46" fill="${W.coklat}" ${tipis}/>
    <path d="M20 108 L100 44 L180 108Z" fill="#c9a45a" ${garis}/>
    <path d="M40 104 L100 56 L160 104" fill="none" stroke="#a7843d" stroke-width="4"/>
    <path d="M30 186 H170" stroke="#6cc46c" stroke-width="8" stroke-linecap="round"/>`,
  keris: () => `<g transform="rotate(-28 100 100)">
    <path d="M100 18 q12 14 0 28 q-12 14 0 28 q12 14 0 28 q-10 12 0 22" fill="none" stroke="${G}" stroke-width="22" stroke-linecap="round"/>
    <path d="M100 18 q12 14 0 28 q-12 14 0 28 q12 14 0 28 q-10 12 0 22" fill="none" stroke="#c9d1dc" stroke-width="12" stroke-linecap="round"/>
    <path d="M80 126 H126 Q120 140 104 138 Q88 140 80 126Z" fill="${W.emas}" ${tipis}/>
    <path d="M96 138 Q86 160 100 176 Q116 160 108 138Z" fill="${W.coklat}" ${tipis}/>
    ${tatah([[94, 150], [104, 160], [98, 168]], W.emas)}</g>`,
  bulan: () => `
    <path d="M132 26 A76 76 0 1 0 132 174 A60 60 0 1 1 132 26Z" fill="#ffe9a0" ${garis}/>
    <path d="M160 50 l4 10 l10 2 l-8 6 l2 10 l-8 -6 l-8 6 l2 -10 l-8 -6 l10 -2z M168 128 l3 7 l7 1 l-5 4 l1 7 l-6 -4 l-6 4 l1 -7 l-5 -4 l7 -1z" fill="#ffe066" stroke="${G}" stroke-width="2.5" stroke-linejoin="round"/>`,
  matahari: () => {
    const sinar = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2, p = (r: number, d = 0) => `${(100 + Math.cos(a + d) * r).toFixed(1)},${(100 + Math.sin(a + d) * r).toFixed(1)}`;
      return `<polygon points="${p(56, -0.16)} ${p(92)} ${p(56, 0.16)}" fill="#ffb627" stroke="${G}" stroke-width="3.5" stroke-linejoin="round"/>`;
    }).join('');
    return `${sinar}<circle cx="100" cy="100" r="52" fill="#ffd23f" ${garis}/>
      <path d="M78 98 q8 -8 16 0 M106 98 q8 -8 16 0" fill="none" stroke="${G}" stroke-width="4" stroke-linecap="round"/>
      <path d="M84 118 q16 12 32 0" fill="none" stroke="${G}" stroke-width="4" stroke-linecap="round"/>`;
  },
  batu: () => `
    <path d="M22 176 Q16 120 50 96 Q70 56 112 62 Q160 66 172 116 Q186 150 176 176Z" fill="#9a94a8" ${garis}/>
    <path d="M96 70 L88 104 L104 126 L94 160" fill="none" stroke="${G}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M46 130 q14 -8 26 2 M128 100 q16 -4 24 10" fill="none" stroke="#c9c4d4" stroke-width="5" stroke-linecap="round"/>
    <path d="M10 182 H190" stroke="#6cc46c" stroke-width="8" stroke-linecap="round"/>`,
};

