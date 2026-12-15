import { NAMA_CUACA } from './cuaca';
import './style.css';
import desaJson from './data/desa.json';
import { createScene } from './scene';
import type { Desa, KartuArwah } from './types';
import { AMBANG, GANTI_WUJUD, HANTU, POIN, hantuById, hariIni, levelOf } from './hantu';
import { suasana } from './langit';
import { suara } from './suara';
import { pasangDaring } from './daring';
import { pasangPenghuni, type Penghuni } from './penghuni';
import { pasangJalan } from './jalan';
import { faseDari, jamWib, tulisJam, hariKe, sisaPenggusuran } from './waktu';
import { acaraKini } from './acara';
import { acaraLapangan } from './lapangan';
import { malamJumat } from './cakrawala';
import { CIRI_BLOK, GELAR_BLOK, pasangCiriBlok, type BlokId } from './blokpeta';
import { buatZonaProyek } from './zonaproyek';
import { fotoHantu } from './foto';
import { IKON } from './ikon';
import { pasangRumahWarga } from './rumahwarga';
import { pasangEnergi } from './energi';
import { pasangPetakUmpet, ocongNgumpet } from './petakumpet';
import { pasangPasar, PUSAT_PASAR } from './pasar';
import { pasangStudio, SEGMEN, SYUTING, YOUTUBE_KUMPUL_ARWAH, sedangSyuting, keDunia } from './studio';
import { KATALOG, PASAR, barangById, jadwalPasar, pasarBuka, pasarBerikutnya, type Slot } from './aksesori';
import { GAPURA } from './tataletak';
import { gambarAksesori } from './pratinjau';
import { MODE, ENERGI, PETAK_UMPET, daftarRumah, ambilKartu, ambilStatistik, buatKartu, checkin, bacaObrolan, hapusKartuLokal, kirimObrolan, memanggilOcong, panggilOcong, lihatArwah, lihatUndangan, pakaiUndangan, pilihWujud, ubahStatus, isiPasar, beliAksesori, pakaiAksesori, type IsiPasar, type Identitas, type Pesan, type Statistik, type Undangan } from './db';

const desa = { ...(desaJson as Desa), day: hariKe(), hariMenujuPenggusuran: sisaPenggusuran() }; // Day naik sendiri tiap tengah malam WIB

const app = document.querySelector<HTMLDivElement>('#app')!;
const fmt = new Intl.NumberFormat('id-ID');
const tgl = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const esc = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const blokNama = (id: string) => desa.blok.find(b => b.id === id)?.nama ?? id;

app.innerHTML = `
  <div id="map" class="map"></div>

  <header class="topbar">
    <div class="brand">
      <span class="brand-name">${esc(desa.nama)}</span>
      <span class="day-badge">DAY ${desa.day}</span>
    </div>
    <a class="follow-btn" href="https://www.instagram.com/${esc(desa.handle)}/" target="_blank" rel="noopener" aria-label="Follow @${esc(desa.handle)} di Instagram"><span class="follow-kata">Follow </span>@${esc(desa.handle)}</a>
  </header>

  <section class="board" id="papan" aria-label="Papan desa">
    <button class="jam" id="papan-tombol" aria-controls="papan-isi" aria-expanded="true">
      <strong id="jam-angka"></strong><span id="jam-fase"></span><i class="panah" aria-hidden="true"></i>
    </button>
    <div id="papan-isi">
    <p class="jam-kabar" id="jam-kabar"></p>
    <div class="board-row">
      <div class="stat">
        <span class="stat-label">Penghuni gaib</span>
        <span class="stat-value" id="stat-penghuni">${MODE === 'supabase' ? '–' : fmt.format(desa.penghuniGaib)}</span>
      </div>
      <div class="stat stat-danger">
        <span class="stat-label">Penggusuran</span>
        <span class="stat-value">H-${desa.hariMenujuPenggusuran}</span>
      </div>
      <div class="stat">
        <span class="stat-label">Manusia kabur</span>
        <span class="stat-value">${fmt.format(desa.manusiaKabur)}</span>
      </div>
    </div>
    <div class="angker">
      <div class="angker-head"><span>Tingkat angker</span><strong>${desa.tingkatAngker}%</strong></div>
      <div class="angker-bar"><div style="width:${Math.min(100, desa.tingkatAngker)}%"></div></div>
    </div>
    <p class="board-foot">diperbarui ${tgl(desa.diperbarui)} · makin serem, makin aman</p>
    </div>
  </section>

  <p class="online" id="online" hidden></p>

  <div class="kamera">
    <button data-kamera="dekat" aria-label="Perbesar">${IKON.dekat}</button>
    <button data-kamera="jauh" aria-label="Perkecil">${IKON.jauh}</button>
    <button data-kamera="pusat" aria-label="Kembali ke tengah desa">${IKON.pusat}</button>
  </div>
  <p class="peta-tips" id="peta-tips">${matchMedia('(pointer: coarse)').matches ? 'Satu jari: geser · dua jari: zoom dan putar' : 'Tarik: geser · scroll: zoom · klik kanan + tarik: putar'}</p>

  <div class="alat">
    <button id="tombol-label"></button>
    <button id="tombol-suara" aria-label="Suara desa"></button>
    <button id="tombol-jalan" aria-pressed="false">${IKON.jalan}<span>Jalan</span></button>
  </div>

  <button class="ngobrol-gagang" id="ngobrol-gagang" aria-controls="ngobrol-panel" aria-expanded="false">${IKON.ngobrol}<span>CHAT</span></button>
  <aside class="ngobrol-panel" id="ngobrol-panel" aria-label="Obrolan desa" hidden>
    <header class="ngobrol-head">
      <div><strong>Obrolan Desa</strong> <span class="muted small" id="ngobrol-jumlah"></span></div>
      <button class="ngobrol-tutup" id="ngobrol-tutup" aria-label="Tutup obrolan">✕</button>
    </header>
    <div class="ngobrol-isi" id="ngobrol-isi"></div>
  </aside>

  <section id="sheet" class="sheet" hidden>
    <button class="sheet-tutup" id="sheet-tutup" aria-label="Tutup, kembali ke peta">✕</button>
    <div class="sheet-inner" id="sheet-body"></div>
  </section>

  <nav class="tabs" aria-label="Menu">
    <button data-tab="peta" class="is-active">${IKON.peta}Peta</button>
    <button data-tab="kabar">${IKON.kabar}Kabar</button>
    <button data-tab="kartu">${IKON.kartu}Kartu Arwah</button>
    <button data-tab="blok">${IKON.blok}Blok</button>
  </nav>
`;

const scene = createScene(document.getElementById('map')!, desa.spots);
document.querySelectorAll<HTMLButtonElement>('[data-kamera]').forEach(b =>
  b.addEventListener('click', () => scene.kamera(b.dataset.kamera as 'dekat' | 'jauh' | 'pusat')),
);
const petaTips = document.getElementById('peta-tips')!;
scene.onGeser(() => (petaTips.hidden = true));
setTimeout(() => (petaTips.hidden = true), 12_000);

/** Acara Lapangan Gentayangan dari desa.json: yang sedang berlangsung dan yang berikutnya. */
function acaraLap() { return acaraLapangan([...(desa.lapangan?.acara ?? []), ...(import.meta.env.DEV && /[?&]demo=(pasar|belanja)\b/.test(location.search) ? [{ judul: 'Pasar Ghaib', jenis: 'pasar', mulai: '2000-01-01T18:00:00+07:00', selesai: '2999-01-01T00:00:00+07:00' }] : jadwalPasar())]); }

// Desa mengikuti jam WIB
let acaraLapTerakhir = '-';
function perbaruiWaktu() {
  const jam = jamWib();
  const fase = faseDari(jam);
  document.getElementById('jam-angka')!.textContent = `${tulisJam(jam)} WIB`;
  const kabar = document.getElementById('jam-kabar')!;
  const acara = acaraKini(jam);
  scene.setAcara(acara);
  const lap = acaraLap();
  const kunciLap = `${lap.jalan?.judul ?? ''}|${lap.nanti?.judul ?? ''}|${lap.nanti?.mulai ?? ''}`;
  if (kunciLap !== acaraLapTerakhir) { acaraLapTerakhir = kunciLap; scene.setAcaraLapangan(lap); }
  const teks = acara.kabar ?? (lap.jalan ? `Lagi ada acara di Lapangan Gentayangan: ${lap.jalan.judul}. Masuk lewat Gapura Gaib!` : fase.kabar);
  if (kabar.textContent !== teks) kabar.textContent = teks;
  document.body.dataset.fase = fase.id;
  scene.setGerhana(malamJumat());
  scene.setWaktu(jam);
  const cuaca = scene.cuaca();
  document.getElementById('jam-fase')!.textContent = scene.wilayah() === 'lapangan' ? 'Malam abadi'
    : cuaca === 'cerah' ? fase.nama : `${fase.nama} · ${NAMA_CUACA[cuaca]}`;
  suara.setWaktu(jam, suasana(jam).malam);
}
perbaruiWaktu();
setInterval(perbaruiWaktu, 10_000);
scene.onWilayah(() => perbaruiWaktu());
document.addEventListener('visibilitychange', () => {
  suara.tampak(!document.hidden);
  if (!document.hidden) perbaruiWaktu();
});

// Papan bisa dilipat supaya tidak menghalangi peta; pilihan diingat di browser ini
const papan = document.getElementById('papan')!;
const papanTombol = document.getElementById('papan-tombol')!;
function lipatPapan(lipat: boolean) {
  papan.classList.toggle('lipat', lipat);
  papanTombol.setAttribute('aria-expanded', String(!lipat));
  papanTombol.setAttribute('aria-label', lipat ? 'Tampilkan papan desa' : 'Sembunyikan papan desa');
}
const simpanan = (() => { try { return localStorage.getItem('desa-angker:papan'); } catch { return null; } })();
lipatPapan(simpanan === 'lipat');
papanTombol.addEventListener('click', () => {
  const lipat = !papan.classList.contains('lipat');
  lipatPapan(lipat);
  try { localStorage.setItem('desa-angker:papan', lipat ? 'lipat' : 'buka'); } catch { /* abaikan */ }
});

