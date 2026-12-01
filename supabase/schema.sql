-- ====================================================================
-- WARUNGKU COMPLETE MULTI-PROJECT DATABASE SCHEMA & INITIAL SEED
-- Target Database: PostgreSQL 15+ (Supabase Multi-Project Architecture)
-- Namespace Schema: warungku.* (e.g. warungku.toko, warungku.barang, warungku.pelanggan)
-- Cocok untuk 1 instance Supabase yang dipakai bersama oleh banyak project!
-- ====================================================================

-- 1. CREATE DEDICATED SCHEMA FOR WARUNGKU PROJECT
CREATE SCHEMA IF NOT EXISTS warungku;

-- 2. DROP EXISTING OBJECTS WITHIN WARUNGKU SCHEMA
DROP TABLE IF EXISTS warungku.kasbon_cicilan CASCADE;
DROP TABLE IF EXISTS warungku.kasbon_transaksi CASCADE;
DROP TABLE IF EXISTS warungku.detail_transaksi CASCADE;
DROP TABLE IF EXISTS warungku.transaksi CASCADE;
DROP TABLE IF EXISTS warungku.pelanggan CASCADE;
DROP TABLE IF EXISTS warungku.keep_alive CASCADE;
DROP TABLE IF EXISTS warungku.barcode CASCADE;
DROP TABLE IF EXISTS warungku.barang CASCADE;
DROP TABLE IF EXISTS warungku.users CASCADE;
DROP TABLE IF EXISTS warungku.toko CASCADE;
DROP TYPE IF EXISTS warungku.user_role CASCADE;
DROP FUNCTION IF EXISTS warungku.update_modified_column() CASCADE;
DROP FUNCTION IF EXISTS warungku.deduct_stock_on_insert() CASCADE;
DROP FUNCTION IF EXISTS warungku.void_transaction(UUID, TEXT, TEXT) CASCADE;

-- 3. CREATE CUSTOM ENUM TYPE FOR USER ROLES
CREATE TYPE warungku.user_role AS ENUM ('admin', 'pemilik', 'staff');

-- 4. AUTOMATIC MODIFICATION TIMESTAMP TRIGGER FUNCTION
CREATE OR REPLACE FUNCTION warungku.update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 5. CREATE TOKO TABLE (warungku.toko)
CREATE TABLE warungku.toko (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT,
    phone TEXT,
    pemilik_id UUID, -- Will reference warungku.users(id)
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE warungku.toko IS 'Tabel data toko/warung Warungku (multi-project namespace).';

CREATE TRIGGER update_toko_modtime
    BEFORE UPDATE ON warungku.toko
    FOR EACH ROW
    EXECUTE FUNCTION warungku.update_modified_column();

-- Trigger untuk membatasi maksimal 3 toko per pemilik (kecuali admin) di level database
CREATE OR REPLACE FUNCTION warungku.enforce_max_stores_per_owner()
RETURNS TRIGGER AS $$
DECLARE
    store_count INTEGER;
    owner_role warungku.user_role;
BEGIN
    IF NEW.pemilik_id IS NOT NULL THEN
        SELECT role INTO owner_role FROM warungku.users WHERE id = NEW.pemilik_id;
        IF owner_role = 'admin' THEN
            RETURN NEW;
        END IF;

        SELECT COUNT(*) INTO store_count
        FROM warungku.toko
        WHERE pemilik_id = NEW.pemilik_id
          AND id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid);

        IF store_count >= 3 THEN
            RAISE EXCEPTION 'Batas maksimal toko tercapai (3 toko). Setiap akun pemilik dibatasi maksimal 3 toko.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_check_max_stores
    BEFORE INSERT OR UPDATE OF pemilik_id ON warungku.toko
    FOR EACH ROW
    EXECUTE FUNCTION warungku.enforce_max_stores_per_owner();

