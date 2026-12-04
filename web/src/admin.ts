// Halaman Juru Kunci: verifikasi Kartu Arwah, beri bonus poin, salin daftar username, awasi obrolan.
import './style.css';
import './admin.css';
import { MODE, supabaseAdmin } from './db';
import { hantuById } from './hantu';

interface Arwah {
  id: string;
  nomor: string;
  username: string;
  nama_arwah: string;
  blok: string;
  wujud: string | null;
  status?: string | null;
  bisu_sampai?: string | null;
  poin: number;
  beruntun: number;
  checkin_terakhir: string | null;
  terverifikasi: boolean;
  ditolak: boolean;
  dibuat: string;
}

type Filter = 'menunggu' | 'terverifikasi' | 'ditolak' | 'semua';

const root = document.getElementById('admin')!;
const esc = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const fmt = new Intl.NumberFormat('id-ID');
const BLOK: Record<string, string> = { beringin: 'Beringin', sumur: 'Sumur', rawa: 'Rawa' };

const sb = supabaseAdmin();

if (MODE === 'lokal' || !sb) {
  root.innerHTML = `
    <main class="adm-wrap">
      <h1>Juru Kunci</h1>
      <p class="muted">Database belum tersambung. Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di <code>web/.env.local</code>, lalu jalankan ulang. Langkahnya ada di <code>supabase/SETUP.md</code>.</p>
    </main>`;
} else {
  mulai();
}

async function mulai() {
  const { data } = await sb!.auth.getSession();
  if (!data.session) return tampilLogin();
  const { data: ok } = await sb!.rpc('is_juru_kunci');
  if (!ok) return tampilBukanAdmin(data.session.user.email ?? '');
  tampilDasbor();
}

function tampilLogin(pesan = '') {
  root.innerHTML = `
    <main class="adm-wrap adm-login">
      <h1>Juru Kunci</h1>
      <p class="muted">Masuk dengan akun Juru Kunci yang dibuat di Supabase.</p>
      <form id="login" class="form">
        <label>Email <input name="email" type="email" autocomplete="username" required></label>
        <label>Password <input name="password" type="password" autocomplete="current-password" required></label>
        <p class="error" ${pesan ? '' : 'hidden'}>${esc(pesan)}</p>
        <button class="btn" type="submit">Masuk</button>
      </form>
    </main>`;
  const form = document.getElementById('login') as HTMLFormElement;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(form);
    const { error } = await sb!.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) });
    if (error) return tampilLogin('Email atau password salah.');
    mulai();
  });
}

function tampilBukanAdmin(email: string) {
  root.innerHTML = `
    <main class="adm-wrap">
      <h1>Juru Kunci</h1>
      <p class="muted">Akun ${esc(email)} belum terdaftar sebagai Juru Kunci. Tambahkan user id-nya ke tabel <code>juru_kunci</code> (lihat SETUP.md).</p>
      <button class="btn-ghost" id="keluar">Keluar</button>
    </main>`;
  document.getElementById('keluar')!.addEventListener('click', keluar);
}

async function keluar() {
  await sb!.auth.signOut();
  tampilLogin();
}

let filter: Filter = 'menunggu';
let cari = '';
let daftar: Arwah[] = [];

function tampilDasbor() {
  root.innerHTML = `
    <main class="adm-wrap adm-wide">
      <header class="adm-head">
        <div>
          <h1>Juru Kunci</h1>
          <p class="muted small" id="ringkas">Memuat…</p>
        </div>
        <button class="btn-ghost" id="keluar">Keluar</button>
      </header>
      <div class="adm-bar">
        <div class="seg" role="tablist">
          ${(['menunggu', 'terverifikasi', 'ditolak', 'semua'] as Filter[])
            .map(f => `<button data-f="${f}" class="${f === filter ? 'on' : ''}">${f[0].toUpperCase() + f.slice(1)}</button>`)
            .join('')}
        </div>
        <input id="cari" placeholder="Cari username atau nama arwah" value="${esc(cari)}">
        <button class="btn-ghost" id="salin">Salin username</button>
      </div>
      <p class="muted small">Cocokkan username di bawah dengan daftar follower Instagram, lalu verifikasi. Hanya arwah terverifikasi yang dihitung di papan dan klasemen.</p>
      <div id="tabel"></div>
      <section class="adm-obrolan">
        <div class="adm-head"><h2>Obrolan 24 jam terakhir</h2><button class="btn-ghost" id="obrolan-muat">Muat ulang</button></div>
        <p class="muted small">Hapus pesan yang tidak pantas. Bisukan membuat arwah itu tidak bisa ngobrol selama 24 jam dan menghapus semua pesannya.</p>
        <div id="obrolan"></div>
      </section>
    </main>`;
  document.getElementById('obrolan-muat')!.addEventListener('click', muatObrolan);
  muatObrolan();
  document.getElementById('keluar')!.addEventListener('click', keluar);
  root.querySelectorAll<HTMLButtonElement>('.seg button').forEach(b =>
    b.addEventListener('click', () => {
      filter = b.dataset.f as Filter;
      root.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b));
      muat();
    }),
  );
  let t: number | undefined;
  document.getElementById('cari')!.addEventListener('input', e => {
    cari = (e.target as HTMLInputElement).value;
    clearTimeout(t);
    t = window.setTimeout(muat, 300);
  });
  document.getElementById('salin')!.addEventListener('click', async () => {
    await navigator.clipboard.writeText(daftar.map(a => a.username).join('\n'));
    (document.getElementById('salin') as HTMLButtonElement).textContent = `Tersalin (${daftar.length})`;
  });
  muat();
  muatRingkasan();
}