// Label tempat dan gelembung status bisa disembunyikan; nama tokoh tetap tampil. Pilihan diingat di browser ini
const tombolLabel = document.getElementById('tombol-label')!;
function aturLabel(sembunyi: boolean) {
  document.body.classList.toggle('tanpa-label', sembunyi);
  // tempat yang dipilih dari menu tetap berlabel, jadi sorotan lama dilepas dulu
  if (sembunyi) document.querySelectorAll('.spot-label.is-focus').forEach(el => el.classList.remove('is-focus'));
  tombolLabel.innerHTML = sembunyi ? IKON.labelMati : IKON.labelNyala;
  tombolLabel.title = sembunyi ? 'Tampilkan label dan status' : 'Sembunyikan label dan status';
  tombolLabel.setAttribute('aria-label', tombolLabel.title);
}
aturLabel((() => { try { return localStorage.getItem('desa-angker:label') === 'sembunyi'; } catch { return false; } })());
tombolLabel.addEventListener('click', () => {
  const sembunyi = !document.body.classList.contains('tanpa-label');
  aturLabel(sembunyi);
  try { localStorage.setItem('desa-angker:label', sembunyi ? 'sembunyi' : 'tampil'); } catch { /* abaikan */ }
});

// Suara: mulai setelah sentuhan pertama (aturan browser), bisa dimatikan kapan saja
const tombolSuara = document.getElementById('tombol-suara')!;
const gambarSuara = () => {
  tombolSuara.innerHTML = suara.nyala() ? IKON.suaraNyala : IKON.suaraMati;
  tombolSuara.setAttribute('aria-pressed', String(suara.nyala()));
};
gambarSuara();
tombolSuara.addEventListener('click', () => { suara.ganti(); gambarSuara(); });
const sentuh = (e: Event) => {
  if (tombolSuara.contains(e.target as Node)) return; // tombolnya sendiri yang memutuskan
  suara.sentuhanPertama();
  ['pointerup', 'keydown'].forEach(n => document.removeEventListener(n, sentuh, true));
};
['pointerup', 'keydown'].forEach(n => document.addEventListener(n, sentuh, true));

scene.onLetus(() => suara.letus());
const jalan = pasangJalan(scene, desa, () => lipatPapan(true), {
  // Gapura Gaib hanya untuk arwah yang sudah berwujud hantu (bukan Arwah Baru / Arwah Penasaran)
  tolak: () => (!kartu || kartu.ditolak ? 'tamu' : hantuById(kartu.wujud) ? null : 'belum-hantu'),
  acara: acaraLap,
});

const sheet = document.getElementById('sheet')!;
const sheetBody = document.getElementById('sheet-body')!;

const online = document.getElementById('online')!;
const penghuni = pasangPenghuni(scene.setLain);
const daring = pasangDaring({
  posisi: scene.posisiDaring,
  daftar: penghuni.setLain,
  gerak: (id, x, z, r) => { const p = penghuni.idDiPeta(id); if (p) scene.gerakLain(p, x, z, r); },
  kabar: penghuni.segera,
  obrolan: () => segeraObrolan(),
  jumlah: n => {
    online.hidden = n === null;
    online.textContent = n === 1 ? 'Baru kamu yang online' : `${n} arwah online di sini`;
  },
});
scene.onWilayah(() => daring.pindahWilayah()); // arwah lain langsung tahu kita pindah wilayah

// Rumah ghaib warga (satu per Kartu Arwah terverifikasi) dan bola energi
const rumahWarga = pasangRumahWarga(scene);
const energi = pasangEnergi(scene, teks => scene.ucap('saya', teks));
/** Mode demo (hanya server pengembang, dipakai perekam video untuk tangkapan layar): data contoh, bukan data warga. */
const DEMO = import.meta.env.DEV ? new URLSearchParams(location.search).get('demo') : null;
const idRumahSaya = () => (DEMO ? 'demo' : kartu ? (MODE === 'lokal' ? 'lokal' : kartu.id ?? null) : null);
const muatRumah = () => (DEMO ? Promise.resolve(rumahDemo()) : daftarRumah()).then(d => { if (d) rumahWarga.isi(d, idRumahSaya()); });
setInterval(() => { if (!document.hidden) void muatRumah(); }, 120_000);
energi.onAmbil(h => {
  if (!kartu) return;
  kartu = { ...kartu, poin: h.poin };
  tampilkanArwah(kartu);
  if (kartuTerbuka()) renderKartu();
});
// Event harian Petak Umpet Ocong (19.00–23.00 WIB)
const pitaUmpet = document.createElement('button');
pitaUmpet.className = 'pita-umpet';
pitaUmpet.hidden = true;
document.body.append(pitaUmpet);
const petakUmpet = pasangPetakUmpet(scene, teks => scene.ucap('saya', teks), pitaUmpet, () => {
  const t = petakUmpet.tempat();
  scene.fokusKe(t.x + (Math.random() - 0.5) * 16, t.z + (Math.random() - 0.5) * 16); // cuma ke sekitarnya, bukan ke Ocong-nya
});
petakUmpet.onKetemu(h => {
  if (!kartu) return;
  kartu = { ...kartu, poin: h.poin };
  tampilkanArwah(kartu);
  if (kartuTerbuka()) renderKartu();
});
// Pasar Ghaib: malam Selasa, malam Jumat, malam Sabtu (Senin, Kamis, Jumat 18.00–24.00 WIB) di utara alun-alun
const pasar = pasangPasar(scene, () => openTab('pasar'));
const studio = pasangStudio(scene, () => openTab('studio'));
const pitaPasar = document.createElement('button');
pitaPasar.className = 'pita-umpet pita-pasar';
pitaPasar.hidden = true;
pitaPasar.addEventListener('click', () => {
  if (scene.wilayah() === 'lapangan') openTab('pasar');
  else scene.fokusKe(GAPURA.x, GAPURA.z, true); // tunjukkan Gapura Gaib
});
document.body.append(pitaPasar);
const aturPitaPasar = () => {
  pitaPasar.hidden = !(DEMO === 'pasar' || pasarBuka());
  pitaPasar.textContent = scene.wilayah() === 'lapangan' ? '🏮 Pasar Ghaib buka! Ketuk untuk belanja' : '🏮 Pasar Ghaib buka di Lapangan Gentayangan · lewat Gapura Gaib';
};
aturPitaPasar();
setInterval(aturPitaPasar, 30_000);
scene.onWilayah(aturPitaPasar);
if (import.meta.env.DEV) Object.assign(window, { __rumah: rumahWarga, __scene: scene, __umpet: petakUmpet, __pasar: pasar });
const bolehEnergi = (k: KartuArwah | null) => !!k && !k.ditolak && (MODE === 'lokal' || k.terverifikasi);

const tampilkanArwah = (k: KartuArwah) => {
  const h = hantuById(k.wujud);
  const level = levelOf(k).nomor >= 2 ? 2 : 1; // hanya menentukan tampilan selama belum punya wujud
  daring.setWujud(h?.id ?? null, level, k.id);
  penghuni.setSaya(k.id ?? null);
  scene.addArwah(h ? `${k.namaArwah} · ${h.nama}` : k.namaArwah, h?.id, level, k.status, k.pakai ?? null);
};

// Kartu milik perangkat ini + angka langsung dari database (kalau tersambung).
let kartu: KartuArwah | null = null;
let kartuSiap = false;
let stat: Statistik | null = null;

// Link pribadi dari DM Instagram. Kodenya di belakang # supaya tidak terkirim ke server web; ?undang= cadangan kalau # hilang di jalan.
let kodeUndangan = new URLSearchParams(location.hash.slice(1)).get('undang') ?? new URLSearchParams(location.search).get('undang');
let undangan: Undangan | null = null;
let undanganPesan = '';
const tutupUndangan = () => {
  kodeUndangan = undangan = null;
  history.replaceState(null, '', location.pathname);
};
// Link yang dibuka saat halaman ini sudah terbuka hanya mengganti #, jadi halaman dimuat ulang.
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#undang=')) location.reload(); });

(DEMO ? Promise.resolve(kartuDemo()) : ambilKartu())
  .then(async k => {
    kartu = k;
    if (kodeUndangan) {
      try {
        undangan = await lihatUndangan(kodeUndangan);
        if (!undangan) {
          tutupUndangan();
          undanganPesan = kartu ? '' : 'Link ini sudah dipakai atau kedaluwarsa. Balas MASUK lagi di DM Instagram untuk link baru.';
        }
      } catch (e) { undanganPesan = `${(e as Error).message} Muat ulang halaman ini untuk mencoba link-mu lagi.`; }
    }
    if (k) tampilkanArwah(k);
    else scene.addArwah('Kamu (tamu)');
    energi.setKartu(bolehEnergi(k));
    petakUmpet.setKartu(bolehEnergi(k));
    void muatRumah();
  })
  .catch(() => { scene.addArwah('Kamu (tamu)'); void muatRumah(); })
  .finally(() => {
    kartuSiap = true;
    if (undangan || undanganPesan) openTab('kartu');
    if (DEMO) void jalankanDemo(DEMO);
    if (!panelNgobrol.hidden) renderNgobrol();
    if (!sheet.hidden && document.querySelector('.tabs .is-active')?.getAttribute('data-tab') === 'kartu') renderKartu();
  });

const muatStatistik = () => ambilStatistik().then(s => {
  if (!s) {
    // Database tidak terjangkau: pakai angka manual supaya papan tidak kosong.
    if (MODE === 'supabase') document.getElementById('stat-penghuni')!.textContent = fmt.format(desa.penghuniGaib);
    return;
  }
  stat = s;
  document.getElementById('stat-penghuni')!.textContent = fmt.format(s.total);
  aturKlasemenPeta();
});
// Ciri khas tiap blok di peta (beringin, sumur, rawa) dengan hiasan sesuai peringkat klasemen
const ciriBlok = pasangCiriBlok(scene);
const zonaProyek = buatZonaProyek();
scene.tambahan(zonaProyek.group);
/** ?warga=N di alamat: pratinjau luas zona proyek untuk N warga (hanya untuk mengecek tampilan) */
const wargaUji = Number(new URLSearchParams(location.search).get('warga') ?? NaN);
function aturKlasemenPeta() {
  const n = (id: string) => stat?.blok[id] ?? desa.blok.find(b => b.id === id)?.penghuni ?? 0;
  ciriBlok.setKlasemen(desa.blok.map(b => b.id).sort((a, b) => n(b) - n(a)));
  zonaProyek.setWarga(Number.isFinite(wargaUji) ? wargaUji : desa.blok.reduce((t, b) => t + n(b.id), 0));
}
aturKlasemenPeta();
muatStatistik();