-- 6. CREATE USERS TABLE (warungku.users)
CREATE TABLE warungku.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role warungku.user_role NOT NULL DEFAULT 'staff',
    fullname TEXT NOT NULL,
    email TEXT,
    language TEXT DEFAULT 'id',
    toko_id UUID REFERENCES warungku.toko(id) ON DELETE SET NULL,
    phone TEXT,
    shift TEXT CHECK (shift IN ('Pagi', 'Siang', 'Malam', 'Full Time')),
    status TEXT NOT NULL DEFAULT 'Offline' CHECK (status IN ('Aktif', 'Offline')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE warungku.users IS 'Tabel data staf/kasir/pemilik Warungku.';

CREATE TRIGGER update_users_modtime
    BEFORE UPDATE ON warungku.users
    FOR EACH ROW
    EXECUTE FUNCTION warungku.update_modified_column();

-- Add foreign key reference from warungku.toko.pemilik_id to warungku.users.id
ALTER TABLE warungku.toko 
    ADD CONSTRAINT fk_toko_pemilik 
    FOREIGN KEY (pemilik_id) REFERENCES warungku.users(id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;

-- 7. CREATE BARANG TABLE (warungku.barang)
CREATE TABLE warungku.barang (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Bahan Pokok',
    toko_id UUID NOT NULL REFERENCES warungku.toko(id) ON DELETE CASCADE,
    harga_beli NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (harga_beli >= 0),
    harga_jual NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (harga_jual >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    min_stock INTEGER NOT NULL DEFAULT 5 CHECK (min_stock >= 0),
    unit TEXT NOT NULL DEFAULT 'pcs',
    barcode TEXT,
    visual_type TEXT NOT NULL DEFAULT 'custom',
    step_size INTEGER NOT NULL DEFAULT 1 CHECK (step_size >= 1),
    supplier TEXT,
    categories TEXT[] DEFAULT '{}',
    image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (sku, toko_id)
);

COMMENT ON TABLE warungku.barang IS 'Tabel persediaan barang sembako Warungku.';

CREATE TRIGGER update_barang_modtime
    BEFORE UPDATE ON warungku.barang
    FOR EACH ROW
    EXECUTE FUNCTION warungku.update_modified_column();

-- 8. CREATE BARCODE TABLE (warungku.barcode)
CREATE TABLE warungku.barcode (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    barang_id UUID NOT NULL REFERENCES warungku.barang(id) ON DELETE CASCADE,
    barcode TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. CREATE PELANGGAN TABLE (warungku.pelanggan - Buku Kasbon)
CREATE TABLE warungku.pelanggan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    toko_id UUID NOT NULL REFERENCES warungku.toko(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    initials TEXT NOT NULL DEFAULT 'PL',
    phone TEXT,
    rt_blok TEXT,
    address_label TEXT,
    is_langganan BOOLEAN NOT NULL DEFAULT false,
    active_kasbon NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (active_kasbon >= 0),
    total_initial_kasbon NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_initial_kasbon >= 0),
    paid_cicilan NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (paid_cicilan >= 0),
    last_cicil_label TEXT,
    due_date TEXT,
    due_limit_date TEXT,
    due_status TEXT NOT NULL DEFAULT 'aman' CHECK (due_status IN ('lewat', 'mendekati', 'aman', 'lunas')),
    due_badge_text TEXT,
    due_badge_type TEXT DEFAULT 'neutral',
    border_accent TEXT DEFAULT 'emerald',
    tx_code TEXT,
    tx_created_date_time TEXT,
    tx_cashier_name TEXT,
    tx_date_label TEXT,
    tx_right_label TEXT,
    tx_right_color TEXT DEFAULT 'green',
    tx_icon_type TEXT DEFAULT 'bag',
    items_summary TEXT,
    amount_label TEXT DEFAULT 'Total Kasbon',
    amount_color TEXT DEFAULT 'dark',
    avatar_bg TEXT DEFAULT '#fed7aa',
    avatar_text TEXT DEFAULT '#9a3412',
    note TEXT,
    last_updated TEXT DEFAULT 'Baru saja',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE warungku.pelanggan IS 'Tabel data pelanggan buku kasbon & hutang Warungku.';

CREATE TRIGGER update_pelanggan_modtime
    BEFORE UPDATE ON warungku.pelanggan
    FOR EACH ROW
    EXECUTE FUNCTION warungku.update_modified_column();

-- 10. CREATE KASBON_TRANSAKSI TABLE (warungku.kasbon_transaksi)
CREATE TABLE warungku.kasbon_transaksi (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pelanggan_id UUID NOT NULL REFERENCES warungku.pelanggan(id) ON DELETE CASCADE,
    toko_id UUID NOT NULL REFERENCES warungku.toko(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    due_date TEXT NOT NULL,
    due_date_label TEXT,
    total_belanja NUMERIC(12,2) NOT NULL CHECK (total_belanja >= 0),
    dp_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (dp_amount >= 0),
    sisa_kasbon NUMERIC(12,2) NOT NULL CHECK (sisa_kasbon >= 0),
    note TEXT,
    send_wa BOOLEAN NOT NULL DEFAULT false,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. CREATE KASBON_CICILAN TABLE (warungku.kasbon_cicilan)
CREATE TABLE warungku.kasbon_cicilan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pelanggan_id UUID NOT NULL REFERENCES warungku.pelanggan(id) ON DELETE CASCADE,
    toko_id UUID NOT NULL REFERENCES warungku.toko(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'cicilan',
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    method_label TEXT NOT NULL,
    method_badge_type TEXT NOT NULL DEFAULT 'tunai',
    subtitle TEXT,
    date_time TEXT NOT NULL,
    right_meta TEXT,
    right_meta_danger BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. CREATE TRANSAKSI TABLE (warungku.transaksi - POS Kasir)
CREATE TABLE warungku.transaksi (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number TEXT NOT NULL,
    toko_id UUID NOT NULL REFERENCES warungku.toko(id) ON DELETE CASCADE,
    cashier_name TEXT NOT NULL DEFAULT 'Kasir',
    customer_name TEXT,
    customer_id UUID REFERENCES warungku.pelanggan(id) ON DELETE SET NULL,
    payment_method TEXT NOT NULL, -- 'tunai', 'qris', 'kasbon'
    total_price NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
    tax NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (tax >= 0),
    grand_total NUMERIC(12,2) NOT NULL CHECK (grand_total >= 0),
    cash_received NUMERIC(12,2) CHECK (cash_received >= 0),
    change_returned NUMERIC(12,2) CHECK (change_returned >= 0),
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'voided')),
    voided_at TIMESTAMPTZ,
    voided_by TEXT,
    void_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (invoice_number, toko_id)
);

-- 13. CREATE DETAIL_TRANSAKSI TABLE (warungku.detail_transaksi)
CREATE TABLE warungku.detail_transaksi (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL REFERENCES warungku.transaksi(id) ON DELETE CASCADE,
    product_id UUID REFERENCES warungku.barang(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    sku TEXT NOT NULL,
    price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    total NUMERIC(12,2) NOT NULL CHECK (total >= 0)
);

-- 14. DEDUCT STOCK TRIGGER ON INSERT
CREATE OR REPLACE FUNCTION warungku.deduct_stock_on_insert()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE warungku.barang
    SET stock = stock - NEW.quantity
    WHERE id = NEW.product_id;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_deduct_stock
    AFTER INSERT ON warungku.detail_transaksi
    FOR EACH ROW
    EXECUTE FUNCTION warungku.deduct_stock_on_insert();

-- 15. VOID TRANSACTION FUNCTION
CREATE OR REPLACE FUNCTION warungku.void_transaction(
  p_transaction_id UUID,
  p_voided_by TEXT,
  p_reason TEXT
) RETURNS JSONB
SECURITY DEFINER
AS $$
DECLARE
  v_detail RECORD;
  v_current_status TEXT;
BEGIN
  SELECT status INTO v_current_status FROM warungku.transaksi WHERE id = p_transaction_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Transaksi tidak ditemukan');
  END IF;
  IF v_current_status = 'voided' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Transaksi sudah di-void sebelumnya');
  END IF;

  FOR v_detail IN
    SELECT * FROM warungku.detail_transaksi WHERE transaction_id = p_transaction_id
  LOOP
    UPDATE warungku.barang
    SET stock = stock + v_detail.quantity
    WHERE id = v_detail.product_id;
  END LOOP;

  UPDATE warungku.transaksi
  SET status = 'voided',
      voided_at = now(),
      voided_by = p_voided_by,
      void_reason = p_reason
  WHERE id = p_transaction_id;

  RETURN jsonb_build_object('success', true, 'transaction_id', p_transaction_id);
END;
$$ LANGUAGE plpgsql;

-- 16. KEEP ALIVE TABLE (warungku.keep_alive)
CREATE TABLE warungku.keep_alive (
    id INT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    last_ping TIMESTAMPTZ NOT NULL DEFAULT now(),
    message TEXT NOT NULL DEFAULT 'Warungku Active'
);

INSERT INTO warungku.keep_alive (message) VALUES ('Warungku Keep Alive Active');

-- ==========================================
-- 17. PERFORMANCE INDEXES
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_warungku_toko_name ON warungku.toko(name);
CREATE INDEX IF NOT EXISTS idx_warungku_users_toko_id ON warungku.users(toko_id);
CREATE INDEX IF NOT EXISTS idx_warungku_users_username ON warungku.users(username);
CREATE INDEX IF NOT EXISTS idx_warungku_barang_sku ON warungku.barang(sku);
CREATE INDEX IF NOT EXISTS idx_warungku_barang_toko_id ON warungku.barang(toko_id);
CREATE INDEX IF NOT EXISTS idx_warungku_barang_category ON warungku.barang(category);
CREATE INDEX IF NOT EXISTS idx_warungku_barang_name ON warungku.barang(name);
CREATE INDEX IF NOT EXISTS idx_warungku_pelanggan_toko_id ON warungku.pelanggan(toko_id);
CREATE INDEX IF NOT EXISTS idx_warungku_pelanggan_name ON warungku.pelanggan(name);
CREATE INDEX IF NOT EXISTS idx_warungku_pelanggan_due_status ON warungku.pelanggan(due_status);
CREATE INDEX IF NOT EXISTS idx_warungku_kasbon_tx_pelanggan ON warungku.kasbon_transaksi(pelanggan_id);
CREATE INDEX IF NOT EXISTS idx_warungku_kasbon_cicil_pelanggan ON warungku.kasbon_cicilan(pelanggan_id);
CREATE INDEX IF NOT EXISTS idx_warungku_transaksi_toko_id ON warungku.transaksi(toko_id);
CREATE INDEX IF NOT EXISTS idx_warungku_transaksi_created_at ON warungku.transaksi(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_warungku_transaksi_invoice ON warungku.transaksi(invoice_number);
CREATE INDEX IF NOT EXISTS idx_warungku_detail_tx_id ON warungku.detail_transaksi(transaction_id);

-- ====================================================================
-- 18. PERMISSIONS & SUPABASE MULTI-PROJECT EXPOSURE
-- ====================================================================
-- Beri izin akses schema warungku kepada role Supabase (anon, authenticated, service_role)
GRANT USAGE ON SCHEMA warungku TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA warungku TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA warungku TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA warungku TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA warungku GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA warungku GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA warungku GRANT ALL ON ROUTINES TO anon, authenticated, service_role;

-- Expose schema 'warungku' di PostgREST Supabase agar dapat diakses via API
DO $$
BEGIN
    EXECUTE 'ALTER ROLE authenticator SET pgrst.db_schemas TO ''public, warungku''';
EXCEPTION WHEN OTHERS THEN
    NULL;
END $$;

NOTIFY pgrst, 'reload config';

-- ==========================================
-- 19. ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================
ALTER TABLE warungku.toko ENABLE ROW LEVEL SECURITY;
ALTER TABLE warungku.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE warungku.barang ENABLE ROW LEVEL SECURITY;
ALTER TABLE warungku.barcode ENABLE ROW LEVEL SECURITY;
ALTER TABLE warungku.pelanggan ENABLE ROW LEVEL SECURITY;
ALTER TABLE warungku.kasbon_transaksi ENABLE ROW LEVEL SECURITY;
ALTER TABLE warungku.kasbon_cicilan ENABLE ROW LEVEL SECURITY;
ALTER TABLE warungku.transaksi ENABLE ROW LEVEL SECURITY;
ALTER TABLE warungku.detail_transaksi ENABLE ROW LEVEL SECURITY;
ALTER TABLE warungku.keep_alive ENABLE ROW LEVEL SECURITY;

-- 19a. TOKO POLICIES
CREATE POLICY "Enable read access for all" ON warungku.toko FOR SELECT USING (true);
CREATE POLICY "Enable manage toko for pemilik or admin" ON warungku.toko FOR ALL USING (
    (auth.jwt() ->> 'user_role' = 'pemilik' AND (pemilik_id IS NULL OR pemilik_id::text = auth.jwt() ->> 'sub')) OR
    (auth.jwt() ->> 'user_role' = 'admin')
);

-- 19b. USERS POLICIES
CREATE POLICY "Enable read access for users" ON warungku.users FOR SELECT USING (true);
CREATE POLICY "Enable modify for admin, pemilik, or self" ON warungku.users FOR ALL USING (
    (auth.jwt() ->> 'user_role' IN ('admin', 'pemilik')) OR
    (auth.jwt() ->> 'sub' = id::text)
);

-- 19c. BARANG POLICIES
CREATE POLICY "Enable select access for barang" ON warungku.barang FOR SELECT USING (true);
CREATE POLICY "Enable stock updates for staff" ON warungku.barang FOR UPDATE USING (true);
CREATE POLICY "Enable full edit barang for admin and pemilik" ON warungku.barang FOR ALL USING (
    auth.jwt() ->> 'user_role' IN ('admin', 'pemilik', 'staff')
);

-- 19d. PELANGGAN (KASBON) POLICIES
CREATE POLICY "Enable select for pelanggan" ON warungku.pelanggan FOR SELECT USING (true);
CREATE POLICY "Enable modify pelanggan for all roles" ON warungku.pelanggan FOR ALL USING (true);

-- 19e. KASBON TRANSAKSI & CICILAN POLICIES
CREATE POLICY "Enable all for kasbon_transaksi" ON warungku.kasbon_transaksi FOR ALL USING (true);
CREATE POLICY "Enable all for kasbon_cicilan" ON warungku.kasbon_cicilan FOR ALL USING (true);

-- 19f. TRANSAKSI & DETAIL POLICIES
CREATE POLICY "Enable select for transaksi" ON warungku.transaksi FOR SELECT USING (true);
CREATE POLICY "Enable insert for transaksi" ON warungku.transaksi FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable modify for transaksi admin/pemilik" ON warungku.transaksi FOR ALL USING (
    auth.jwt() ->> 'user_role' IN ('admin', 'pemilik')
);
CREATE POLICY "Enable select for detail_transaksi" ON warungku.detail_transaksi FOR SELECT USING (true);
CREATE POLICY "Enable insert for detail_transaksi" ON warungku.detail_transaksi FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable modify for detail_transaksi admin/pemilik" ON warungku.detail_transaksi FOR ALL USING (
    auth.jwt() ->> 'user_role' IN ('admin', 'pemilik')
);

-- 19g. BARCODE & KEEP_ALIVE POLICIES
CREATE POLICY "Enable all for barcode" ON warungku.barcode FOR ALL USING (true);
CREATE POLICY "Enable all for keep_alive" ON warungku.keep_alive FOR ALL USING (true);

-- 20. CREATE AKTIVITAS TABLE (warungku.aktivitas - Audit Trail / Staff Activity Log)
CREATE TABLE IF NOT EXISTS warungku.aktivitas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    toko_id UUID REFERENCES warungku.toko(id) ON DELETE CASCADE,
    user_id UUID REFERENCES warungku.users(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    user_role TEXT NOT NULL DEFAULT 'staff',
    user_shift TEXT,
    action_type TEXT NOT NULL, -- 'pos_sale', 'kasbon_baru', 'kasbon_cicilan', 'stok_update', 'staff_shift', 'toko_update', 'login'
    title TEXT NOT NULL,
    description TEXT,
    amount NUMERIC(12,2) DEFAULT 0,
    ref_id TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_aktivitas_toko_created ON warungku.aktivitas(toko_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_aktivitas_user ON warungku.aktivitas(user_id, created_at DESC);
GRANT ALL ON warungku.aktivitas TO postgres, anon, authenticated, service_role;

