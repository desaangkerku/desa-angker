# Desa Angker

Seri konten harian + web komunitas. Desa kosong mau digusur, Mbah Kunci (juru kunci penakut), Ocong si pocong, dan para "arwah" (follower) membuatnya makin angker lewat komen.

```
desa-angker/
├── supabase/
│   ├── schema.sql          tabel + aturan keamanan + fungsi (jalankan di Supabase)
│   ├── SETUP.md            langkah menyambungkan database
│   ├── TELEGRAM.md         langkah memasang bot Telegram Juru Kunci
│   ├── INSTAGRAM.md        langkah memasang bot Instagram (komentar → DM → link kartu)
│   ├── functions/instagram kode bot Instagram; hanya melayani AKUN_UJI sampai BUKA_UMUM = ya
│   ├── jadwal-instagram.sql menjalankan bot Instagram tiap menit
│   ├── functions/telegram  kode bot (notifikasi, verifikasi, bonus poin)
│   └── uji-schema.mjs      uji otomatis skema tanpa Supabase
├── docs/
│   ├── series-bible.md     konsep, tokoh, istilah, gaya visual, batasan konten
│   └── skrip-day-1-3.md    skrip episode + checklist produksi harian
├── instagram/              foto profil (dirender dari web/foto-profil.html)
└── web/                    aplikasi web (Vite + TypeScript + three.js)
    └── src/data/desa.json  SATU-SATUNYA file yang diubah tiap hari
```

## Menjalankan web di komputer

```bash
cd web
npm install
npm run dev
```