/** Juru Kunci bisa memverifikasi atau memberi poin kapan saja, jadi kartu yang sedang dibuka disegarkan sendiri. */
const kartuTerbuka = () => !document.hidden && !sheet.hidden && document.querySelector('.tabs .is-active')?.getAttribute('data-tab') === 'kartu';
async function segarkanKartu() {
  const lama = kartu;
  if (MODE === 'lokal' || !lama || !kartuTerbuka()) return;
  const baru = await ambilKartu().catch(() => null);
  if (!baru || kartu !== lama || JSON.stringify(baru) === JSON.stringify(lama)) return; // check-in yang baru selesai tidak tertimpa data lama
  kartu = baru;
  if (baru.status !== lama.status || baru.wujud !== lama.wujud || JSON.stringify(baru.pakai) !== JSON.stringify(lama.pakai) || levelOf(baru).nomor !== levelOf(lama).nomor) tampilkanArwah(baru);
  if (baru.terverifikasi !== lama.terverifikasi || baru.ditolak !== lama.ditolak) muatStatistik();
  if (kartuTerbuka() && document.activeElement?.id !== 'status-teks') renderKartu(); // jangan menghapus status yang sedang diketik
}
setInterval(segarkanKartu, 15_000);
document.addEventListener('visibilitychange', segarkanKartu);

// ---------- Tabs ----------
const renderers: Record<string, () => void> = {
  kabar: renderKabar,
  kartu: renderKartu,
  blok: renderBlok,
  pasar: renderPasar,
  studio: renderStudio,
};

// ---------- Studio Kumpul Arwah ----------
function renderStudio() {
  const hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const onAir = studio.syuting() || sedangSyuting();
  const yt = YOUTUBE_KUMPUL_ARWAH
    ? `<a class="btn" href="${YOUTUBE_KUMPUL_ARWAH}" target="_blank" rel="noopener">▶ Tonton di YouTube</a>`
    : `<button class="btn-ghost" disabled>▶ Channel YouTube segera tayang</button>`;
  sheetBody.innerHTML = `<h2>🎬 Studio Kumpul Arwah</h2>
    <p>${onAir ? '<span class="chip on-air">● ON AIR</span> Mbah dan kru lagi syuting. Jangan berisik ya.' : 'Tempat Mbah Kunci dan para hantu merekam video untuk channel YouTube <b>Kumpul Arwah</b>.'}</p>
    <p class="muted">Syuting tiap malam ${hari[0]}–${hari[5]}, jam ${SYUTING.mulai}.00–${SYUTING.selesai}.00 WIB. Minggu kru libur.</p>
    <ul class="daftar-segmen">${SEGMEN.map(g => `<li><span>${g.ikon}</span><div><b>${g.nama}</b><small>${g.ket}</small></div></li>`).join('')}</ul>
    ${yt}`;
}

document.querySelectorAll<HTMLButtonElement>('.tabs button').forEach(btn => {
  btn.addEventListener('click', () => openTab(btn.dataset.tab!));
});
// Tombol ✕ (dan Esc) menutup halaman Kabar, Kartu Arwah, atau Blok, kembali ke peta
document.getElementById('sheet-tutup')!.addEventListener('click', () => openTab('peta'));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) openTab('peta'); });

let tabAktif = 'peta';
function openTab(tab: string) {
  tabAktif = tab;
  document.querySelectorAll('.tabs button').forEach(b =>
    b.classList.toggle('is-active', (b as HTMLElement).dataset.tab === tab),
  );
  if (tab !== 'peta') jalan.berhenti();
  if (tab === 'peta') {
    sheet.hidden = true;
    return;
  }
  renderers[tab]();
  sheet.hidden = false;
  sheet.scrollTop = 0;
  if (tab === 'kartu') segarkanKartu();
}

// ---------- Kabar ----------
function renderKabar() {
  const riwayat = [...desa.spots].sort((a, b) => b.day - a.day);
  sheetBody.innerHTML = `
    <h2>Kabar Desa</h2>
    <p class="muted">Pengumuman resmi dari Mbah Kunci, juru kunci desa.</p>
    ${desa.pengumuman
      .map(p => `
        <article class="card">
          <span class="chip">${tgl(p.tanggal)}</span>
          <h3>${esc(p.judul)}</h3>
          <p>${esc(p.isi)}</p>
        </article>`)
      .join('')}

    <h3 class="section-title">Riwayat spot angker</h3>
    <ol class="timeline">
      ${riwayat
        .map(s => `
          <li>
            <span class="tl-day">${s.day === 0 ? 'Sejak dulu' : `DAY ${s.day}`}</span>
            <button class="tl-spot" data-spot="${esc(s.id)}">${esc(s.nama)}</button>
            <span class="muted small">${esc(s.usulan)} · ${esc(blokNama(s.blok))}</span>
          </li>`)
        .join('')}
    </ol>

    <h3 class="section-title">Dalam rencana</h3>
    <ul class="plain">
      ${desa.rencana.map(r => `<li><strong>${esc(r.nama)}</strong> <span class="muted small">${esc(r.catatan)}</span></li>`).join('')}
    </ul>
    <p class="muted small">Mau spot apa lagi? Komen di video terbaru @${esc(desa.handle)}. Like terbanyak, besok dipasang.</p>
  `;
  sheetBody.querySelectorAll<HTMLButtonElement>('.tl-spot').forEach(b =>
    b.addEventListener('click', () => {
      openTab('peta');
      scene.focusSpot(b.dataset.spot!);
    }),
  );
}

// ---------- Kartu Arwah ----------
function renderKartu() {
  if (!kartuSiap) {
    sheetBody.innerHTML = `<h2>Kartu Arwah</h2><p class="muted">Mencari kartumu di antara kabut…</p>`;
    return;
  }
  if (undangan && (kartu || undangan.ada)) return renderPindah(undangan);
  if (kartu) {
    sheetBody.innerHTML = `
      <h2>Kartu Arwah</h2>
      ${undanganPesan ? `<p class="status">${esc(undanganPesan)}</p>` : ''}
      ${statusHtml(kartu)}
      ${kartuHtml(kartu)}
      ${kartu.ditolak ? '' : `<button class="btn btn-story" id="bagikan-story">${IKON.kartu}Bagikan kartu ke Story</button>`}
      ${statusFormHtml(kartu)}
      ${progresHtml(kartu)}
      <p class="error" id="aksi-error" hidden></p>
      <p class="muted small">Arwahmu menunggu di dekat gerbang desa. Buka Peta, lalu tekan Jalan untuk keliling desa.</p>
      ${MODE === 'lokal' ? '<button class="btn-ghost" id="hapus-kartu">Hapus kartu dari perangkat ini</button>' : ''}
    `;
    pasangAksiProgres(kartu);
    pasangStatus();
    document.getElementById('bagikan-story')?.addEventListener('click', () => { if (kartu) void bagikanStory(kartu); });
    document.getElementById('hapus-kartu')?.addEventListener('click', async () => {
      if (!confirm('Hapus Kartu Arwah dari perangkat ini?')) return;
      await hapusKartuLokal();
      location.reload();
    });
    return;
  }

  if (!undangan && MODE === 'supabase') return renderLewatDm();

  sheetBody.innerHTML = `
    <h2>Kartu Arwah</h2>
    ${undanganPesan ? `<p class="status">${esc(undanganPesan)}</p>` : ''}
    <p class="muted">${undangan ? 'Gerbang sudah dibuka Mbah Kunci. Pilih nama arwah dan blokmu, kartumu langsung terverifikasi.' : `Follow @${esc(desa.handle)} dulu, lalu daftarkan dirimu sebagai arwah penghuni Desa Angker.`}</p>
    <form id="form-kartu" class="form" novalidate>
      <label>Username Instagram
        <div class="input-prefix"><span>@</span><input name="username" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="30" required placeholder="usernamekamu" ${undangan ? `value="${esc(undangan.username)}" readonly` : ''}></div>
      </label>
      <label>Nama arwah
        <input name="namaArwah" maxlength="20" required placeholder="mis. Arwah Penasaran">
        <span class="muted small">Nama arwah tampil di peta untuk semua orang. Username Instagram-mu bisa dilihat arwah lain yang sudah terverifikasi.</span>
      </label>
      <label>Pilih blok
        <select name="blok">${desa.blok.map(b => `<option value="${esc(b.id)}">${esc(b.nama)}</option>`).join('')}</select>
      </label>
      <p class="error" id="form-error" hidden></p>
      <button class="btn" type="submit">Bikin Kartu Arwah</button>
      <p class="muted small">Username Instagram dipakai untuk mencocokkan dengan daftar follower dan tampil di kartu identitasmu. Kami tidak pernah meminta password. Kartu tersimpan di browser ini, jadi buka web ini dari browser yang sama setiap hari. <a href="/privasi.html">Kebijakan privasi</a></p>
    </form>
  `;

  const form = document.getElementById('form-kartu') as HTMLFormElement;
  const err = document.getElementById('form-error')!;
  const tombol = form.querySelector('button[type=submit]') as HTMLButtonElement;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = new FormData(form);
    const username = String(data.get('username') ?? '').trim().replace(/^@/, '').toLowerCase();
    const namaArwah = String(data.get('namaArwah') ?? '').trim();
    const blok = String(data.get('blok') ?? '');

    let msg = '';
    if (!/^[a-z0-9._]{1,30}$/.test(username)) msg = 'Username Instagram hanya boleh huruf, angka, titik, dan garis bawah.';
    else if (namaArwah.length < 2) msg = 'Nama arwah minimal 2 huruf.';
    if (msg) {
      err.textContent = msg;
      err.hidden = false;
      return;
    }

    tombol.disabled = true;
    tombol.textContent = 'Mendaftarkan arwah…';
    try {
      if (undangan && kodeUndangan) {
        kartu = await pakaiUndangan(kodeUndangan, namaArwah, blok);
        tutupUndangan();
        muatStatistik();
      } else kartu = await buatKartu(username, namaArwah, blok, desa.day);
      undanganPesan = '';
      tampilkanArwah(kartu);
      renderKartu();
    } catch (e) {
      err.textContent = (e as Error).message;
      err.hidden = false;
      tombol.disabled = false;
      tombol.textContent = 'Bikin Kartu Arwah';
    }
  });
}

