# 📖 Dokumentasi Lengkap Fitur Aplikasi Warungku

> **Warungku** adalah sistem manajemen warung sembako, kasir Point of Sale (POS), dan buku kasbon warga digital yang dirancang khusus untuk kenyamanan operasional warung ritel di Indonesia. Aplikasi ini menggabungkan kecepatan transaksi kasir, pencatatan utang piutang tetangga yang humanis, manajemen stok otomatis, hingga pemantauan keuangan multi-toko berbasis web dan desktop (Tauri).

---

## 📑 Daftar Isi

1. [Ringkasan Arsitektur & Teknologi](#1-ringkasan-arsitektur--teknologi)
2. [Otentikasi, Akun & Manajemen Multi-Toko](#2-otentikasi-akun--manajemen-multi-toko)
3. [Manajemen Staf Kasir & Shift Kerja](#3-manajemen-staf-kasir--shift-kerja)
4. [Katalog Produk & Inventaris Sembako](#4-katalog-produk--inventaris-sembako)
5. [Kasir Pintar (Point of Sale / POS)](#5-kasir-pintar-point-of-sale--pos)
6. [Buku Kasbon Warga (Digital Debt Book)](#6-buku-kasbon-warga-digital-debt-book)
7. [Laporan Finansial & Statistik Toko](#7-laporan-finansial--statistik-toko)
8. [Riwayat & Audit Log Aktivitas Staf](#8-riwayat--audit-log-aktivitas-staf)
9. [Sistem Multi-Bahasa (i18n) & Tata Letak RTL](#9-sistem-multi-bahasa-i18n--tata-letak-rtl)
10. [Integrasi Perangkat Keras (Hardware)](#10-integrasi-perangkat-keras-hardware)
11. [Panduan Operasional Harian Warung](#11-panduan-operasional-harian-warung)

---

## 1. Ringkasan Arsitektur & Teknologi

Warungku dirancang dengan pendekatan *local-first*, responsif, dan ultra-ringan:

- **Frontend Core**: [SolidJS](https://www.solidjs.com/) dengan fine-grained reactivity tanpa overhead Virtual DOM.
- **Bahasa & Type Safety**: TypeScript dengan validasi tipe ketat.
- **Styling UI**: Tailwind CSS dengan tema ramah mata (*Warung Hijau & Kuning Sembako*), responsif pada ponsel pintar, tablet, maupun layar PC kasir.
- **Desktop Runtime**: [Tauri](https://tauri.app/) (Rust) yang menghasilkan ukuran berkas binary kecil (<15MB) dan pemakaian RAM minimal (<50MB).
- **Backend & Database**: [Supabase](https://supabase.com/) (PostgreSQL) dengan schema khusus namespace `warungku.*` yang mendukung isolasi multi-project dalam 1 database instance.
- **Hardware Protocol**: ESC/POS byte-commands untuk Bluetooth Thermal Printer 58mm/80mm, serta Web Camera / USB Barcode Scanner.

```mermaid
graph TD
    Client[SolidJS UI Client]
    Tauri[Rust Tauri Runtime]
    Supabase[(Supabase DB - Schema warungku.*)]
    Hardware[Bluetooth Printer & Barcode Scanner]

    Client -->|IPC Bridge| Tauri
    Client -->|REST / PostgREST| Supabase
    Tauri -->|Direct IO / Serial / BT| Hardware
    Client -->|Web Bluetooth| Hardware
```

---

## 2. Otentikasi, Akun & Manajemen Multi-Toko

### 2.1 Peran Pengguna (Role-Based Access Control)
Sistem membedakan dua peran pengguna utama (`UserRole = "pemilik" | "staff"`):
1. **Pemilik Warung (`pemilik`)**:
   - Memiliki kendali penuh atas toko dan cabang.
   - Dapat menambah cabang toko baru (maksimal 3 cabang).
   - Mengelola akun staf kasir dan shift kerja.
   - Mengakses seluruh statistik laba kotor, omzet riil, dan audit log staf.
2. **Staff Kasir (`staff`)**:
   - Ditugaskan oleh pemilik ke cabang toko tertentu dan shift kerja tertentu.
   - Memiliki akses operasional ke transaksi kasir POS, pencatatan kasbon, pembayaran cicilan, dan pengecekan katalog produk.
   - Terkunci dari menu pembuatan toko, penghapusan data toko, atau penambahan staf lain, serta dibatasi pada halaman statistik/audit tertentu.

### 2.2 Fitur Multi-Toko (Maksimal 3 Cabang)
- Setiap pemilik warung dapat mengelola **hingga 3 cabang warung**.
- Setiap cabang memiliki inventaris produk, keranjang transaksi, buku kasbon pelanggan, dan riwayat aktivitas yang terisolasi berdasarkan `toko_id`.
- Pemilik dapat berpindah cabang aktif (*switch store*) langsung dari menu profil tanpa harus keluar akun (*logout*).
- Indikator toko aktif dan shift kasir selalu ditampilkan pada header aplikasi (*TopBar*).

### 2.3 Verifikasi Keamanan & OTP
- Pendaftaran akun baru dan pemulihan akun dilengkapi dengan verifikasi OTP 6 digit.
- Akun kasir staf memiliki password/PIN cepat untuk proses pergantian shift yang aman.

---

## 3. Manajemen Staf Kasir & Shift Kerja

Halaman kelola staf kasir dapat diakses oleh pemilik melalui menu **Profil > Kelola Staff & Kasir** (`StaffManagementPage.tsx`).

### 3.1 Informasi Staf
Saat mendaftarkan staf kasir baru, pemilik warung menginput:
- **Nama Lengkap Kasir**
- **Username / ID Login**
- **Nomor Telepon / WhatsApp**
- **Cabang Toko Penugasan**
- **Shift Kerja**:
  - `Pagi`
  - `Siang`
  - `Malam`
  - `Full Time` (default pemilik)
- **Password / PIN Akses Kasir**

### 3.2 Kontrol Status Staf
- Pemilik dapat mengaktifkan atau menonaktifkan status staf kasir sewaktu-waktu.
- Staf yang dinonaktifkan tidak akan bisa melakukan login atau memproses transaksi baru.

---

## 4. Katalog Produk & Inventaris Sembako

Halaman produk (`ProdukPage.tsx`) mengelola seluruh data barang sembako di warung:

### 4.1 Atribut Data Produk
| Atribut | Keterangan |
| :--- | :--- |
| **Nama Produk** | Nama barang dagangan (misal: *Beras Pandan Wangi 5kg*, *Minyak Goreng 1L*). |
| **Kategori** | Kategori inventaris (`beras`, `dapur`, `mie`, `gas`) dan filter cepat kasir (`pokok`, `minuman`, `dapur`). |
| **SKU / Barcode** | Kode SKU unik toko dan nomor barcode fisik untuk scan cepat. |
| **Harga Modal (Beli)** | Harga kulakan barang per unit. |
| **Harga Jual** | Harga eceran kepada konsumen warung. |
| **Margin Keuntungan** | Selisih `Harga Jual - Harga Modal` (nominal Rp dan persentase %). |
| **Stok Saat Ini** | Jumlah stok fisik yang tersedia di rak/gudang. |
| **Batas Minimum Aman** | Nilai `minSafeStock` sebagai penanda peringatan restok. |

### 4.2 Peringatan Stok Kritis (Red-Line Stock Warning)
- Jika stok produk berada pada angka **$\le 5$ unit** atau **$\le \text{minSafeStock}$**, sistem secara otomatis memberikan lencana peringatan merah mencolok (*Red-Line Stock Warning*).
- Banner peringatan stok kritis juga muncul di halaman **Beranda** dan **Statistik Toko**, memungkinkan pemilik langsung melihat daftar produk yang harus segera dikulak.

### 4.3 Alur Tambah & Edit Produk
1. Buka tab **Produk**, tekan tombol **+ Tambah Produk Baru**.
2. Masukkan nama barang, pilih kategori, isi stok awal, harga beli, dan harga jual.
3. Masukkan barcode manual atau tekan ikon kamera scanner untuk memindai kemasan barang.
4. Sistem secara otomatis menghitung estimasi keuntungan bersih per unit.
5. Simpan produk. Perubahan stok atau harga dicatat otomatis ke dalam **Audit Log Aktivitas**.

---

## 5. Kasir Pintar (Point of Sale / POS)

Halaman kasir (`KasirPage.tsx`) dirancang untuk memproses transaksi belanja harian dengan sangat cepat tanpa friksi.

### 5.1 Fitur Kasir
- **Grid Katalog Cepat**: Menampilkan kartu barang dengan foto/ikon, nama, harga, dan sisa stok.
- **Chip Kuantitas Cepat**: Tombol pintas untuk menambah kuantitas secara langsung (misal: `+1`, `+5`, `+10`).
- **Pencarian & Pemindaian Barcode**:
  - Kolom pencarian teks real-time berdasarkan nama atau SKU.
  - Pemindaian barcode kamera melalui modul `BarcodeScannerModal`.
  - Kompatibel dengan Barcode Scanner USB / Bluetooth (mendukung input keyboard HID).
- **Barang Non-Katalog (Input Manual)**: Kasir dapat memasukkan nama item dan harga secara langsung ke keranjang tanpa harus mendaftarkannya terlebih dahulu ke inventaris.

### 5.2 Alur Pembayaran & 3 Metode Bayar
1. **Tunai (Cash)**:
   - Kasir mengetik nominal uang yang diberikan pembeli (tersedia tombol cepat uang pas: `Rp 10.000`, `Rp 20.000`, `Rp 50.000`, `Rp 100.000`).
   - Sistem secara otomatis menghitung selisih uang kembalian.
2. **QRIS**:
   - Nominal uang diterima langsung disamakan dengan total tagihan belanja tanpa kembalian.
3. **Kasbon (Utang Belanja)**:
   - Jika pembeli merupakan warga langganan yang ingin berutang, kasir memilih opsi **Kasbon**.
   - Pilih nama pelanggan dari daftar warga terdaftar.
   - Jika pembeli membayar sebagian uang muka (DP), masukkan nominal tunai yang diserahkan. Selisih tagihan otomatis dibukukan ke dalam saldo kasbon aktif pelanggan.

### 5.3 Struk Transaksi
- **Cetak Struk ESC/POS**: Cetak langsung ke thermal printer Bluetooth 58mm atau 80mm.
- **Struk Digital WhatsApp**: Kirim rincian nota belanja lengkap beserta nama barang, jumlah, total belanja, dan sisa kembalian/kasbon langsung ke nomor WhatsApp pembeli.

---

## 6. Buku Kasbon Warga (Digital Debt Book)

Halaman Buku Kasbon (`BukuKasbonPage.tsx` dan `DetailKasbonPelangganPage.tsx`) menggantikan buku tulis kasbon fisik menjadi buku digital yang rapi, akurat, dan transparan.

### 6.1 Kuadran Status Waktu (Aging Receivables)
Setiap akun kasbon warga dikelompokkan ke dalam 4 kuadran status waktu:

| Status | Indikator Warna | Kriteria Waktu |
| :--- | :--- | :--- |
| **Aman** | Hijau / Netral | Batas jatuh tempo masih lebih dari 3 hari ke depan. |
| **Mendekati** | Kuning / Amber | Batas jatuh tempo tersisa 1 hingga 2 hari lagi (atau besok). |
| **Lewat** | Merah (*Danger*) | Tanggal jatuh tempo sudah terlewati dan saldo belum lunas. |
| **Lunas** | Hijau Pudar | Saldo kasbon aktif telah bernilai Rp 0. |

### 6.2 Pencatatan Kasbon Baru di Luar Kasir
Pada halaman `CatatKasbonPage.tsx`, kasir dapat mencatat utang baru dengan fleksibilitas:
- Memilih nama warga atau menambahkan warga baru secara langsung.
- Memilih rincian sembako yang dibeli atau menuliskan catatan transaksi.
- Menentukan tanggal jatuh tempo cepat:
  - `3 Hari Lagi`
  - `1 Minggu Lagi`
  - `Pas Gajian (Tanggal 25)`
  - `Pilih Tanggal Kalender Sendiri`
- Menerima uang muka (DP) belanja.

### 6.3 Pembayaran Cicilan & Pelunasan
- Warga tidak harus melunasi kasbon sekaligus; sistem mendukung **pembayaran cicilan fleksibel**.
- Setiap cicilan mencatat tanggal pembayaran, nominal yang diserahkan, metode bayar (Tunai Warung / QRIS), serta nama staf kasir penerima.
- Saldo kasbon aktif berkurang secara otomatis hingga mencapai Rp 0 (lunas).

### 6.4 Generator Pesan Penagihan WhatsApp Santun
Untuk menjaga keharmonisan antar tetangga di lingkungan warung, tersedia generator pesan penagihan dengan 3 gaya bahasa:
1. **Gaya Ramah**:
   > *"Assalamu'alaikum / Halo Ibu Siti, semoga sehat selalu sekeluarga. Dari Warung Berkah mau menginfokan catatan kasbon belanja kemarin sebesar Rp 45.000 dengan jatuh tempo besok ya Bu. Hatur nuhun / terima kasih banyak 🙏"*
2. **Gaya Wajar**:
   > *"Halo Ibu Siti, berikut rincian kasbon belanja di Warung Berkah: Total Rp 45.000, Sudah Dicicil Rp 0, Sisa Kasbon Rp 45.000. Jatuh tempo: 29 Nov 2026. Terima kasih."*
3. **Gaya Tegas**:
   > *"Pemberitahuan Tagihan Warung Berkah: Yth. Ibu Siti, kasbon belanja Anda sebesar Rp 45.000 telah memasuki batas jatuh tempo. Mohon kesediaannya untuk melakukan pembayaran tunai di warung atau transfer ke Rekening BCA: 123456789. Terima kasih atas kerja samanya."*

---

## 7. Laporan Finansial & Statistik Toko

Halaman statistik (`StatistikPage.tsx`) menyajikan performa finansial warung secara real-time:

### 7.1 Filter Periode
- **Hari Ini**
- **7 Hari Terakhir**
- **30 Hari Terakhir / Bulan Ini**

### 7.2 Indikator Finansial Utama
- **Total Omzet**: Akumulasi nilai seluruh penjualan kasir pada rentang waktu yang dipilih.
- **Estimasi Laba Kotor**: Total omzet dikurangi total harga modal (beli) dari barang-barang yang terjual:
$$\text{Laba Kotor} = \sum (\text{Harga Jual} - \text{Harga Modal}) \times \text{Kuantitas}$$
- **Total Piutang Kasbon**: Total akumulasi uang warung yang saat ini masih tertahan di tangan pelanggan.
- **Kas Masuk Riil**: Total uang fisik dan QRIS yang benar-benar masuk ke laci kasir (penjualan tunai + QRIS + cicilan kasbon yang diterima).

### 7.3 Kesehatan Piutang & Rekomendasi Kulakan Cerdas
Pada komponen `StatistikHealthBanner.tsx`, sistem mengevaluasi status kesehatan piutang dan kebutuhan kulakan secara otomatis:
- **Kesehatan Piutang Kasbon**:
  - **Sangat Aman**: `totalPiutang === 0` (tidak ada piutang beredar).
  - **Aman**: `0 < totalPiutang <= Rp 5.000.000`.
  - **Perhatian**: `totalPiutang > Rp 5.000.000`.
- **Rekomendasi Kulakan Cerdas**: Memindai katalog `inventoryProducts` untuk mendeteksi barang dengan `stock <= minSafeStock` (batas default 5 unit) dan menampilkan banner peringatan untuk produk dengan sisa stok paling sedikit.

### 7.4 Produk Terlaris & Ekspor Data
- Menampilkan grafik **5 Produk Terlaris** berdasarkan volume penjualan.
- Fitur **Ekspor CSV**: Mengunduh seluruh rincian transaksi belanja dan data kasbon ke format `.csv` untuk pembukuan di Microsoft Excel atau Google Sheets.

---

## 8. Riwayat & Audit Log Aktivitas Staf

Halaman riwayat (`src/components/profile/HistoryPage.tsx`) menyediakan *audit trail* transparan untuk memantau operasional kasir:

### 8.1 Aksi yang Dicatat Otomatis
1. `POS Sale`: Transaksi belanja di kasir (nomor invoice, total belanja, metode bayar).
2. `Kasbon Created`: Pembukuan kasbon baru warga.
3. `Kasbon Payment`: Pembayaran angsuran atau pelunasan kasbon.
4. `Stock Update`: Penambahan stok kulakan atau penyesuaian stok fisik.
5. `Product Created / Updated`: Perubahan harga atau penambahan barang baru di katalog.

### 8.2 Struktur Data Audit Log (`ActivityItem`)
```typescript
type ActivityActionType =
  | "pos_sale"
  | "kasbon_baru"
  | "kasbon_cicilan"
  | "stok_tambah"
  | "stok_update"
  | "staff_add"
  | "staff_reassign"
  | "toko_create"
  | "login";

interface ActivityItem {
  id: string;
  toko_id: string;
  toko_name?: string;
  user_id?: string;
  user_name: string;
  user_role: "pemilik" | "staff" | "admin";
  user_shift?: string;
  action_type: ActivityActionType;
  title: string;
  description: string;
  amount?: number;
  ref_id?: string;
  metadata?: Record<string, any>;
  created_at: string; // ISO 8601
}
```

### 8.3 Fitur Penyaringan (Filtering)
- Filter berdasarkan staf pelaksana (misal: hanya aktivitas kasir *Budi*).
- Filter berdasarkan jenis aksi (penjualan, kasbon, atau stok).
- Membantu pemilik warung merekonsiliasi uang fisik di laci kasir saat pergantian shift.

---

## 9. Sistem Multi-Bahasa (i18n) & Tata Letak RTL

Warungku mendukung 6 pilihan bahasa (`src/i18n/index.ts`):

| Kode | Bahasa | Nama Asli | Keterangan |
| :---: | :--- | :--- | :--- |
| `id` | Bahasa Indonesia | Bahasa Indonesia | Bahasa default aplikasi. |
| `en` | English | English | Bahasa pengantar internasional. |
| `jw` | Bahasa Jawa | Basa Jawa | Dialek lokal Jawa (*Ngoko/Madya*). |
| `su` | Bahasa Sunda | Basa Sunda | Dialek lokal Sunda (*Loma/Lemes*). |
| `ar` | Bahasa Arab | العربية | Dilengkapi format arah teks kanan-ke-kiri (**RTL**). |
| `zh-CN`| Mandarin Sederhana | 简体中文 | Bahasa Mandarin sederhana. |

### 9.1 Mekanisme Penerjemahan
- Menggunakan kamus dinamis reaktif SolidJS yang menerjemahkan seluruh teks antarmuka secara instan tanpa perlu reload halaman atau request server.
- Terjemahan mencakup: Menu navigasi, tombol kasir, status kasbon, instruksi cetak struk, hingga judul formulir.
- Kompatibel dengan fitur terjemahan otomatis Google Chrome Translate tanpa konflik DOM (*no hydrate mismatch*).
- Preferensi bahasa disimpan di `localStorage` dan dimuat otomatis setiap kali aplikasi dijalankan.

---

## 10. Integrasi Perangkat Keras (Hardware)

### 10.1 Printer Thermal Bluetooth (ESC/POS)
- Mendukung printer thermal portabel 58mm dan 80mm yang umum digunakan di Indonesia (misal: Panda, VSC, Iware, Eppos, Zywell).
- Menggunakan perintah biner ESC/POS standar:
  - Inisialisasi: `ESC @` (`0x1B 0x40`)
  - Format Teks Rata Tengah / Kiri: `ESC a n`
  - Tebal / Bold: `ESC E n`
  - Potong Kertas / Feed: `ESC d n` / `GS V n`
- Mendukung koneksi Web Bluetooth API untuk browser Android/Chrome dan koneksi Serial/Bluetooth native via Tauri di Windows/Linux.

### 10.2 Pemindai Barcode (Barcode Scanner)
- **Kamera Ponsel / Tablet**: Menggunakan stream webcam dengan pustaka pemindai barcode HTML5 untuk membaca kode batang kemasan produk secara cepat.
- **Scanner USB / Bluetooth Eksternal**: Beroperasi dalam mode HID (Keyboard Emulation) yang menangkap input scan dan mengirimkan sinyal `Enter` untuk memasukkan barang otomatis ke keranjang belanja.

---

## 11. Panduan Operasional Harian Warung

```mermaid
flowchart LR
    Open[1. Buka Kasir & Cek Shift] --> POS[2. Transaksi Kasir POS]
    POS --> Kasbon[3. Catat / Tagih Kasbon]
    Kasbon --> Stock[4. Cek Peringatan Stok Menipis]
    Stock --> Close[5. Tutup Kasir & Rekonsiliasi Omzet]
```

1. **Buka Toko**:
   - Masuk ke aplikasi, pastikan cabang toko aktif dan shift kasir yang bertugas sudah sesuai.
   - Periksa ketersediaan kertas pada printer Bluetooth.
2. **Operasional Transaksi**:
   - Scan barcode atau cari barang di katalog kasir.
   - Terima pembayaran tunai atau QRIS. Cetak struk belanja jika pembeli meminta.
   - Jika ada pembeli yang berutang sembako, masukkan ke dalam Buku Kasbon.
3. **Pencatatan Cicilan Kasbon**:
   - Saat tetangga datang mencicil kasbon, buka tab **Kasbon**, pilih nama pelanggan, masukkan nominal angsuran, dan cetak/kirim bukti pembayaran via WhatsApp.
4. **Pengecekan Stok**:
   - Periksa banner **Peringatan Stok Menipis**. Catat barang bertanda merah ($\le 5$ unit) untuk dibeli saat jadwal kulakan grosir.
5. **Tutup Kasir & Tutup Buku Harian**:
   - Buka tab **Statistik**, pilih filter **Hari Ini**.
   - Cocokkan jumlah uang fisik di laci kasir dengan angka **Kas Masuk Riil** pada aplikasi.
   - Periksa riwayat aktivitas kasir untuk memastikan tidak ada selisih transaksi yang tidak tercatat.

---

*Dokumentasi ini disusun untuk memfasilitasi penggunaan operasional, panduan pengguna baru, serta referensi pengembangan teknis sistem Warungku.*