Lalu buka alamat yang muncul (mis. http://localhost:5173).

## Update harian (setelah video tayang)

Edit `web/src/data/desa.json`:

1. `day` → naik 1.
2. `hariMenujuPenggusuran` → turun 1.
3. `penghuniGaib` → jumlah follower terbaru; `diperbarui` → tanggal hari ini.
4. `tingkatAngker` dan `manusiaKabur` → sesuai kejadian di video.
5. Tambah spot pemenang ke `spots`:
   ```json
   { "id": "sumur-tua", "nama": "Sumur Tua", "day": 2, "usulan": "@akunpemenang · 1.204 like",
     "tipe": "sumur", "x": -3, "z": -2, "blok": "sumur" }
   ```
   `tipe` yang tersedia: `gerbang`, `spanduk`, `rumah`, `lentera`, `beringin`, `sumur`, `makam`.
   `x`/`z` = posisi di peta (kira-kira -12 sampai 12). Jangan menumpuk dengan spot lain.
6. Hapus spot itu dari `rencana`, perbarui `blok` (jumlah penghuni per blok), tambah `pengumuman` kalau perlu.
7. Perbarui `pasukan` (jumlah arwah per wujud hantu) untuk klasemen Pasukan Hantu.

Spot dengan `day > 0` otomatis diberi label bersinar di peta.

## Waktu realtime (WIB)

Desa mengikuti jam WIB, apa pun zona waktu HP pengunjung. Jam dan teksnya di `web/src/waktu.ts`, warna langit di `web/src/langit.ts`, samaran siang di `web/src/samaran.ts`.

| Jam | Fase | Yang terjadi |
|---|---|---|
| 00-05 | Dini hari | paling gelap |
| 05-10 | Pagi | matahari terbit |
| 10-15 | Siang | Pak Bono survei, hantu menyamar |
| 15-18 | Sore | langit oranye, lentera menyala |
| 18-24 | Malam | semua hantu keluar |

Uji coba saat `npm run dev`: tambahkan `?jam=13` di alamat. Tidak berlaku di web online. Galeri: `/karakter.html` dan `/karakter.html?samaran`.

Belum ada (Tahap 2-3): bonus poin malam, poin Jaga Siang, voting sore, kejadian langka dini hari.

## Acara kalender (WIB)

Daftarnya di `web/src/acara.ts`, hiasannya di `web/src/dekorasi.ts`.

| Tanggal | Yang terjadi |
|---|---|
| 20-26 Des | Natal: pohon natal, manusia salju buatan Ocong, salju turun, tanah memutih |
| 31 Des | Spanduk tahun baru, hitung mundur di papan; kembang api mulai 18.00, paling ramai 23.30-00.45 |
| 1 Jan | Spanduk tahun baru; kembang api sampai 03.00 |

Uji coba saat `npm run dev`: `?tanggal=2026-12-31&jam=23.9`. Tidak berlaku di web online.

## Mode jalan, hewan, dan suara

- `web/src/jalan.ts`: joystick, WASD, dan kalimat tiap tokoh (ubah daftar `TOKOH`).
- Tombol Sapa, Lihat, Intip, Permisi, dan Elus membuka popup bergambar (`.obrolan`). Gambarnya dirender dari model 3D di `web/src/foto.ts` (`fotoTempat`). Tombol Takuti tidak memakai popup supaya reaksi Pak Bono terlihat.
- `web/src/takut.ts`: reaksi Pak Bono saat ditakuti (siang, mode jalan, tombol Takuti). Umumnya kabur dan mengintip, Genderuwo membuatnya pingsan, Tuyul dikejar. Kalimatnya di `TERIAK` dan `PULANG`. Hanya tampil di layar pengunjung itu, tidak mengubah poin atau "Manusia kabur".
- Pohon dan bangunan yang menutupi arwahmu memudar halus (`penghalang` di `web/src/scene.ts`).
- `web/src/ikon.ts`: ikon vektor (SVG) menu dan tombol.
- `web/src/hewan.ts`: hewan siang dan malam.
- `web/src/suara.ts`: suara disintesis di browser, tanpa berkas audio. Mulai setelah sentuhan pertama.
- Tombol label (di sebelah tombol suara) menyembunyikan label tempat; nama tokoh tetap tampil. Pilihannya diingat di browser.
- Papan desa bisa dilipat; pilihannya diingat di browser.

## Pemandangan desa

- Kamera peta: tarik untuk geser, scroll atau cubit untuk zoom, klik kanan atau dua jari untuk memutar, plus tombol +, −, dan kembali ke tengah. Batasnya di `aturKontrol` (`web/src/scene.ts`).
- `web/src/alam.ts`: jalan raya berlumut, danau, kuburan kecil, rumput, batu, jamur. Ini latar tetap, bukan spot netizen.
- Posisi danau dan kuburan ada di `DANAU` dan `KUBURAN` (di bagian atas berkas). Saat menambah spot di `desa.json`, hindari sekitar (17, -1.5) radius 7, (-12.5, 11) radius 4, (-5.5, -7.6) radius 2, dan z di atas 14 (jalan raya, di depan gerbang).
- Danau tidak bisa dimasuki arwah maupun Pak Bono. Kuburan boleh dilewati. Kalimat saat didekati ada di `TOKOH` (`web/src/jalan.ts`).
- `web/src/papan.ts`: pembuat tulisan papan.

## Penghuni di peta (online dan offline)

- `web/src/penghuni.ts` menggabungkan daftar dari database (`penghuni_desa`, kartu terverifikasi, maksimal 60 yang terakhir aktif) dengan arwah yang sedang online. Disegarkan tiap 60 detik.
- Titik hijau penuh = online, lingkaran kosong = offline. Malam hari arwah offline berjalan sendiri di jalur tetap (`buatRute` di `scene.ts`), sama di semua layar. Siang hari mereka sedang menyamar, jadi diam di satu titik jalurnya (berganti tiap 6 jam). Tiap arwah punya "rumah" acak di seluruh peta dan hanya berkeliling sekitar 9 langkah dari situ; yang berpapasan saling memberi jarak (`jagaJarak`), jadi tidak menumpuk.
- Ketuk arwah untuk membuka identitas (`lihat_arwah`): hanya pemilik kartu, dan username Instagram hanya untuk kartu terverifikasi. Tamu melihat nama dan status.
- Status (`ubah_status`): maksimal 140 huruf, 40 huruf pertama tampil di gelembung, tanpa link, jeda 10 detik. Disimpan di kolom `status`, jadi yang baru menimpa yang lama. Hapus status kasar lewat `/admin.html`.
- Arwah tidak punya bayangan (sesuai cerita, sekaligus menghemat HP). Mbah Kunci dan Pak Bono tetap berbayang.
- `web/src/daring.ts`: Supabase Realtime (Presence + Broadcast) di kanal `desa-1` sampai `desa-10`. Yang dikirim hanya wujud, level tampilan, nomor acak, posisi, dan id kartu.
- Maksimal 15 orang per ruang (`MAKS_RUANG`); yang datang terakhir pindah ke ruang berikutnya. Angka di layar adalah jumlah di ruang itu, bukan seluruh web.
- Paket gratis Supabase: 200 sambungan bersamaan. Di atas itu peta tetap jalan, hanya arwah lain tidak tampil.
- Kanalnya publik: orang yang paham teknis bisa mengirim arwah palsu. Datanya divalidasi, dan tidak memengaruhi poin atau klasemen.
- `web/src/ringan.ts`: versi hemat model hantu untuk arwah lain.
- `web/src/arwah.ts`: roh kabut untuk yang belum memilih wujud (Level 1 bingung, Level 2 membawa kaca pembesar, siang jadi balon). Kamu hijau, pengunjung lain biru. Galeri: `/karakter.html?arwah`.
- Tulisan papan gerbang dan spanduk ada di `web/src/scene.ts`, cari `tulisan(`.

## Obrolan desa (chat)

- Tombol **CHAT** di tepi kiri peta membuka panel mengambang. Satu ruang untuk semua arwah. Titik merah = ada pesan baru.
- Siapa saja bisa membaca; hanya kartu terverifikasi yang bisa menulis (`kirim_obrolan`). Maksimal 150 huruf, tanpa link, jeda 3 detik.
- Pesan terhapus sendiri setelah 24 jam (`baca_obrolan` hanya mengambil 50 pesan terakhir dalam 24 jam).
- Pesan baru juga muncul 9 detik sebagai gelembung hijau di atas arwah pengirimnya.
- Isi pesan selalu dari database. Realtime hanya mengirim kabar `o` "ada pesan baru"; cadangannya, panel terbuka menyegarkan tiap 15 detik.
- Pemilik bisa menghapus pesannya sendiri. Di `/admin.html` ada bagian "Obrolan 24 jam terakhir": Hapus pesan, Bisukan 24 jam (semua pesannya ikut terhapus), dan Lepas bisu di tabel kartu.

## Ocong di obrolan (chat bot gratis)

- Pesan yang menyebut "Ocong" (mis. "Ocong lagi apa?", "@ocong") dijawab Ocong sekitar 1 detik kemudian. Jawabannya tampil di panel chat dan sebagai gelembung di atas Ocong (siang hari di atas guling jemuran).
- Tanpa AI dan tanpa biaya: jawaban dipilih dari kamus `KAMUS` di `supabase/functions/ocong/index.ts` menurut kata di pesan (salam, lagi apa, cara ikut, poin, penggusuran, Mbah Kunci, kucing, kata kasar, jam, dll.), siang/malam, dan tanggal (Natal, tahun baru). Jawaban yang masih terlihat di obrolan tidak diulang. Tambah kalimat atau topik baru langsung di kamus itu.
- Database (`ocong_ambil`) memastikan pesannya asli, baru (maks. 2 menit), belum dijawab, dan Ocong tidak sedang sibuk: jeda 5 detik antar jawaban, 1 jawaban per 20 detik per arwah, maks. 60 per jam (`OCONG_MAKS_PER_JAM`).
- Uji: `cd supabase/functions/ocong && deno run --allow-env --allow-read uji.ts`.

## Konten dari AI lewat Telegram

- Bot Telegram Juru Kunci (`supabase/functions/telegram`) meminta Claude mengusulkan ide video dan menulis naskah. Juru Kunci menyetujui, merevisi, atau membuang lewat tombol. Saran sendiri: tombol **✍️ Kasih saran video** atau `/saran ...`.
- Data di tabel `konten` (status usulan → menulis → naskah → siap, atau dibuang) dan `tg_keadaan` (catatan yang ditunggu, jatah AI harian). Hanya bot (secret key) yang bisa membaca.
- Ide pagi: `supabase/jadwal-telegram.sql` (07.00 WIB, sekali sehari). Batas biaya: `KONTEN_MAKS_PER_HARI` (bawaan 20 permintaan per hari).
- Watak penulis dan cerita desa ada di konstanta `CERITA`. Uji: `cd supabase/functions/telegram && deno run --allow-env --allow-read --allow-net=127.0.0.1 uji-konten.ts`.
- Tahap berikutnya: naskah yang disetujui dibuat video otomatis dari desa 3D, lalu diposting.

## Wilayah luar desa

`web/src/pinggiran.ts`: jalan setapak, sawah, rumpun bambu, pos ronda, dan hutan. `LUAS` (60) adalah jarak terjauh dari tengah desa yang bisa didatangi. Bukit tidak bisa didaki.

## Sistem level & wujud hantu

Angka di web dan `supabase/schema.sql` harus sama. Jalankan SQL dulu, baru unggah web. Atur angkanya di `web/src/hantu.ts` (`POIN`, `AMBANG`, daftar `HANTU`).

| Level | Nama | Syarat |
|---|---|---|
| 1 | Arwah Baru | Bikin Kartu Arwah (+20 poin) |
| 2 | Arwah Penasaran | 40 poin (hari pertama) |
| 3 | Pilih wujud (Pocong, Kuntilanak, Tuyul, Genderuwo, Jelangkung, Banaspati) | 80 poin (hari ketiga), pilihan permanen |
| 4 | Hantu Senior | 300 poin |

Poin saat ini datang dari check-in harian (+20, Pocong +25). Bonus komen terpilih, event Malam Jumat, dan ajak teman tampil sebagai "segera" karena butuh database.

## Deploy (gratis)

```bash
cd web
npm run build
```

Folder `web/dist` bisa diunggah ke Netlify, Vercel, atau Cloudflare Pages. Hubungkan domain sendiri (mis. `app.namadomain.id`) dari dashboard hosting tersebut.

## Database & halaman Juru Kunci

- Tanpa `web/.env.local`, web berjalan di **mode lokal** (data di browser saja) untuk uji coba.
- Dengan Supabase tersambung (lihat `supabase/SETUP.md`), Kartu Arwah, poin, dan wujud disimpan di database. Semua perubahan poin dijalankan di server, jadi tidak bisa dicurangi dari browser.
- Papan **Penghuni gaib**, klasemen Blok, dan Pasukan Hantu otomatis dihitung dari arwah **terverifikasi**. Angka manual di `desa.json` hanya dipakai di mode lokal.
- Halaman admin: `/admin.html` → login Juru Kunci → verifikasi / tolak kartu, beri bonus poin, salin daftar username.

## Yang belum ada

- Pemulihan kartu tanpa DM Instagram (lewat DM sudah ada: balas MASUK, buka link di HP baru).
- Kartu hanya dibuat lewat link pribadi dari DM (`pakai_undangan`). `buat_kartu` sengaja menolak (`LEWAT_DM`), karena web tidak bisa memeriksa follow.
- CAPTCHA di form Kartu Arwah (disarankan sebelum diumumkan besar-besaran).
- Ajak teman (link referral) dan event Kumpul Malam Jumat.
- Chat pribadi antar arwah (sengaja belum: susah diawasi).
- Tab Pasar (brand partner), sesuai roadmap.
- Model 3D Mbah Kunci, Ocong, dan keenam wujud hantu ada di `web/src/hantu3d.ts`, galerinya di `/karakter.html` saat `npm run dev`. Galeri tidak ikut build; modelnya sendiri sudah dipakai di peta, Kartu Arwah, pilih wujud, dan Pasukan Hantu.
- Model 3D bangunan masih bentuk dasar di kode (`web/src/scene.ts`). Bisa diganti model `.glb` dari Blender agar sama dengan video.

## Video Reels dari desa 3D (mode rekam)

- `web/rekam.html` + `src/rekam.ts`: desa tanpa tombol, kamera dan teks diatur oleh rencana video (`web/rekam/rencana/*.json`). Sorotan kamera yang tersedia ada di `SOROT` (desa, akhir, gerbang, spanduk, rumah, lentera, kuburan, kuburan2, danau, mbah, ocong, jemuran, bono, bonojemuran). Tiap adegan: `detik`, `kamera`, `teks`, `gaya` (biasa/besar/akhir), `ucap` (ocong/mbah), `aksi` (takuti, siang saja).
- `web/rekam/rekam.mjs`: Playwright membuka halaman itu, menjalankan jam halaman gambar demi gambar (30 fps, jadi mulus walau komputer lambat), memotret tiap gambar, dan ffmpeg menggabungkannya dengan musik buatan `rekam/musik.mjs` menjadi MP4 1080x1920.
  `cd web && node rekam/rekam.mjs rekam/rencana/001-asal-usul.json` → `web/rekam/hasil/001-asal-usul.mp4`. Butuh `ffmpeg` dan `npx playwright install chromium`.
- Pratinjau di browser: `npm run dev`, lalu buka `/rekam.html?video=001-asal-usul`.
- `.github/workflows/rekam-video.yml`: merekam di GitHub Actions (workflow_dispatch atau repository_dispatch `rekam`) lalu mengirim video ke Telegram lewat secret `TELEGRAM_TOKEN` dan `PEMILIK_TELEGRAM`.
- Narasi Mbah Kunci: kolom `suara` di tiap adegan. `rekam/suara.mjs` meminta seluruh narasi satu video ke Gemini TTS dalam satu permintaan (jatah gratis terbatas per hari; model TTS terbaru dipilih otomatis, bisa dipaksa `GEMINI_TTS_MODEL`; suara `GEMINI_SUARA`, bawaan Algenib) dengan arahan gaya kakek film animasi, lalu memotongnya per kalimat dengan penyelarasan Whisper (`rekam/sejajar.py`, butuh `faster-whisper`; ucapan di luar naskah, misalnya arahan gaya yang ikut terbaca, terbuang). Tanpa Whisper, cadangannya memotong di jeda hening terpanjang. Rekaman utuh disimpan sebagai `utuh.flac` supaya pemotongan bisa diulang tanpa meminta suara lagi. Kunci dari `GEMINI_API_KEY` atau berkas `~/Downloads/kunci-gemini.txt` (`KUNCI_GEMINI`), dikirim lewat header, tidak pernah dicetak. Hasil disimpan di `rekam/suara/<nama-rencana>/` dan ikut diunggah ke GitHub; satu baris berubah = seluruh narasi dibuat ulang supaya suaranya konsisten. Adegan memanjang mengikuti suara, musik mengecil saat Mbah bicara (sidechain).
- Musik dibuat dari kode (dengung, angin, kotak musik, efek per adegan), jadi bebas hak cipta.
- Gaya: huruf Fredoka (cerita) dan Luckiest Guy (teks kaget), keduanya lisensi OFL dari @fontsource. Teks muncul kata per kata dan memantul; kata di antara *bintang* atau HURUF BESAR diberi warna sorot. Efek: kamera tangan, guncangan + kilat pada adegan `besar`/`takuti`, kabur sekejap saat ganti adegan, bintik film, pinggiran gelap.
