// Antarmuka mode jalan: joystick (HP), WASD/panah (laptop), dan percakapan dengan benda atau tokoh terdekat.
import type { DesaScene } from './scene';
import type { Desa } from './types';
import { fotoTempat } from './foto';
import { suara } from './suara';
import { faseDari, jamWib } from './waktu';
import { acaraKini } from './acara';

const KOSONG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const siang = () => faseDari(jamWib()).id === 'siang';
/** Satu kalimat tambahan di musim acara. */
const musim = (natal: string, tahun: string) => {
  const a = acaraKini(jamWib());
  return a.natal ? [natal] : a.tahunBaru ? [tahun] : [];
};

interface Tokoh { nama: string; tombol: string; kata: () => string[] }
const TOKOH: Record<string, Tokoh> = {
  mbah: { nama: 'Mbah Kunci', tombol: 'Sapa', kata: () => siang()
    ? ['Ssst! Jangan gerak. Pak Bono lagi ngukur tanah.', 'Kalau ditanya, bilang ini cuma kebun. Kebun yang... berkabut.', 'Saya nggak takut hantu. Saya cuma suka siang hari.']
    : [...musim('Saljunya dingin. Saya pakai sarung dua lapis.', 'Tahun baru, kunci baru. Kunci lama hilang lagi.'), 'Sim salabim, sendal kiri hilang! ...Lho, sendal saya mana?', 'Sudah bikin Kartu Arwah? Poinnya buat pilih wujud hantu.', 'Kamu arwah, kan? Jangan berdiri di belakang saya ya.', 'Komen spot angker di Instagram. Besok saya pasang.'] },
  ocong: { nama: 'Ocong', tombol: 'Sapa', kata: () => siang()
    ? ['...saya guling. Guling nggak bisa ngomong.', 'Jangan dilihatin terus. Nanti ketahuan.', 'Tolong garukin hidung saya. Saya nggak punya tangan.']
    : [...musim('Manusia salju itu saya yang bikin. Ganteng, kan? Mirip saya.', 'Resolusi tahun ini: belajar lompat lebih tinggi.'), 'Makin serem, makin aman.', 'Mbah dari tadi nyari sendal. Padahal dipakai.', 'Hati-hati sama kucing itu. Dia jahat.', 'Ajak temanmu pindah ke sini. Sepi banget, ya kan.'] },
  bono: { nama: 'Pak Bono', tombol: 'Takuti', kata: () => [] /* reaksinya di takut.ts */ },
  sawah: { nama: 'Sawah', tombol: 'Lihat', kata: () => ['Padinya tumbuh sendiri. Yang nanam sudah lama pergi.', 'Orang-orangan sawahnya barusan menghadap ke sana. Iya, kan?', '(Satu petak kosong. Ada bekas lompatan Ocong.)'] },
  bambu: { nama: 'Rumpun Bambu', tombol: 'Dengar', kata: () => ['Kriet... kriet... Cuma angin. Anginnya lagi nggak ada.', 'Ada yang cekikikan di dalam. Sopan, jangan ikut ketawa.', '(Tempat favorit kuntilanak. Teduh dan sepi.)'] },
  pos: { nama: 'Pos Ronda', tombol: 'Ketuk', kata: () => ['Tok tok tok. Ada yang membalas, tok tok tok.', 'Jadwal ronda: malam ini kamu, besok kamu, lusa kamu.', '(Kopinya masih hangat. Tidak ada orangnya.)'] },
  pohonnatal: { nama: 'Pohon Natal', tombol: 'Lihat', kata: () => ['Lampunya dipasang Banaspati. Hemat listrik.', 'Kado di bawahnya kosong. Isinya sudah diambil Tuyul.', 'Selamat Natal untuk yang merayakan, dari semua penghuni desa.'] },
  manusiasalju: { nama: 'Manusia Salju', tombol: 'Sapa', kata: () => ['Ocong yang bikin. Katanya mirip dia.', '(Hidungnya wortel. Tadi wortelnya masih dua.)', 'Dingin? Kami sudah biasa. Sudah meninggal juga.'] },
  spanduktahun: { nama: 'Spanduk Tahun Baru', tombol: 'Baca', kata: () => ['Tahun baru, desa masih berdiri. Pak Bono gagal lagi.', 'Resolusi Mbah Kunci: berani sama hantu. Belum berhasil.', 'Jangan lupa check-in di tahun yang baru.'] },
  danau: { nama: 'Danau', tombol: 'Intip', kata: () => ['Airnya tenang. Terlalu tenang.', 'Perahunya setengah karam. Yang punya belum pulang sejak 1987.', '(Ada yang melambai dari dalam air. Kamu melambai balik. Sopan.)'] },
  kuburan: { nama: 'Kuburan', tombol: 'Permisi', kata: () => siang()
    ? ['Sepi. Penghuninya lagi menyamar semua.', '(Rapi sekali. Siapa yang nyapu?)']
    : ['Semuanya kosong. Orangnya lagi pada jalan-jalan.', '“Lima menit lagi...” (suara dari dalam)', 'Permisi dulu, biar nggak disusul.'] },
  jalanraya: { nama: 'Jalan Raya Lama', tombol: 'Lihat', kata: () => ['Dulu ramai. Sekarang yang lewat cuma kabut.', 'KOTA 13 km. Anehnya, dari mana pun selalu 13 km.', 'Lumutnya lebih tua dari Mbah Kunci.'] },
  bakso: { nama: 'Mas Bakso', tombol: 'Beli', kata: () => ['Satu mangkuk, ya? Eh… kamu bisa makan nggak sih?', 'Tiap lewat sini pelanggannya Mbah Kunci doang. Sama kucing.', 'Kemarin ada yang pesan bakso, pas saya noleh orangnya ilang. Mangkuknya juga.', 'Jangan bilang Pak Bono saya mangkal di sini, ya.'] },
  sate: { nama: 'Pak Sate', tombol: 'Pesan', kata: () => ['Sepuluh tusuk, pakai lontong? Bayarnya pakai daun juga boleh, asal bukan daun kuburan.', 'Asapnya wangi, kan? Ocong tadi sampai lompat ke sini.', 'Saya jualan malam karena siang panas. Pelanggan malam di sini… agak dingin tangannya.', 'Kok dari tadi yang beli nggak napak tanah ya…'] },
  kucing: { nama: 'Kucing Hitam', tombol: 'Elus', kata: () => ['Meong.', '(Dia menatap Ocong lama sekali.)', '(Dia mendengkur. Mencurigakan.)'] },
};