/** Tanpa link pribadi: kartu hanya bisa dibuat lewat DM, karena hanya bot yang bisa memastikan pemilik akun dan status follow. */
function renderLewatDm() {
  const ig = `https://www.instagram.com/${encodeURIComponent(desa.handle)}/`, dm = `https://ig.me/m/${encodeURIComponent(desa.handle)}`;
  sheetBody.innerHTML = `
    <h2>Kartu Arwah</h2>
    ${undanganPesan ? `<p class="status">${esc(undanganPesan)}</p>` : ''}
    <p class="muted">Gerbang desa hanya terbuka untuk follower @${esc(desa.handle)}. Mbah Kunci memeriksanya sendiri lewat DM.</p>
    <ol class="langkah">
      <li><strong>Follow @${esc(desa.handle)}</strong><a class="btn-ghost" href="${ig}" target="_blank" rel="noopener">Buka Instagram</a></li>
      <li><strong>Kirim DM berisi MASUK</strong><a class="btn" href="${dm}" target="_blank" rel="noopener">Kirim DM MASUK</a></li>
      <li><strong>Buka link dari Mbah Kunci</strong><span class="muted small">Link pribadi itu membuka gerbang. Kartumu langsung terverifikasi.</span></li>
    </ol>
    <p class="muted small">Belum follow? Mbah Kunci akan memintamu follow dulu, lalu kirim MASUK lagi. Kami tidak pernah meminta password.</p>
    <p class="muted small">Link dibuka di dalam aplikasi Instagram. Kalau mau main di Chrome atau Safari, salin link-nya ke sana sebelum dibuka, karena kartu tersimpan di browser yang membukanya.</p>`;
}

/** Link dari DM dibuka oleh orang yang kartunya sudah ada: verifikasi atau pindahkan ke perangkat ini. */
function renderPindah(u: Undangan) {
  const lain = kartu && kartu.username !== u.username;
  sheetBody.innerHTML = `
    <h2>Kartu Arwah</h2>
    ${lain
      ? `<p class="status">Link ini untuk @${esc(u.username)}, tapi perangkat ini sudah memakai kartu @${esc(kartu!.username)}. Buka link-nya di browser atau HP lain.</p>`
      : `<p class="muted">${kartu ? `Mbah Kunci mengenali @${esc(u.username)}. Tinggal satu ketukan lagi.` : `Kartu @${esc(u.username)} sudah ada. Pindahkan ke perangkat ini? Di perangkat lama kartunya akan hilang, poin dan wujudmu tetap.`}</p>
         <button class="btn" id="pakai-undangan">${kartu ? 'Verifikasi kartuku' : 'Pindahkan kartuku ke sini'}</button>`}
    <p class="error" id="aksi-error" hidden></p>
    ${kartu ? '<button class="btn-ghost" id="tutup-undangan">Lihat kartu di perangkat ini</button>' : ''}`;
  document.getElementById('tutup-undangan')?.addEventListener('click', () => { tutupUndangan(); renderKartu(); });
  const tombol = document.getElementById('pakai-undangan') as HTMLButtonElement | null;
  tombol?.addEventListener('click', async () => {
    tombol.disabled = true;
    try {
      kartu = await pakaiUndangan(kodeUndangan!);
      tutupUndangan();
      tampilkanArwah(kartu);
      muatStatistik();
      renderKartu();
    } catch (e) {
      const err = document.getElementById('aksi-error')!;
      err.textContent = (e as Error).message;
      err.hidden = false;
      tombol.disabled = false;
    }
  });
}

function statusHtml(k: KartuArwah) {
  if (MODE === 'lokal') return '';
  if (k.ditolak) return `<p class="status status-tolak">Kartu ini ditolak Juru Kunci. DM @${esc(desa.handle)} kalau ini keliru.</p>`;
  if (!k.terverifikasi)
    return `<p class="status">Menunggu verifikasi Juru Kunci. Pastikan kamu sudah follow @${esc(desa.handle)}. Poin tetap terkumpul.</p>`;
  return `<p class="status status-ok">Terverifikasi sebagai arwah Desa Angker.</p>`;
}

function kartuHtml(k: KartuArwah) {
  const fotoKartu = fotoHantu(k.wujud ?? (levelOf(k).nomor >= 2 ? 'arwah2' : 'arwah1'));
  return `
    <div class="kartu">
      <div class="kartu-head">
        <span>KARTU ARWAH</span>
        <span>${esc(desa.nama.toUpperCase())}</span>
      </div>
      <div class="kartu-body">
        <div class="kartu-foto" aria-hidden="true" style="--warna:${hantuById(k.wujud)?.warna ?? '#c9fff0'}">${fotoKartu ? `<img src="${fotoKartu}" alt="">` : '👻'}</div>
        <dl>
          <dt>No.</dt><dd>${esc(k.nomor)}</dd>
          <dt>Nama arwah</dt><dd>${esc(k.namaArwah)}</dd>
          <dt>Instagram</dt><dd>@${esc(k.username)}</dd>
          <dt>Wujud</dt><dd>${esc(levelOf(k).nama)}</dd>
          <dt>Blok</dt><dd>${esc(blokNama(k.blok))}</dd>
          <dt>Pindah sejak</dt><dd>${tgl(k.dibuat)}</dd>
        </dl>
      </div>
      <div class="kartu-foot">Berlaku selamanya. Sudah meninggal juga.</div>
    </div>`;
}

// ---------- Status ----------
const MAKS_STATUS = 140;
function statusFormHtml(k: KartuArwah) {
  if (k.ditolak) return '';
  if (MODE === 'supabase' && !k.terverifikasi) return '<p class="muted small">Setelah kartumu terverifikasi, kamu bisa memasang status di atas arwahmu.</p>';
  return `
    <form class="form status-form" id="status-form">
      <label>Status arwah
        <textarea id="status-teks" rows="2" maxlength="${MAKS_STATUS}" placeholder="mis. Lagi jaga sumur, jangan berisik">${esc(k.status ?? '')}</textarea>
      </label>
      <p class="muted small"><span id="status-sisa"></span> Bisa dibaca semua pengunjung. 40 huruf pertama tampil di peta, sisanya saat arwahmu diketuk. Status baru menghapus yang lama.</p>
      <p class="error" id="status-error" role="alert" hidden></p>
      <div class="status-aksi"><button class="btn" type="submit">Pasang status</button>${k.status ? '<button class="btn-ghost" type="button" id="status-hapus">Hapus status</button>' : ''}</div>
    </form>`;
}

function pasangStatus() {
  const form = document.getElementById('status-form') as HTMLFormElement | null;
  if (!form) return;
  const teks = document.getElementById('status-teks') as HTMLTextAreaElement;
  const sisa = document.getElementById('status-sisa')!, err = document.getElementById('status-error')!;
  const hitung = () => (sisa.textContent = `${teks.value.length}/${MAKS_STATUS}.`);
  hitung();
  teks.addEventListener('input', hitung);
  const simpan = async (isi: string) => {
    const tombol = form.querySelectorAll('button');
    tombol.forEach(b => (b.disabled = true));
    try {
      kartu = await ubahStatus(isi);
      tampilkanArwah(kartu);
      daring.kabari();
      teks.blur();
      renderKartu();
    } catch (e) {
      err.textContent = (e as Error).message;
      err.hidden = false;
      tombol.forEach(b => (b.disabled = false));
    }
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (teks.value.trim()) return void simpan(teks.value);
    err.textContent = 'Tulis statusnya dulu.';
    err.hidden = false;
  });
  document.getElementById('status-hapus')?.addEventListener('click', () => void simpan(''));
}

// ---------- Ngobrol (satu ruang untuk semua arwah) ----------
// Isi pesan selalu diambil dari database; kabar lewat Realtime hanya memberi tahu ada pesan baru.
const MAKS_PESAN = 150;
let pesanDesa: Pesan[] = [];
let pesanSiap = false;
let ambilAntre: number | undefined;
let ambilTerakhir = 0;
let dibaca = (() => { try { return Number(localStorage.getItem('desa-angker:dibaca')) || 0; } catch { return 0; } })();
const tabNgobrol = document.getElementById('ngobrol-gagang')!;
const panelNgobrol = document.getElementById('ngobrol-panel') as HTMLElement;
const isiNgobrol = document.getElementById('ngobrol-isi')!;
const ngobrolTerbuka = () => !panelNgobrol.hidden && !document.hidden;
const keBawah = () => { const d = document.getElementById('ngobrol-daftar'); if (d) d.scrollTop = d.scrollHeight; };
function bukaNgobrol(buka: boolean) {
  panelNgobrol.hidden = !buka;
  tabNgobrol.setAttribute('aria-expanded', String(buka));
  document.body.classList.toggle('ngobrol-buka', buka);
  if (!buka) return;
  renderNgobrol();
  keBawah();
  tandaiDibaca();
  void muatObrolan();
}
tabNgobrol.addEventListener('click', () => bukaNgobrol(!!panelNgobrol.hidden));
document.getElementById('ngobrol-tutup')!.addEventListener('click', () => bukaNgobrol(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panelNgobrol.hidden) bukaNgobrol(false); });
const idPeta = (p: Pesan) => (kartu?.id && p.arwah === kartu.id ? 'saya' : p.arwah);
let ocongMengetik = false;

function tandaiDibaca() {
  const akhir = pesanDesa.at(-1)?.id ?? 0;
  if (akhir > dibaca) { dibaca = akhir; try { localStorage.setItem('desa-angker:dibaca', String(akhir)); } catch { /* abaikan */ } }
  const ada = pesanDesa.some(p => p.id > dibaca && idPeta(p) !== 'saya');
  tabNgobrol.classList.toggle('ada-baru', ada);
  tabNgobrol.setAttribute('aria-label', ada ? 'Buka obrolan, ada pesan baru' : 'Buka obrolan');
}

