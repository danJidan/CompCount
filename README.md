# ElectroCount

Alat bantu untuk menghitung jumlah komponen elektronik dari foto dengan cara menandai titik pada setiap komponen (1 titik = 1 komponen).

## Cara Menjalankan di Komputer

Pastikan **Node.js** sudah terpasang (versi 18 atau lebih baru).

1. Clone repository:
   ```bash
   git clone https://github.com/danJidan/CompCount.git
   cd CompCount
   ```
2. Masuk ke folder `frontend` dan install dependency:
   ```bash
   cd frontend
   npm install
   ```
3. Jalankan aplikasi:
   ```bash
   npm run dev
   ```
4. Buka alamat yang muncul di terminal (biasanya `http://localhost:5173`) di browser.

## Hitung Cepat (Tanpa Simpan)

1. Buka menu **Hitung Cepat**.
2. Pilih foto komponen (JPG, PNG, atau WebP) atau seret langsung ke layar.
3. Klik setiap komponen yang terlihat pada foto untuk memberi titik.
4. Total hitungan tampil otomatis di panel kanan.
5. Jika perlu, klik **Export CSV** untuk mengunduh hasilnya.

Hasil di mode ini hanya sementara. Saat tab ditutup, di-refresh, atau foto diganti, hitungan akan kembali ke nol.

## Simpan Project & Lihat Laporan

1. Buka menu **Komponen**, lalu tambahkan jenis komponen yang akan dihitung (contoh: Resistor 10k, Kapasitor 100nF, LED).
2. Buka menu **Projects**, buat project baru, lalu buka project tersebut.
3. Pilih jenis komponen dan unggah foto komponen.
4. Klik **Hitung Dot**, lalu tandai setiap komponen. Titik otomatis tersimpan di browser Anda.
5. Setelah selesai, klik **Review & Finalisasi**, periksa posisi titik, centang konfirmasi, lalu klik **Konfirmasi Finalisasi**.
6. Jika ternyata ada yang perlu diperbaiki, klik **Reopen untuk Revisi** dan isi alasannya.
7. Buka menu **Laporan** untuk melihat rekap total dari semua foto yang sudah difinalisasi. Anda bisa mencari, menyaring status, atau langsung mencetak halaman dari tombol **Cetak Halaman**.

## Pintasan Keyboard

- **Klik kiri**: tambah titik
- **Seret titik**: geser posisi titik
- **Space + seret**: geser area foto
- **Scroll mouse / `+` / `-`**: zoom in dan zoom out
- **`0`**: sesuaikan ukuran foto ke layar
- **`Ctrl + Z`**: undo
- **`Ctrl + Y`** atau **`Ctrl + Shift + Z`**: redo
- **`Delete`** / **`Backspace`**: hapus titik yang dipilih
- **`Ctrl + S`**: simpan progres sekarang (di dalam Project)

## Catatan Data

Semua foto dan hasil hitungan disimpan di browser perangkat Anda (tidak dikirim ke server). Data tetap ada saat browser ditutup atau perangkat di-restart, tetapi akan hilang jika Anda menghapus data situs/cache browser, memakai mode penyamaran (Incognito), atau membuka dari browser/perangkat lain.