export function pasangJalan(scene: DesaScene, desa: Desa, sebelumMulai: () => void) {
  const tombol = document.getElementById('tombol-jalan')!;
  const layar = document.createElement('div');
  layar.className = 'jalan-ui';
  layar.hidden = true;
  layar.innerHTML = `
    <div class="sapaan" id="sapaan" hidden><div><strong></strong><p aria-live="polite"></p></div><button></button></div>
    <div class="joystick" id="joystick" aria-hidden="true"><div></div></div>
    <p class="jalan-tips">WASD atau panah untuk jalan · Shift lari · E menyapa · geser untuk melihat sekitar</p>
    <dialog class="obrolan" id="obrolan" aria-labelledby="obrolan-nama">
      <img alt="">
      <div class="obrolan-isi"><h3 id="obrolan-nama"></h3><p aria-live="polite"></p>
        <div class="obrolan-aksi"><button class="obrolan-tutup">Tutup</button><button class="obrolan-lagi"></button></div></div>
    </dialog>`;
  document.getElementById('app')!.append(layar);

  const kotak = layar.querySelector<HTMLElement>('#sapaan')!;
  const judul = kotak.querySelector('strong')!, isi = kotak.querySelector('p')!, aksi = kotak.querySelector('button')!;
  const popup = layar.querySelector<HTMLDialogElement>('#obrolan')!;
  const popFoto = popup.querySelector('img')!, popNama = popup.querySelector('h3')!, popKata = popup.querySelector('p')!, popLagi = popup.querySelector<HTMLButtonElement>('.obrolan-lagi')!;
  let lawan = ''; // yang sedang diajak bicara; tidak ikut berubah walau tokohnya berjalan menjauh
  const giliran: Record<string, number> = {};
  let dekat: string | null = null;
  let aktif = false;

  scene.onDekat(id => {
    dekat = id;
    kotak.hidden = !id;
    if (!id) return;
    const t = TOKOH[id];
    if (t) {
      judul.textContent = t.nama;
      isi.textContent = '';
      aksi.textContent = t.tombol;
      aksi.hidden = false;
    } else {
      const s = desa.spots.find(x => x.id === id)!;
      judul.textContent = s.nama;
      isi.textContent = `${s.day > 0 ? `Dipasang Day ${s.day}` : 'Sejak dulu'} · ${s.usulan}`;
      aksi.hidden = true;
    }
  });
  const sapa = () => {
    const t = dekat ? TOKOH[dekat] : undefined;
    if (!t || !dekat) return;
    if (dekat === 'bono') {
      if (scene.takuti()) suara.takut();
      return;
    }
    lawan = dekat;
    lepas();
    popNama.textContent = t.nama;
    popLagi.textContent = `${t.tombol} lagi`;
    popFoto.hidden = false;
    popFoto.src = KOSONG;
    bicara();
    popup.showModal();
    popLagi.focus();
    const id = lawan;
    setTimeout(() => { // gambar pertama butuh waktu, jadi popup tampil lebih dulu
      const foto = fotoTempat(id, ['malam', 'dini'].includes(faseDari(jamWib()).id));
      if (id !== lawan) return;
      popFoto.hidden = !foto;
      if (foto) popFoto.src = foto;
    }, 60);
  };
  const bicara = () => {
    const k = TOKOH[lawan].kata();
    giliran[lawan] = ((giliran[lawan] ?? -1) + 1) % k.length;
    popKata.textContent = k[giliran[lawan]];
    suara.sapa();
  };
  popLagi.addEventListener('click', bicara);
  popup.querySelector('.obrolan-tutup')!.addEventListener('click', () => popup.close());
  popup.addEventListener('click', e => { if (e.target === popup) popup.close(); }); // ketuk di luar kotak
  aksi.addEventListener('click', sapa);

  // Keyboard
  const tekan = new Set<string>();
  const dariTombol = () => {
    const ada = (...k: string[]) => (k.some(x => tekan.has(x)) ? 1 : 0);
    scene.setGerak(ada('KeyD', 'ArrowRight') - ada('KeyA', 'ArrowLeft'), ada('KeyW', 'ArrowUp') - ada('KeyS', 'ArrowDown'), tekan.has('ShiftLeft') || tekan.has('ShiftRight'));
  };
  addEventListener('keydown', e => {
    if (!aktif || e.ctrlKey || e.metaKey || e.altKey) return;
    if (popup.open) { // Esc ditangani dialog sendiri: menutup popup, bukan mode jalan
      if (e.code === 'KeyE' && !e.repeat) bicara();
      return;
    }
    if (e.code === 'KeyE' && !e.repeat) sapa();
    if (e.code === 'Escape') return setAktif(false);
    if (!/^(Key[WASD]|Arrow|Shift)/.test(e.code)) return;
    if (e.code.startsWith('Arrow')) e.preventDefault();
    tekan.add(e.code);
    dariTombol();
  });
  addEventListener('keyup', e => { if (tekan.delete(e.code)) dariTombol(); });
  const lepas = () => { tekan.clear(); scene.setGerak(0, 0); };
  addEventListener('blur', lepas);

  // Joystick
  const joy = layar.querySelector<HTMLElement>('#joystick')!;
  const kenop = joy.firstElementChild as HTMLElement;
  const arahkan = (e: PointerEvent) => {
    const r = joy.getBoundingClientRect(), maks = r.width / 2 - 10;
    let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    const d = Math.hypot(x, y);
    if (d > maks) { x *= maks / d; y *= maks / d; }
    kenop.style.transform = `translate(${x}px, ${y}px)`;
    scene.setGerak(x / maks, -y / maks, d > maks * 1.35);
  };
  joy.addEventListener('pointerdown', e => { joy.setPointerCapture(e.pointerId); arahkan(e); });
  joy.addEventListener('pointermove', e => { if (joy.hasPointerCapture(e.pointerId)) arahkan(e); });
  for (const n of ['pointerup', 'pointercancel'] as const) joy.addEventListener(n, () => { kenop.style.transform = ''; scene.setGerak(0, 0); });

  function setAktif(ya: boolean) {
    if (ya === aktif) return;
    aktif = ya;
    if (ya) sebelumMulai();
    if (popup.open) popup.close();
    lepas();
    kenop.style.transform = '';
    layar.hidden = !ya;
    tombol.setAttribute('aria-pressed', String(ya));
    tombol.querySelector('span')!.textContent = ya ? 'Selesai' : 'Jalan';
    document.body.classList.toggle('mode-jalan', ya);
    scene.setJalan(ya);
  }
  tombol.addEventListener('click', () => { setAktif(!aktif); tombol.blur(); });
  return { berhenti: () => setAktif(false) };
}
