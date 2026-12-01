-- ====================================================================
-- WARUNGKU TRUNCATE / WIPE ALL DUMMY DATA SCRIPT
-- Schema: warungku.*
-- Jalankan di SQL Editor Supabase untuk MENGHAPUS SEMUA DATA DUMMY
-- Skema tabel, trigger, indeks, dan hak akses RLS TETAP UTUH!
-- ====================================================================

TRUNCATE TABLE 
    warungku.kasbon_cicilan,
    warungku.kasbon_transaksi,
    warungku.detail_transaksi,
    warungku.transaksi,
    warungku.pelanggan,
    warungku.barcode,
    warungku.barang,
    warungku.users,
    warungku.toko
RESTART IDENTITY CASCADE;

-- Catatan konfirmasi
DO $$
BEGIN
    RAISE NOTICE 'Seluruh data dummy di schema warungku.* berhasil dihapus bersih. Database siap digunakan dari awal!';
END $$;
