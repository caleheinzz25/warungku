-- ====================================================================
-- WARUNGKU CLEANUP & RESET SCRIPT (MULTI-PROJECT SAFE)
-- WARNING: Running this script will ONLY drop objects in schema 'warungku'
-- Project lain di database Supabase yang sama TIDAK akan terpengaruh!
-- ====================================================================

-- Drop all tables, triggers, and types in schema warungku
DROP TABLE IF EXISTS warungku.kasbon_cicilan CASCADE;
DROP TABLE IF EXISTS warungku.kasbon_transaksi CASCADE;
DROP TABLE IF EXISTS warungku.detail_transaksi CASCADE;
DROP TABLE IF EXISTS warungku.transaksi CASCADE;
DROP TABLE IF EXISTS warungku.pelanggan CASCADE;
DROP TABLE IF EXISTS warungku.barcode CASCADE;
DROP TABLE IF EXISTS warungku.barang CASCADE;
DROP TABLE IF EXISTS warungku.users CASCADE;
DROP TABLE IF EXISTS warungku.toko CASCADE;
DROP TABLE IF EXISTS warungku.keep_alive CASCADE;

-- Drop custom types
DROP TYPE IF EXISTS warungku.user_role CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS warungku.void_transaction(UUID, TEXT, TEXT) CASCADE;
DROP FUNCTION IF EXISTS warungku.deduct_stock_on_insert() CASCADE;
DROP FUNCTION IF EXISTS warungku.update_modified_column() CASCADE;

-- Optionally drop the schema itself
-- DROP SCHEMA IF EXISTS warungku CASCADE;

DO $$
BEGIN
    RAISE NOTICE 'Warungku schema cleanup complete. Schema warungku telah dibersihkan tanpa mengganggu project lain di Supabase.';
END $$;
