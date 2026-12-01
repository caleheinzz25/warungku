/**
 * Mock & Initial Database for Standalone / Dev / Offline Mode
 * Seluruh data dummy bawaan telah dibersihkan sehingga aplikasi dimulai dalam keadaan bersih (clean slate).
 */

export const MOCK_DEV_STORES: any[] = [];
export const MOCK_DEV_USERS: any[] = [];
export const MOCK_DEV_INVENTORY: any[] = [];
export const MOCK_DEV_CUSTOMERS: any[] = [];
export const MOCK_DEV_SALES: any[] = [];
export const MOCK_DEV_KASBON_TX: any[] = [];
export const MOCK_DEV_KASBON_CICILAN: any[] = [];

const DUMMY_ID_PREFIXES = ["a0000000-", "b0000000-", "c0000000-", "c1000000-", "c2000000-", "c3000000-", "c4000000-", "c5000000-", "550e8400-"];
const DUMMY_NAMES = [
  "Pak RT Bambang",
  "Mbak Dewi Lestari",
  "Mas Dimas Anggara",
  "Bu Hj. Aminah",
  "Pak Ahmad",
  "Siti Rahma",
  "Warung Berkah",
  "Beras Ramos Setra 5kg",
  "Minyakita Pouch 2L",
  "Telur Ayam Negeri 1kg",
  "Gula Pasir Gulaku 1kg",
  "Indomie Goreng Original",
  "Gas Elpiji 3kg Tabung Melon",
  "Kopi Kapal Api Special (1 Renceng)",
  "Teh Pucuk Harum 350ml (2 btl)",
  "Ibu Hartono",
  "Pak RT Slamet",
  "Mbak Yanti",
  "Kasir Dita",
  "Kasir Rian",
  "Kasir Budi",
  "Kasir Agus",
];

export function isDummyRecord(item: any): boolean {
  if (!item || typeof item !== "object") return false;
  if (item.id && typeof item.id === "string") {
    if (DUMMY_ID_PREFIXES.some((pre) => item.id.startsWith(pre))) return true;
  }
  if (item.toko_id && typeof item.toko_id === "string") {
    if (item.toko_id === "550e8400-e29b-41d4-a716-446655440000") return true;
  }
  if (item.name && typeof item.name === "string") {
    if (DUMMY_NAMES.includes(item.name.trim())) return true;
  }
  if (item.fullname && typeof item.fullname === "string") {
    if (DUMMY_NAMES.includes(item.fullname.trim())) return true;
  }
  return false;
}

/**
 * Membersihkan seluruh data dummy / cache lokal lama di browser / webview secara proaktif
 */
export function purgeLegacyDummyData() {
  if (typeof window === "undefined" || !window.localStorage) return;

  const tables = [
    "barang",
    "pelanggan",
    "transaksi",
    "detail_transaksi",
    "kasbon_transaksi",
    "kasbon_cicilan",
    "users",
    "toko",
    "barcode",
    "aktivitas",
  ];

  tables.forEach((t) => {
    localStorage.removeItem(`warungku_table_${t}`);
    localStorage.removeItem(`warungku_mock_${t}`);
  });

  localStorage.removeItem("retailhub_session");

  // Bersihkan juga session jika menggunakan akun dummy bawaan
  try {
    const sessionStr = localStorage.getItem("warungku_session");
    if (sessionStr) {
      const s = JSON.parse(sessionStr);
      if (
        s.username === "pemilik" ||
        s.username === "staff" ||
        s.username === "kasir" ||
        (s.id && DUMMY_ID_PREFIXES.some((pre) => s.id.startsWith(pre))) ||
        s.toko_id === "550e8400-e29b-41d4-a716-446655440000"
      ) {
        localStorage.removeItem("warungku_session");
        localStorage.removeItem("warungku_toko_id");
        localStorage.removeItem("warungku_toko_name");
        localStorage.removeItem("warungku_session_token");
      }
    }
  } catch {}

  localStorage.setItem("warungku_dummy_purged_v2", "true");
}

// Jalankan pembersihan otomatis saat file modul dimuat
purgeLegacyDummyData();

/**
 * Mengambil dataset mock atau state tersimpan di localStorage browser
 */
export function getLocalDevStore(table: string): any[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const key = `warungku_table_${table}`;
    const data = localStorage.getItem(key);
    if (data) {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed.filter((it) => !isDummyRecord(it));
      }
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Menyimpan dataset ke localStorage browser untuk offline resilience
 */
export function saveLocalDevStore(table: string, records: any[]) {
  try {
    if (typeof localStorage === "undefined") return;
    const cleanRecords = Array.isArray(records)
      ? records.filter((it) => !isDummyRecord(it))
      : [];
    localStorage.setItem(`warungku_table_${table}`, JSON.stringify(cleanRecords));
  } catch (e) {
    console.warn("Failed to save local store:", e);
  }
}