async function muatObrolan() {
  clearTimeout(ambilAntre);
  ambilAntre = undefined;
  ambilTerakhir = Date.now();
  const baru = await bacaObrolan();
  if (!baru) return; // database tidak terjangkau: obrolan lama tetap tampil
  const lamaAkhir = pesanDesa.at(-1)?.id ?? 0;
  if (pesanSiap) for (const p of baru) if (p.id > lamaAkhir) scene.ucap(idPeta(p), p.teks);
  const berubah = baru.map(p => p.id).join() !== pesanDesa.map(p => p.id).join();
  pesanDesa = baru;
  pesanSiap = true;
  if (ngobrolTerbuka()) {
    if (berubah) gambarObrolan();
    tandaiDibaca();
  } else tabNgobrol.classList.toggle('ada-baru', pesanDesa.some(p => p.id > dibaca && idPeta(p) !== 'saya'));
}
/** Paling sering sekali per 2 detik, dengan jeda acak supaya semua HP tidak bertanya bersamaan. */
function segeraObrolan() {
  if (ambilAntre !== undefined || document.hidden) return;
  ambilAntre = window.setTimeout(muatObrolan, Math.max(0, ambilTerakhir + 2000 - Date.now()) + Math.random() * 800);
}
setInterval(() => { if (!document.hidden && (ngobrolTerbuka() || Date.now() - ambilTerakhir > 45_000)) void muatObrolan(); }, 15_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) segeraObrolan(); });
void muatObrolan();

const kapan = (iso: string) => {
  const m = Math.floor((Date.now() - Date.parse(iso)) / 60_000);
  return m < 1 ? 'baru saja' : m < 60 ? `${m} mnt` : `${Math.floor(m / 60)} jam`;
};
function gambarObrolan() {
  const daftar = document.getElementById('ngobrol-daftar');
  if (!daftar) return;
  document.getElementById('ngobrol-jumlah')!.textContent = `${pesanDesa.length} pesan`;
  const bawah = daftar.scrollHeight - daftar.scrollTop - daftar.clientHeight < 80;
  daftar.innerHTML = pesanDesa.length
    ? pesanDesa.map(p => {
        const milik = idPeta(p) === 'saya';
        return `<li class="pesan${milik ? ' milik' : ''}${p.tokoh ? ' tokoh' : ''}">
          <div class="pesan-kepala"><strong>${esc(p.nama)}</strong><span class="muted small">${esc(hantuById(p.wujud)?.nama ?? 'Arwah')}</span><time>${kapan(p.dibuat)}</time></div>
          <p>${esc(p.teks)}</p>
        </li>`;
      }).join('')
    : '<li class="muted small kosong">Belum ada obrolan. Sapa warga duluan, yuk! Panggil "Ocong" kalau mau ditemani. Pesan hilang sendiri setelah 24 jam.</li>';
  if (ocongMengetik) daftar.insertAdjacentHTML('beforeend', '<li class="pesan tokoh mengetik"><div class="pesan-kepala"><strong>Ocong</strong></div><p class="muted">sedang mengetik…</p></li>');
  if (bawah) keBawah();
}

/** Ocong menjawab beberapa detik kemudian; jawabannya juga muncul di atas Ocong di peta. */
async function tungguOcong(id: number) {
  ocongMengetik = true;
  gambarObrolan();
  keBawah();
  const p = await panggilOcong(id).catch(() => null);
  ocongMengetik = false;
  if (p && !pesanDesa.some(x => x.id === p.id)) {
    pesanDesa = [...pesanDesa, p].slice(-50);
    scene.ucap('ocong', p.teks);
    daring.kabariObrolan();
  }
  gambarObrolan();
  keBawah();
  tandaiDibaca();
}

function renderNgobrol() {
  let bawah = '';
  if (!kartuSiap) bawah = '<p class="muted small">Mencari kartumu di antara kabut…</p>';
  else if (!kartu) bawah = '<p class="muted small">Cuma pemilik Kartu Arwah yang bisa ikut ngobrol.</p><button class="btn" id="ngobrol-kartu">Bikin Kartu Arwah</button>';
  else if (kartu.ditolak) bawah = '<p class="muted small">Kartumu ditolak Juru Kunci, jadi belum bisa ikut ngobrol.</p>';
  else if (MODE === 'supabase' && !kartu.terverifikasi) bawah = '<p class="muted small">Kamu bisa ikut ngobrol setelah kartumu terverifikasi.</p>';
  else bawah = `
    <form class="ngobrol-form" id="ngobrol-form">
      <textarea id="ngobrol-teks" rows="1" maxlength="${MAKS_PESAN}" placeholder="Ketik pesan… (Enter)" aria-label="Pesan"></textarea>
      <button class="btn" type="submit">Kirim</button>
      <p class="muted small"><span id="ngobrol-sisa">0/${MAKS_PESAN}</span> · tanpa link · panggil "Ocong" buat ngobrol sama dia</p>
      <p class="error" id="ngobrol-error" role="alert" hidden></p>
    </form>`;
  const lama = document.getElementById('ngobrol-teks') as HTMLTextAreaElement | null;
  const ketikan = lama?.value ?? '';
  isiNgobrol.innerHTML = `
    <ol class="ngobrol-daftar" id="ngobrol-daftar" aria-live="polite"></ol>
    <div class="ngobrol-bawah">${bawah}</div>`;
  const baruTeks = document.getElementById('ngobrol-teks') as HTMLTextAreaElement | null;
  if (baruTeks && ketikan) baruTeks.value = ketikan;
  gambarObrolan();
  document.getElementById('ngobrol-kartu')?.addEventListener('click', () => { bukaNgobrol(false); openTab('kartu'); });
  const form = document.getElementById('ngobrol-form') as HTMLFormElement | null;
  if (!form) return;
  const teks = document.getElementById('ngobrol-teks') as HTMLTextAreaElement;
  const sisa = document.getElementById('ngobrol-sisa')!, err = document.getElementById('ngobrol-error')!;
  teks.addEventListener('input', () => {
    sisa.textContent = `${teks.value.length}/${MAKS_PESAN}`;
    teks.style.height = 'auto';
    teks.style.height = `${Math.min(teks.scrollHeight, 120)}px`;
  });
  teks.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!teks.value.trim()) return;
    const tombol = form.querySelector('button')!;
    tombol.disabled = true;
    err.hidden = true;
    try {
      const p = await kirimObrolan(teks.value);
      if (!pesanDesa.some(x => x.id === p.id)) pesanDesa = [...pesanDesa, p].slice(-50);
      teks.value = '';
      teks.dispatchEvent(new Event('input'));
      scene.ucap('saya', p.teks);
      gambarObrolan();
      keBawah();
      tandaiDibaca();
      daring.kabariObrolan();
      if (memanggilOcong(p.teks)) void tungguOcong(p.id);
    } catch (x) {
      err.textContent = (x as Error).message;
      err.hidden = false;
    }
    tombol.disabled = false;
    teks.focus();
  });
}

// ---------- Bagikan Kartu Arwah ke Story Instagram ----------
const jendelaStory = document.createElement('dialog');
jendelaStory.className = 'obrolan story';
jendelaStory.setAttribute('aria-label', 'Bagikan ke Story');
app.append(jendelaStory);
jendelaStory.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  if (t === jendelaStory || t.closest('.obrolan-tutup')) jendelaStory.close();
});
jendelaStory.addEventListener('close', () => { const img = jendelaStory.querySelector('img'); if (img) URL.revokeObjectURL(img.src); });
async function bagikanStory(k: KartuArwah) {
  const tombol = document.getElementById('bagikan-story') as HTMLButtonElement | null;
  if (tombol) { tombol.disabled = true; tombol.lastChild!.textContent = 'Menyiapkan gambar…'; }
  try {
    const { buatGambarStory } = await import('./story');
    const blob = await buatGambarStory({ kartu: k, blok: blokNama(k.blok), akun: desa.handle, web: location.origin });
    const berkas = new File([blob], `kartu-arwah-${k.nomor}.png`, { type: 'image/png' });
    const bisaBagi = !!navigator.canShare?.({ files: [berkas] });
    const alamat = URL.createObjectURL(blob);
    jendelaStory.innerHTML = `
      <div class="story-isi">
        <img src="${alamat}" alt="Kartu Arwah ukuran Story">
        <p class="small">Pasang di Story, lalu <strong>tag @${esc(desa.handle)}</strong> pakai stiker Mention. Mbah Kunci kasih <strong>+${POIN.story} Poin Seram</strong> (sekali sehari) dan balas lewat DM 👻</p>
        ${bisaBagi ? '<button class="btn" id="story-bagi">Bagikan ke Instagram</button>' : ''}
        <a class="${bisaBagi ? 'btn-ghost' : 'btn'}" id="story-simpan" href="${alamat}" download="${berkas.name}">Simpan gambar</a>
        <p class="muted small">${bisaBagi ? 'Pilih Instagram → Story di daftar aplikasi.' : 'Setelah tersimpan, buka Instagram → Story → pilih gambar ini dari galeri.'}
          Kalau tombolnya tidak jalan (misalnya dibuka dari dalam Instagram), tekan lama gambarnya lalu simpan.</p>
        <button class="btn-ghost obrolan-tutup">Tutup</button>
      </div>`;
    document.getElementById('story-bagi')?.addEventListener('click', async () => {
      try {
        await navigator.share({ files: [berkas], text: `Aku warga Desa Angker 👻 Berani masuk? DM MASUK ke @${desa.handle}` });
      } catch (e) {
        if ((e as Error).name !== 'AbortError') document.getElementById('story-simpan')?.click();
      }
    });
    jendelaStory.showModal();
  } catch (e) {
    const err = document.getElementById('aksi-error');
    if (err) { err.textContent = `Gambar Story gagal dibuat: ${(e as Error).message}`; err.hidden = false; }
  } finally {
    if (tombol) { tombol.disabled = false; tombol.lastChild!.textContent = 'Bagikan kartu ke Story'; }
  }
}

