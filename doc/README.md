# 📚 Dokumentasi Sistem Warungku

Folder ini berisi dokumentasi teknis dan fungsional lengkap sistem **Warungku** (Sistem Manajemen Warung Sembako, Kasir POS, dan Buku Kasbon Warga Digital).

Tersedia dalam dua format:
1. **[DOKUMENTASI_FITUR.md](file:///home/louiscalvin/Projects/github/warungku/doc/DOKUMENTASI_FITUR.md)**: Dokumentasi Markdown lengkap yang dapat dibaca langsung di GitHub, IDE, atau web browser.
2. **Master LaTeX (`main.tex` & `chapters/`)**: Master dokumen terstruktur yang siap dikompilasi menjadi buku panduan berformat PDF resmi (via TeX Live atau Overleaf).

---

## 🗂️ Struktur Berkas Dokumentasi

```text
doc/
├── DOKUMENTASI_FITUR.md           # Dokumentasi lengkap semua fitur (Markdown)
├── Makefile                       # Otomatisasi build LaTeX ke PDF
├── README.md                      # Indeks dokumentasi & petunjuk kompilasi
├── main.tex                       # Master berkas LaTeX utama
└── chapters/                      # Bab-bab dokumentasi modular (LaTeX)
    ├── 01_pendahuluan.tex         # Latar belakang, tujuan, dan tumpukan teknologi
    ├── 02_arsitektur_sistem.tex   # Arsitektur sistem, IPC Tauri, & multi-project Supabase
    ├── 03_basis_data.tex          # Kamus data lengkap tabel warungku.*, trigger, & RLS
    ├── 04_modul_aplikasi.tex      # Alur fungsional seluruh modul aplikasi
    ├── 05_integrasi_hardware.tex  # Bluetooth thermal printer (ESC/POS) & scanner barcode
    └── 06_instalasi_dan_panduan.tex # Panduan setup, migrasi DB, build, & troubleshooting
```

---

## 🚀 Ringkasan Modul & Fitur yang Didokumentasikan

1. **Otentikasi & Manajemen Pengguna**:
   - Role-Based Access Control: Pemilik (*Owner*) dan Karyawan Kasir (*Staff*).
   - Verifikasi OTP 6 digit dan proteksi pergantian shift.
2. **Manajemen Multi-Toko (Maksimal 3 Cabang)**:
   - Pengelolaan hingga 3 cabang toko per pemilik.
   - Isolasi data inventaris, kasir, kasbon, dan staf berdasarkan `toko_id`.
   - Pergantian toko aktif instan tanpa logout.
3. **Manajemen Staf Kasir & Shift Kerja**:
   - Penugasan staf ke cabang toko tertentu dan shift kerja (Pagi, Siang, Malam).
   - Kontrol status staf (aktif/nonaktif).
4. **Inventaris Sembako & Manajemen Produk**:
   - Katalog sembako, SKU otomatis, dan nomor barcode fisik.
   - Perhitungan margin keuntungan otomatis (nominal Rp dan persentase %).
   - Peringatan stok kritis (*Red-Line Stock Warning* $\le 5$ unit atau $\le \text{minSafeStock}$).
5. **Kasir Pintar (Point of Sale / POS)**:
   - Grid katalog cepat, chip kuantitas instan (+1, +5, dsb.).
   - Scan barcode kamera ponsel & USB barcode scanner HID.
   - 3 Metode pembayaran: Tunai (hitung kembalian), QRIS, dan Kasbon Warga.
   - Cetak struk printer Bluetooth thermal ESC/POS 58mm/80mm & struk digital WhatsApp.
6. **Buku Kasbon Warga (Digital Debt Book)**:
   - Kuadran status aging piutang: Aman (>3 hari), Mendekati (1-2 hari), Lewat (jatuh tempo terlampaui), Lunas.
   - Pencatatan kasbon baru dengan uang muka (DP) dan tempo cepat.
   - Pembayaran cicilan fleksibel & riwayat pembayaran bertahap.
   - Generator pesan penagihan WhatsApp 3 gaya bahasa (Ramah, Wajar, Tegas).
7. **Laporan & Statistik Toko**:
   - Filter periode: Hari Ini, 7 Hari Terakhir, 30 Hari Terakhir.
   - Total Omzet, Estimasi Laba Kotor, dan Total Piutang Aktif.
   - Rasio Kas Sehat (*Health Banner* likuiditas toko).
   - 5 Produk Terlaris dan ekspor data laporan ke format CSV.
8. **Riwayat & Audit Log Aktivitas Staf**:
   - Pencatatan otomatis setiap aksi penjualan, kasbon, pembayaran cicilan, dan stok barang.
   - Metadata lengkap (waktu, operator/kasir, aksi, nilai keuangan).
   - Penyaringan berdasarkan staf dan tanggal.
9. **Sistem Multi-Bahasa (i18n)**:
   - Dukungan 6 bahasa: Indonesia (`id`), English (`en`), Jawa (`jw`), Sunda (`su`), Arab (`ar` - format RTL), dan Mandarin (`zh-CN`).
   - Kamus dinamis cepat dan penyimpanan preferensi persisten di `localStorage`.
10. **Integrasi Hardware**:
    - Bluetooth Thermal Printer ESC/POS (58mm/80mm) dan scanner barcode.

---

## 🖨️ Cara Kompilasi LaTeX Menjadi PDF

Jika Anda ingin menghasilkan dokumen PDF resmi dari berkas LaTeX:

### Cara 1: Menggunakan Overleaf (Online)
1. Kompres seluruh folder `doc/` menjadi berkas zip (`doc.zip`).
2. Buka [Overleaf](https://www.overleaf.com), pilih **New Project** > **Upload Project**.
3. Unggah `doc.zip`.
4. Tekan tombol **Recompile** di Overleaf untuk mengunduh PDF.

### Cara 2: Menggunakan Terminal Linux (Makefile / TeX Live)
```bash
cd doc
make          # Kompilasi main.tex menjadi main.pdf (otomatis 2 pass / latexmk)
make clean    # Hapus file sementara (.aux, .log, .toc, dll.)
make help     # Lihat semua target yang tersedia
```
Berkas `main.pdf` akan langsung tercipta di dalam folder `doc/`.

### Cara 3: Menggunakan Visual Studio Code
1. Pasang ekstensi **LaTeX Workshop** di VS Code.
2. Buka berkas `doc/main.tex`.
3. Tekan `Ctrl + Alt + B` untuk mengompilasi.
4. Tekan `Ctrl + Alt + V` untuk pratinjau PDF interaktif.