async function muatRingkasan() {
  const hitung = async (f: (q: any) => any) => {
    const { count } = await f(sb!.from('arwah').select('id', { count: 'exact', head: true }));
    return count ?? 0;
  };
  const [total, menunggu, ok] = await Promise.all([
    hitung(q => q),
    hitung(q => q.eq('terverifikasi', false).eq('ditolak', false)),
    hitung(q => q.eq('terverifikasi', true).eq('ditolak', false)),
  ]);
  document.getElementById('ringkas')!.textContent =
    `${fmt.format(total)} kartu · ${fmt.format(ok)} terverifikasi · ${fmt.format(menunggu)} menunggu`;
}

async function muat() {
  let q = sb!.from('arwah').select('*').order('dibuat', { ascending: false }).limit(200);
  if (filter === 'menunggu') q = q.eq('terverifikasi', false).eq('ditolak', false);
  if (filter === 'terverifikasi') q = q.eq('terverifikasi', true).eq('ditolak', false);
  if (filter === 'ditolak') q = q.eq('ditolak', true);
  const c = cari.trim().toLowerCase().replace(/[%,()]/g, '');
  if (c) q = q.or(`username.ilike.%${c}%,nama_arwah.ilike.%${c}%`);
  const { data, error } = await q;
  const tabel = document.getElementById('tabel')!;
  if (error) {
    tabel.innerHTML = `<p class="error">Gagal memuat: ${esc(error.message)}</p>`;
    return;
  }
  daftar = data as Arwah[];
  if (!daftar.length) {
    tabel.innerHTML = `<p class="muted">Tidak ada kartu di sini.</p>`;
    return;
  }
  tabel.innerHTML = `
    <table class="adm-table">
      <thead><tr><th>Arwah</th><th>Blok</th><th>Wujud</th><th class="num">Poin</th><th>Daftar</th><th>Status</th><th></th></tr></thead>
      <tbody>
        ${daftar
          .map(a => `
            <tr data-id="${a.id}">
              <td>
                <a href="https://www.instagram.com/${esc(a.username)}/" target="_blank" rel="noopener">@${esc(a.username)}</a>
                <span class="muted small">${esc(a.nama_arwah)} · ${esc(a.nomor)}</span>
                ${a.status ? `<span class="small">“${esc(a.status)}”</span>` : ''}
              </td>
              <td>${esc(BLOK[a.blok] ?? a.blok)}</td>
              <td>${esc(hantuById(a.wujud)?.nama ?? '—')}</td>
              <td class="num">${fmt.format(a.poin)}<span class="muted small">${a.beruntun} hari beruntun</span></td>
              <td>${new Date(a.dibuat).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</td>
              <td>${dibisukan(a) ? `<span class="pill pill-tolak">Bisu s.d. ${new Date(a.bisu_sampai!).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span> ` : ''}${a.ditolak ? '<span class="pill pill-tolak">Ditolak</span>' : a.terverifikasi ? '<span class="pill pill-ok">Terverifikasi</span>' : '<span class="pill">Menunggu</span>'}</td>
              <td class="aksi">
                ${!a.terverifikasi || a.ditolak ? '<button data-a="verif" class="btn-mini ok">Verifikasi</button>' : ''}
                ${!a.ditolak ? '<button data-a="tolak" class="btn-mini">Tolak</button>' : ''}
                <button data-a="poin" class="btn-mini">Beri poin</button>
                ${a.status ? '<button data-a="status" class="btn-mini">Hapus status</button>' : ''}
                ${dibisukan(a) ? '<button data-a="lepas" class="btn-mini">Lepas bisu</button>' : ''}
              </td>
            </tr>`)
          .join('')}
      </tbody>
    </table>
    ${daftar.length === 200 ? '<p class="muted small">Menampilkan 200 terbaru. Pakai pencarian untuk yang lain.</p>' : ''}`;

  tabel.querySelectorAll<HTMLButtonElement>('button[data-a]').forEach(b =>
    b.addEventListener('click', () => aksi(b.closest('tr')!.dataset.id!, b.dataset.a!)),
  );
}

async function aksi(id: string, jenis: string) {
  const a = daftar.find(x => x.id === id)!;
  let error: { message: string } | null = null;
  if (jenis === 'verif') {
    ({ error } = await sb!.from('arwah').update({ terverifikasi: true, ditolak: false }).eq('id', id));
  } else if (jenis === 'tolak') {
    if (!confirm(`Tolak @${a.username}? Kartunya tidak dihitung dan tidak bisa check-in.`)) return;
    ({ error } = await sb!.from('arwah').update({ ditolak: true, terverifikasi: false }).eq('id', id));
  } else if (jenis === 'status') {
    ({ error } = await sb!.rpc('hapus_status', { p_arwah: id }));
  } else if (jenis === 'lepas') {
    ({ error } = await sb!.rpc('bisukan_arwah', { p_arwah: id, p_jam: 0 }));
  } else if (jenis === 'poin') {
    const jumlah = Number(prompt(`Bonus poin untuk @${a.username} (boleh negatif):`, '50'));
    if (!jumlah) return;
    const alasan = prompt('Alasan (tampil di riwayat poin):', 'Komen terpilih');
    if (!alasan?.trim()) return;
    ({ error } = await sb!.rpc('beri_poin', { p_arwah: id, p_jumlah: jumlah, p_alasan: alasan }));
  }
  if (error) alert(`Gagal: ${error.message}`);
  muat();
  muatRingkasan();
}

const dibisukan = (a: Arwah) => !!a.bisu_sampai && Date.parse(a.bisu_sampai) > Date.now();

interface Pesan { id: number; arwah: string; nama: string; teks: string; dibuat: string }
async function muatObrolan() {
  const kotak = document.getElementById('obrolan');
  if (!kotak) return;
  const { data, error } = await sb!.rpc('baca_obrolan');
  if (error) { kotak.innerHTML = `<p class="error">Gagal memuat: ${esc(error.message)}</p>`; return; }
  const pesan = (data as Pesan[]).reverse();
  if (!pesan.length) { kotak.innerHTML = '<p class="muted">Belum ada obrolan.</p>'; return; }
  const ids = [...new Set(pesan.map(p => p.arwah))];
  const { data: orang } = await sb!.from('arwah').select('id, username').in('id', ids);
  const nama = new Map((orang ?? []).map((o: { id: string; username: string }) => [o.id, o.username]));
  kotak.innerHTML = `<table class="adm-table"><tbody>${pesan.map(p => `
    <tr data-id="${p.id}" data-arwah="${p.arwah}">
      <td><strong>${esc(p.nama)}</strong><span class="muted small">@${esc(nama.get(p.arwah) ?? '?')} · ${new Date(p.dibuat).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span></td>
      <td>${esc(p.teks)}</td>
      <td class="aksi"><button data-o="hapus" class="btn-mini">Hapus</button><button data-o="bisu" class="btn-mini">Bisukan 24 jam</button></td>
    </tr>`).join('')}</tbody></table>`;
  kotak.querySelectorAll<HTMLButtonElement>('button[data-o]').forEach(b => b.addEventListener('click', async () => {
    const tr = b.closest('tr')!;
    let error: { message: string } | null = null;
    if (b.dataset.o === 'hapus') ({ error } = await sb!.rpc('hapus_obrolan', { p_id: Number(tr.dataset.id) }));
    else {
      if (!confirm(`Bisukan @${nama.get(tr.dataset.arwah!) ?? 'arwah ini'} selama 24 jam? Semua pesannya ikut dihapus.`)) return;
      ({ error } = await sb!.rpc('bisukan_arwah', { p_arwah: tr.dataset.arwah, p_jam: 24, p_hapus: true }));
      muat();
    }
    if (error) alert(`Gagal: ${error.message}`);
    muatObrolan();
  }));
}