// ---------- Identitas arwah lain ----------
const identitas = document.createElement('dialog');
identitas.className = 'obrolan identitas';
identitas.setAttribute('aria-label', 'Identitas arwah');
app.append(identitas);
identitas.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  if (t === identitas || t.closest('.obrolan-tutup')) identitas.close();
  if (t.closest('#identitas-kartu')) { identitas.close(); openTab('kartu'); }
});
let dilihat = '';
function tampilIdentitas(p: Penghuni, isi: string, level: string) {
  const foto = fotoHantu(p.wujud ?? (p.level === 2 ? 'arwah2' : 'arwah1'));
  const tanda = p.online ? '<i class="titik on"></i>Online' : '<i class="titik"></i>Offline';
  identitas.innerHTML = `
    <div class="kartu">
      <div class="kartu-head"><span>IDENTITAS ARWAH</span><span class="tanda">${tanda}</span></div>
      <div class="kartu-body">
        <div class="kartu-foto" aria-hidden="true">${foto ? `<img src="${foto}" alt="">` : '👻'}</div>
        <dl>${isi}${level ? `<dt>Wujud</dt><dd>${esc(level)}</dd>` : ''}</dl>
      </div>
    </div>`;
}
scene.onPilih(async p => {
  if (!p) return openTab('kartu');
  dilihat = p.id;
  const bagian = (status: string | null, catatan = '', tombol = '') => {
    const d = document.createElement('div');
    d.className = 'obrolan-isi';
    d.innerHTML = `${status ? `<p class="status-penuh">“${esc(status)}”</p>` : ''}${catatan ? `<p class="muted small">${catatan}</p>` : ''}
      <div class="obrolan-aksi"><button class="obrolan-tutup">Tutup</button>${tombol}</div>`;
    identitas.append(d);
  };
  const nama = `<dt>Nama arwah</dt><dd>${esc(p.nama)}</dd>`;
  const wujud = hantuById(p.wujud)?.nama ?? (p.level === 2 ? 'Arwah Penasaran' : 'Arwah Baru');
  const punya = !!kartu && !kartu.ditolak;
  tampilIdentitas(p, nama, wujud);
  if (!p.kartu) bagian(null, 'Arwah ini belum punya Kartu Arwah yang terverifikasi.');
  else if (!punya) bagian(p.status, 'Identitas lengkap hanya bisa dilihat sesama pemilik Kartu Arwah.', kartu ? '' : '<button class="obrolan-lagi" id="identitas-kartu">Bikin kartu</button>');
  else bagian(p.status, 'Membuka kartu…');
  if (!identitas.open) identitas.showModal();
  if (!p.kartu || !punya) return;
  let i: Identitas | null = null, pesan = 'Arwah ini sudah tidak ada di desa.';
  try { i = await lihatArwah(p.kartu); } catch (e) { pesan = (e as Error).message; }
  if (dilihat !== p.id || !identitas.open) return;
  if (!i) {
    tampilIdentitas(p, nama, wujud);
    return bagian(p.status, esc(pesan));
  }
  const poin = [0, 0, AMBANG.penasaran, AMBANG.pilihWujud, AMBANG.senior][i.tingkat]; // cukup untuk nama level
  const ig = i.username
    ? `<dt>Instagram</dt><dd><a href="https://www.instagram.com/${encodeURIComponent(i.username)}/" target="_blank" rel="noopener">@${esc(i.username)}</a></dd>`
    : '';
  tampilIdentitas(p, `<dt>Nama arwah</dt><dd>${esc(i.nama)}</dd>${ig}<dt>Blok</dt><dd>${esc(blokNama(i.blok))}</dd><dt>Pindah sejak</dt><dd>${tgl(i.dibuat.slice(0, 10))}</dd>`,
    levelOf({ poin, wujud: i.wujud } as KartuArwah).nama);
  bagian(i.status, i.username ? '' : 'Username Instagram terlihat setelah kartumu terverifikasi.');
});

// ---------- Poin & upgrade ----------
function progresHtml(k: KartuArwah) {
  const lv = levelOf(k);
  const sudahCheckin = k.checkinTerakhir === hariIni();
  const bonus = k.wujud === 'pocong' ? POIN.checkinPocong : POIN.checkin;
  const persen = lv.berikutnya ? Math.min(100, ((k.poin - lv.dari) / (lv.berikutnya - lv.dari)) * 100) : 100;
  const bisaPilih = k.poin >= AMBANG.pilihWujud && !k.wujud;

  return `
    <section class="progres">
      <div class="progres-head">
        <div>
          <span class="muted small">Level ${lv.nomor}</span>
          <strong>${esc(lv.nama)}</strong>
        </div>
        <div class="poin"><strong>${fmt.format(k.poin)}</strong><span class="muted small">Poin Seram</span></div>
      </div>
      <div class="angker-bar"><div style="width:${persen}%"></div></div>
      <p class="muted small">${
        lv.berikutnya
          ? `${fmt.format(lv.berikutnya - k.poin)} poin lagi menuju ${lv.nomor === 1 ? 'Arwah Penasaran' : lv.nomor === 2 ? 'pilih wujud hantu' : 'Hantu Senior'}`
          : 'Level tertinggi. Kamu bisa dicalonkan jadi Kuncen Blok.'
      }</p>
      <button class="btn" id="checkin" ${sudahCheckin ? 'disabled' : ''}>
        ${sudahCheckin ? `Sudah check-in hari ini · ${k.beruntun} hari beruntun` : `Check-in hari ini (+${bonus} poin)`}
      </button>
    </section>
    ${rumahHtml(k)}
    ${energiHtml()}
    ${petakUmpetHtml()}
    ${aksesoriHtml(k)}
    ${bisaPilih ? pilihWujudHtml() : k.wujud ? gantiWujudHtml(k) : intipWujudHtml(k)}
    <section class="cara-poin">
      <h3 class="section-title">Cara dapat Poin Seram</h3>
      <ul class="plain">
        <li>Check-in di web tiap hari: +${POIN.checkin}</li>
        <li>Kumpulkan bola energi di peta: bisa +1 sampai +30, tapi awas bola kutukan yang mengurangi poin</li>
        <li>Share kartu ke Story dan tag @${esc(desa.handle)}: +${POIN.story}, sekali sehari</li>
        <li>Komen kamu terpilih dipasang di desa: bonus dari Juru Kunci</li>
        <li>Temukan Ocong yang ngumpet tiap malam 19.00–23.00 WIB: +30 / +20 / +15 untuk 3 penemu pertama, +5 untuk yang lain</li>
        <li>Ajak teman pindah ke desa: segera</li>
      </ul>
    </section>`;
}

function rumahHtml(k: KartuArwah) {
  const id = idRumahSaya(), letak = id ? rumahWarga.letak(id) : null;
  if (!letak) {
    return `<section class="rumah-saya"><h3 class="section-title">🏠 Rumah ghaib</h3>
      <p class="muted small">${k.ditolak ? 'Kartu ini ditolak, jadi belum dapat rumah.' : 'Rumah ghaibmu dibangun tukang arwah setelah kartumu terverifikasi. Malam hari kelihatan di peta, siang hari jadi tanda keramat.'}</p></section>`;
  }
  return `<section class="rumah-saya"><h3 class="section-title">🏠 Rumah ghaibmu</h3>
    <p><strong>${esc(letak.alamat)}</strong></p>
    <p class="muted small">Malam hari rumahnya bercahaya hijau. Siang hari cuma kelihatan tanda keramat, biar manusia nggak curiga.</p>
    <button class="btn-ghost" id="lihat-rumah">Lihat rumahku di peta</button></section>`;
}

function petakUmpetHtml() {
  const d = petakUmpet.penemu(), aktif = ocongNgumpet();
  return `<section class="petak-umpet"><h3 class="section-title">🙈 Petak Umpet Ocong</h3>
    <p class="muted small">Tiap malam jam ${PETAK_UMPET.mulai}.00–${PETAK_UMPET.selesai}.00 WIB Ocong ngumpet di balik pohon atau rumah. Tekan <b>Jalan</b> di peta, cari dia, lalu sentuh.
    Penemu ke-1 dapat +${PETAK_UMPET.hadiah[0]}, ke-2 +${PETAK_UMPET.hadiah[1]}, ke-3 +${PETAK_UMPET.hadiah[2]}, yang lain +${PETAK_UMPET.lainnya}.</p>
    ${aktif ? `<p class="small">Malam ini dia ngumpet di sekitar <strong>${esc(petakUmpet.tempat().petunjuk)}</strong>.</p>` : ''}
    ${d?.saya ? `<p class="small">✅ Kamu penemu ke-${d.saya} malam ini.</p>` : ''}
    ${d?.penemu.length ? `<p class="small">Sudah ketemu ${fmt.format(d.total)} arwah:</p><ol class="small">${d.penemu.map(p => `<li>${esc(p.nama)}</li>`).join('')}</ol>` : aktif ? '<p class="small muted">Belum ada yang menemukan. Jadilah yang pertama!</p>' : ''}
  </section>`;
}

function aksesoriHtml(k: KartuArwah) {
  const pakai = [k.pakai?.kepala, k.pakai?.sekitar].map(barangById).filter(b => !!b);
  const n = pasarBerikutnya();
  return `<section class="aksesori-info"><h3 class="section-title">🏮 Aksesoris arwah</h3>
    <p class="muted small">Pasar Ghaib buka tiap ${PASAR.nama.join(', ')} jam ${PASAR.mulai}.00–24.00 WIB di Lapangan Gentayangan (lewat Gapura Gaib, khusus arwah berwujud hantu). Topi, mahkota, lentera, kelelawar… dibeli pakai poin, dan semua penghuni bisa melihatnya di arwahmu.</p>
    <p class="small">${pakai.length ? `Sedang dipakai: <strong>${pakai.map(b => `${b.emoji} ${esc(b.nama)}`).join(' + ')}</strong>` : 'Belum pakai aksesoris.'}</p>
    <button class="btn-ghost" id="ke-pasar">${pasarBuka() ? '🏮 Pasar sedang buka · Belanja sekarang' : `Lemari aksesoris · pasar buka ${n.selisih === 0 ? 'malam ini' : n.nama}`}</button></section>`;
}

function energiHtml() {
  const sisa = energi.sisa();
  return `<section class="energi-info"><h3 class="section-title">✨ Bola energi</h3>
    <p class="muted small">Tiap ${ENERGI.menit} menit muncul ${ENERGI.bola} bola energi di sekitar desa. Tekan <b>Jalan</b> di peta, lalu sentuhkan arwahmu ke bolanya.
    Isinya untung-untungan: kebanyakan menambah poin, ada bola emas +20 sampai +30, tapi ada juga bola kutukan yang mengurangi poin.</p>
    <p class="small">Jatah hari ini: <strong>${sisa === null ? ENERGI.jatah : sisa} dari ${ENERGI.jatah} bola</strong></p></section>`;
}

