"""Mencari kapan tiap baris naskah diucapkan di rekaman narasi.

Dipakai rekam/suara.mjs: python3 sejajar.py <berkas-suara> <naskah.json>
naskah.json berisi daftar teks baris. Keluaran (stdout): JSON [[mulai, selesai], ...] dalam detik, satu per baris.
Ucapan di luar naskah (misalnya arahan gaya yang ikut terbaca) otomatis terlewati.
Butuh paket faster-whisper dan ffmpeg.
"""
import json
import re
import subprocess
import sys
from difflib import SequenceMatcher

import numpy as np
from faster_whisper import WhisperModel


def rapikan(teks):
    return re.sub(r"[^a-z0-9 ]", " ", teks.lower()).split()


def main():
    berkas, naskah = sys.argv[1], json.load(open(sys.argv[2], encoding="utf-8"))
    mentah = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", berkas, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    model = WhisperModel("small", device="cpu", compute_type="int8")
    bagian, _ = model.transcribe(np.frombuffer(mentah, np.float32), language="id", word_timestamps=True)
    kata = []
    for b in bagian:
        for w in b.words or []:
            for k in rapikan(w.word):
                kata.append((k, w.start, w.end))
    if not kata:
        sys.exit("Tidak ada ucapan yang terdengar di rekaman.")

    hasil, pos = [], 0
    for baris in naskah:
        target = " ".join(rapikan(baris))
        n = max(1, len(target.split()))
        terbaik = (-1.0, pos, pos + n)
        # Cari di depan posisi sekarang: awal boleh bergeser, panjang boleh beda sedikit
        for awal in range(pos, min(len(kata), pos + 120)):
            for panjang in range(max(1, n - 3), n + 4):
                akhir = awal + panjang
                if akhir > len(kata):
                    break
                calon = " ".join(k for k, _, _ in kata[awal:akhir])
                nilai = SequenceMatcher(None, target, calon).ratio() - 0.002 * (awal - pos)
                if nilai > terbaik[0]:
                    terbaik = (nilai, awal, akhir)
        nilai, awal, akhir = terbaik
        if nilai < 0.45:
            sys.exit(f"Baris tidak ditemukan di rekaman: {baris}")
        hasil.append([kata[awal][1], kata[akhir - 1][2]])
        pos = akhir

    # Rapikan batas: mulai sedikit sebelum kata pertama, selesai sedikit sesudah kata terakhir, tanpa tumpang tindih
    for i, (m, s) in enumerate(hasil):
        sebelum = hasil[i - 1][1] if i else 0.0
        sesudah = hasil[i + 1][0] if i + 1 < len(hasil) else s + 1.0
        hasil[i] = [round(max(sebelum, m - 0.12), 3), round(min(sesudah, s + 0.25), 3)]
    print(json.dumps(hasil))


main()