/** Wujud yang bisa dipilih nanti, terkunci sampai poinnya cukup. */
function intipWujudHtml(k: KartuArwah) {
  return `
    <section class="pilih-wujud terkunci">
      <h3>🔒 Wujud hantu yang bisa kamu pilih</h3>
      <p class="muted small">Terbuka di ${AMBANG.pilihWujud} Poin Seram (kurang ${fmt.format(Math.max(0, AMBANG.pilihWujud - k.poin))} lagi).</p>
      <div class="wujud-grid">
        ${HANTU.map(h => `
          <div class="wujud" style="--warna:${h.warna}">
            ${fotoHantu(h.id) ? `<img class="wujud-foto" src="${fotoHantu(h.id)}" alt="">` : '<span class="wujud-dot"></span>'}
            <strong>${esc(h.nama)}</strong>
            <span class="small">${esc(h.kemampuan)}</span>
            <span class="muted small">${esc(h.peran)}</span>
          </div>`).join('')}
      </div>
    </section>`;
}

/** Sudah punya wujud: boleh ganti dengan bayar poin, seminggu sekali. */
function gantiWujudHtml(k: KartuArwah) {
  const sisaJeda = k.wujudDiganti ? GANTI_WUJUD.jedaHari * 86_400_000 - (Date.now() - Date.parse(k.wujudDiganti)) : 0;
  const kurang = AMBANG.pilihWujud + GANTI_WUJUD.biaya - k.poin;
  const alasan = sisaJeda > 0 ? `Bisa ganti lagi ${Math.ceil(sisaJeda / 86_400_000)} hari lagi.`
    : kurang > 0 ? `Poinmu kurang ${fmt.format(kurang)} lagi (sisa poin setelah bayar harus tetap ${AMBANG.pilihWujud}).` : '';
  return `
    <details class="pilih-wujud ganti-wujud">
      <summary>🔄 Bosan jadi ${esc(hantuById(k.wujud)?.nama ?? 'hantu ini')}? Ganti wujud (${GANTI_WUJUD.biaya} poin)</summary>
      <p class="muted small">Bayar ${GANTI_WUJUD.biaya} Poin Seram, lalu tunggu ${GANTI_WUJUD.jedaHari} hari sebelum bisa ganti lagi.${alasan ? ` <b>${alasan}</b>` : ''}</p>
      <div class="wujud-grid">
        ${HANTU.filter(h => h.id !== k.wujud).map(h => `
          <button class="wujud" data-wujud="${h.id}" style="--warna:${h.warna}" ${alasan ? 'disabled' : ''}>
            ${fotoHantu(h.id) ? `<img class="wujud-foto" src="${fotoHantu(h.id)}" alt="">` : '<span class="wujud-dot"></span>'}
            <strong>${esc(h.nama)}</strong>
            <span class="small">${esc(h.kemampuan)}</span>
          </button>`).join('')}
      </div>
    </details>`;
}

function pilihWujudHtml() {
  return `
    <section class="pilih-wujud">
      <h3>Saatnya pilih wujud hantu</h3>
      <p class="muted small">Wujudmu menentukan pasukan dan perannya di cerita. Nanti masih bisa diganti dengan ${GANTI_WUJUD.biaya} poin.</p>
      <div class="wujud-grid">
        ${HANTU.map(h => `
          <button class="wujud" data-wujud="${h.id}" style="--warna:${h.warna}">
            ${fotoHantu(h.id) ? `<img class="wujud-foto" src="${fotoHantu(h.id)}" alt="">` : '<span class="wujud-dot"></span>'}
            <strong>${esc(h.nama)}</strong>
            <span class="small">${esc(h.kemampuan)}</span>
            <span class="muted small">${esc(h.peran)}</span>
          </button>`).join('')}
      </div>
    </section>`;
}

function pasangAksiProgres(k: KartuArwah) {
  document.getElementById('ke-pasar')?.addEventListener('click', () => openTab('pasar'));
  document.getElementById('lihat-rumah')?.addEventListener('click', () => {
    const id = idRumahSaya(), letak = id ? rumahWarga.letak(id) : null;
    if (!letak) return;
    openTab('peta');
    scene.fokusKe(letak.x, letak.z, true);
  });
  const err = document.getElementById('aksi-error')!;
  const gagal = (e: unknown) => {
    err.textContent = (e as Error).message;
    err.hidden = false;
  };
  const btn = document.getElementById('checkin') as HTMLButtonElement | null;
  btn?.addEventListener('click', async () => {
    if (k.checkinTerakhir === hariIni()) return;
    btn.disabled = true;
    try {
      kartu = await checkin();
      tampilkanArwah(kartu); // naik level bisa mengubah bentuk arwah
      renderKartu();
    } catch (e) {
      gagal(e);
      btn.disabled = false;
    }
  });
  sheetBody.querySelectorAll<HTMLButtonElement>('.wujud').forEach(b =>
    b.addEventListener('click', async () => {
      const h = hantuById(b.dataset.wujud);
      if (!h || h.id === k.wujud) return;
      if (!confirm(k.wujud ? `Ganti jadi ${h.nama}? Poinmu dipotong ${GANTI_WUJUD.biaya}, dan baru bisa ganti lagi ${GANTI_WUJUD.jedaHari} hari lagi.`
        : `Jadi ${h.nama}? Nanti kalau mau ganti, bayar ${GANTI_WUJUD.biaya} poin.`)) return;
      try {
        kartu = await pilihWujud(h.id);
        tampilkanArwah(kartu);
        renderKartu();
      } catch (e) {
        gagal(e);
      }
    }),
  );
}

// ---------- Blok ----------
function renderBlok() {
  const blokData = desa.blok.map(b =>
    stat ? { ...b, penghuni: stat.blok[b.id] ?? 0, mingguIni: stat.blok_minggu_ini[b.id] ?? 0 } : b,
  );
  const pasukan = stat?.pasukan ?? desa.pasukan;
  const sorted = [...blokData].sort((a, b) => b.penghuni - a.penghuni);
  sheetBody.innerHTML = `
    <h2>Klasemen Blok</h2>
    <p class="muted">Tiga blok berebut jadi yang paling ramai arwahnya. Ajak temanmu pindah ke blokmu.</p>
    <ol class="ranking blok-klasemen">
      ${sorted
        .map((b, i) => {
          const c = CIRI_BLOK[b.id as BlokId], g = GELAR_BLOK[Math.min(i, GELAR_BLOK.length - 1)];
          return `
          <li class="blok-kartu${i === 0 ? ' juara' : ''}" style="--warna:${c?.warna ?? 'var(--moss)'}">
            <span class="blok-lambang" aria-hidden="true">${c?.lambang ?? '🏚️'}<b>${i + 1}</b></span>
            <div>
              <span class="blok-gelar">${g.ikon} ${g.nama}</span>
              <strong>${esc(b.nama)}</strong>
              ${c ? `<span class="blok-julukan">“${c.julukan}”</span><span class="muted small">${c.semboyan}</span>` : ''}
              <span class="muted small">Kuncen: ${b.kuncen ? esc(b.kuncen) : 'belum ada'}</span>
              <span class="blok-ket small">${g.ket}</span>
            </div>
            <div class="rank-num">
              <strong>${fmt.format(b.penghuni)}</strong>
              <span class="muted small">arwah</span>
              <span class="muted small">+${fmt.format(b.mingguIni)} minggu ini</span>
            </div>
          </li>`;
        })
        .join('')}
    </ol>
    <button class="btn" id="ke-kartu">Pilih blok lewat Kartu Arwah</button>

    <h2 class="sub-h2">Pasukan Hantu</h2>
    <p class="muted">Jumlah arwah per wujud. Pasukan paling ramai disebut Mbah Kunci di video tiap minggu.</p>
    <ol class="ranking">
      ${[...HANTU]
        .sort((a, b) => (pasukan[b.id] ?? 0) - (pasukan[a.id] ?? 0))
        .map((h, i) => `
          <li>
            <span class="rank">${i + 1}</span>
            ${fotoHantu(h.id) ? `<img class="pasukan-foto" src="${fotoHantu(h.id)}" alt="">` : ''}
            <div>
              <strong><span class="wujud-dot inline" style="--warna:${h.warna}"></span>${esc(h.nama)}</strong>
              <span class="muted small">${esc(h.kemampuan)}</span>
            </div>
            <div class="rank-num"><strong>${fmt.format(pasukan[h.id] ?? 0)}</strong><span class="muted small">arwah</span></div>
          </li>`)
        .join('')}
    </ol>
  `;
  document.getElementById('ke-kartu')!.addEventListener('click', () => openTab('kartu'));
}

// ---------- Pasar Ghaib ----------
let isiPasarTerakhir: IsiPasar | null = null;
async function renderPasar() {
  const n = pasarBerikutnya();
  const jadwal = `Buka tiap <b>${PASAR.nama.join(', ')}</b> (Senin, Kamis, Jumat) jam ${PASAR.mulai}.00–24.00 WIB di <b>Lapangan Gentayangan</b>, masuk lewat Gapura Gaib. Khusus arwah yang sudah berwujud hantu. Dagangannya ganti tiap malam pasar.`;
  if (!isiPasarTerakhir) sheetBody.innerHTML = `<h2>🏮 Pasar Ghaib</h2><p class="muted">Pedagang gaib sedang menata lapak…</p>`;
  const d = DEMO ? pasarDemo() : await isiPasar();
  if (tabAktif !== 'pasar') return; // pengunjung sudah pindah halaman
  if (!d) { sheetBody.innerHTML = `<h2>🏮 Pasar Ghaib</h2><p class="muted">Pasar tidak bisa dibuka sekarang. Coba lagi sebentar.</p>`; return; }
  isiPasarTerakhir = d;
  pasar.isiMeja(d.stok);
  const sah = bolehEnergi(kartu), hantu = !!hantuById(kartu?.wujud), diPasar = scene.wilayah() === 'lapangan';
  const tombol = (b: { id: string; harga: number }) => {
    if (d.milik.includes(b.id)) return `<button class="btn-ghost" disabled>Sudah punya</button>`;
    if (!d.buka || !sah || !hantu || !diPasar) return `<button class="btn-ghost" disabled>${b.harga} poin</button>`;
    return `<button class="btn" data-beli="${esc(b.id)}" ${d.bisa !== null && d.bisa < b.harga ? 'disabled' : ''}>Beli · ${b.harga} poin</button>`;
  };
  const kartuBarang = (id: string, isi: string) => { const b = barangById(id); return b ? `<li class="barang"><span class="emoji gambar-3d" data-gambar="${esc(b.id)}">${b.emoji}</span><div><strong>${esc(b.nama)}</strong><small>${esc(b.ket)}</small></div>${isi}</li>` : ''; };
  const lemari = (slot: Slot) => d.milik.map(barangById).filter(b => b?.slot === slot).map(b => {
    const dipakai = d.pakai?.[slot] === b!.id;
    return kartuBarang(b!.id, `<button class="${dipakai ? 'btn' : 'btn-ghost'}" data-pakai="${slot}" data-id="${dipakai ? '' : esc(b!.id)}">${dipakai ? 'Lepas' : 'Pakai'}</button>`);
  }).join('');
  sheetBody.innerHTML = `<div class="pasar">
    <h2>🏮 Pasar Ghaib</h2>
    <p class="chip ${d.buka ? 'buka' : ''}">${d.buka ? 'BUKA sampai 24.00 WIB' : `Tutup · buka lagi ${n.selisih === 0 ? 'malam ini jam 18.00' : n.nama}`}</p>
    <p class="muted small">${jadwal}</p>
    ${!kartu ? '<p class="small">Bikin Kartu Arwah dulu supaya bisa belanja. Caranya: komen <b>ARWAH</b> di video terbaru @desa_angker.ku.</p>'
      : !sah ? '<p class="small">Belanja di pasar bisa setelah kartumu terverifikasi.</p>'
      : !hantu ? `<p class="small">Pasar Ghaib khusus arwah yang sudah berwujud hantu. Kumpulkan ${AMBANG.pilihWujud} Poin Seram lalu pilih wujudmu dulu.</p>`
      : d.buka && !diPasar ? '<p class="small">Pasarnya di Lapangan Gentayangan. Tekan <b>Jalan</b>, masuk lewat <b>Gapura Gaib</b>, lalu ketuk papan Pasar Ghaib.</p>'
      : `<p class="small">Poin yang bisa dibelanjakan: <strong>${fmt.format(d.bisa ?? 0)}</strong> <span class="muted">(belanja tidak akan membuat levelmu turun)</span></p>`}
    <h3 class="section-title">${d.buka ? 'Dagangan malam ini' : 'Dagangan berikutnya menunggu malam pasar'}</h3>
    ${d.buka ? `<ul class="plain daftar-barang">${d.stok.map(b => kartuBarang(b.id, tombol(b))).join('')}</ul>` : `<p class="muted small">Semua barang: ${KATALOG.map(b => `${b.emoji} ${esc(b.nama)} (${b.harga})`).join(' · ')}</p>`}
    <p class="error" id="pasar-error" hidden></p>
    ${d.milik.length ? `<h3 class="section-title">Lemari aksesorismu</h3><p class="muted small">Boleh pakai satu di kepala dan satu di sekitar badan. Ganti-ganti kapan saja, gratis.</p>
      <ul class="plain daftar-barang">${lemari('kepala')}${lemari('sekitar')}</ul>` : ''}
  </div>`;
  // gambar 3D tiap barang (satu per bingkai supaya halaman tidak tersendat)
  const antre = [...sheetBody.querySelectorAll<HTMLElement>('[data-gambar]')];
  const lukis = () => {
    const el = antre.shift();
    if (!el) return;
    const url = gambarAksesori(el.dataset.gambar!);
    if (url) el.innerHTML = `<img src="${url}" alt="" width="64" height="64">`;
    requestAnimationFrame(lukis);
  };
  requestAnimationFrame(lukis);
  const err = document.getElementById('pasar-error')!;
  const gagal = (e: unknown) => { err.textContent = (e as Error).message; err.hidden = false; };
  sheetBody.querySelectorAll<HTMLButtonElement>('[data-beli]').forEach(btn => btn.addEventListener('click', async () => {
    const b = barangById(btn.dataset.beli)!;
    if (!confirm(`Beli ${b.nama} seharga ${b.harga} poin? Langsung dipakai di arwahmu.`)) return;
    btn.disabled = true;
    try {
      const h = DEMO ? { poin: (kartu?.poin ?? 0) - b.harga, kepala: b.slot === 'kepala' ? b.id : kartu?.pakai?.kepala ?? null, sekitar: b.slot === 'sekitar' ? b.id : kartu?.pakai?.sekitar ?? null } : await beliAksesori(b.id);
      if (kartu) { kartu = { ...kartu, poin: h.poin, pakai: { kepala: h.kepala, sekitar: h.sekitar } }; tampilkanArwah(kartu); }
      scene.ucap('saya', `${b.emoji} ${b.nama} baru! Cocok nggak? 😎`);
      isiPasarTerakhir = null;
      void renderPasar();
    } catch (e) { btn.disabled = false; gagal(e); }
  }));
  sheetBody.querySelectorAll<HTMLButtonElement>('[data-pakai]').forEach(btn => btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const slot = btn.dataset.pakai as Slot, p = await pakaiAksesori(slot, btn.dataset.id || null);
      if (kartu) { kartu = { ...kartu, pakai: p }; tampilkanArwah(kartu); }
      isiPasarTerakhir = null;
      void renderPasar();
    } catch (e) { btn.disabled = false; gagal(e); }
  }));
}
function pasarDemo(): IsiPasar {
  const stok = KATALOG.filter(b => ['caping', 'blangkon', 'mahkota', 'kunang', 'lentera', 'kelelawar'].includes(b.id));
  return { buka: true, stok, milik: kartu?.pakai?.kepala ? [kartu.pakai.kepala, kartu.pakai.sekitar ?? ''].filter(Boolean) : [], pakai: kartu?.pakai ?? null, bisa: kartu ? kartu.poin - levelOf(kartu).dari : null };
}

// ---------- Mode demo untuk tangkapan layar video ----------
function kartuDemo(): KartuArwah {
  const ganti = DEMO === 'gantiwujud' || DEMO === 'belanja' || DEMO === 'aksesori';
  return { id: 'demo', nomor: 'DA-482913', username: 'kamu', namaArwah: 'Arwah Kamu', blok: 'rawa', dibuat: hariIni(), poin: ganti ? 142 : 64, wujud: ganti ? 'pocong' : null,
    checkinTerakhir: null, beruntun: 3, terverifikasi: true, ditolak: false, status: null, rumah: 7,
    pakai: DEMO === 'aksesori' ? { kepala: 'mahkota', sekitar: 'kelelawar' } : { kepala: null, sekitar: null } };
}
function rumahDemo() {
  const nama = ['Kunti Manis', 'Tuyul Ceria', 'Pocong Galau', 'Si Kabut', 'Mbak Melati', 'Ki Sanak', 'Arwah Rindu', 'Genderu Wowo', 'Bola Api', 'Jelang Kung'];
  const wujud = [null, 'kuntilanak', 'tuyul', 'pocong', null, 'genderuwo', 'banaspati', 'jelangkung'];
  const d = Array.from({ length: 42 }, (_, i) => ({ id: `demo-${i}`, nama: nama[i % nama.length], blok: ['rawa', 'beringin', 'sumur'][i % 3], nomor: Math.floor(i / 3) + 1, wujud: wujud[i % wujud.length] }));
  d[18] = { id: 'demo', nama: 'Arwah Kamu', blok: 'rawa', nomor: 7, wujud: null };
  return d;
}
async function jalankanDemo(halaman: string) {
  const tunggu = (ms: number) => new Promise(r => setTimeout(r, ms));
  await tunggu(400);
  lipatPapan(true);
  if (halaman === 'kartu' || halaman === 'wujud' || halaman === 'gantiwujud') {
    openTab('kartu');
    await tunggu(300);
    if (halaman === 'wujud') document.querySelector('.pilih-wujud')?.scrollIntoView({ block: 'start' });
    if (halaman === 'gantiwujud') { const g = document.querySelector('.ganti-wujud'); g?.setAttribute('open', ''); g?.scrollIntoView({ block: 'start' }); }
  } else if (halaman === 'rumah') {
    aturLabel(false);
    const l = rumahWarga.letak('demo');
    if (l) scene.fokusKe(l.x, l.z, true);
  } else if (halaman === 'petakumpet' || halaman === 'ketemu') {
    petakUmpet.paksa(true);
    await tunggu(400);
    if (halaman === 'petakumpet') { const t = petakUmpet.tempat(); scene.fokusKe(t.x, t.z, true); }
    else { // Ocong ketahuan tepat di samping arwah pengunjung
      const p = scene.posisi();
      scene.umpetOcong({ x: p.x + 2.8, z: p.z + 0.4, hadap: 0 }, true);
      scene.fokusKe(p.x + 1.4, p.z + 0.2, true);
      await tunggu(1200);
      scene.ucap('ocong', 'YAAAH KETAHUAN! 😭');
      scene.ucap('saya', 'Penemu ke-1! +30 poin 🏆');
    }
  } else if (halaman === 'pasar' || halaman === 'belanja' || halaman === 'aksesori') {
    pasar.paksa(true);
    if (halaman !== 'aksesori') { scene.pindahWilayah('lapangan'); await tunggu(600); }
    if (halaman === 'belanja') openTab('pasar');
    else if (halaman === 'pasar') { const k = scene.kameraKini(); k.pos.set(PUSAT_PASAR.x, 4.2, PUSAT_PASAR.z + 9); k.lihat.set(PUSAT_PASAR.x, 1.4, PUSAT_PASAR.z - 0.6); }
    else {
      const p = scene.posisi();
      scene.fokusKe(p.x, p.z, true);
      await tunggu(1200);
      scene.ucap('saya', 'Mahkota baru, kelelawar baru 😎');
    }
  } else if (halaman === 'studio') {
    studio.paksa(true);
    await tunggu(400);
    const d = keDunia(0.4, 9), l = keDunia(0, 0.2), k = scene.kameraKini();
    k.pos.set(d.x, 4.6, d.z); k.lihat.set(l.x, 1.5, l.z);
  } else if (halaman === 'energi') {
    const p = energi.pamer();
    scene.fokusKe(p.x, p.z, true);
    await tunggu(1200);
    scene.ucap('saya', '+12 poin ✨');
  }
  await tunggu(1500);
  Object.assign(window, { demoSiap: true });
}
