import { describe, it, expect, beforeEach } from "bun:test";
import "./setup";
import { resetTestStorage } from "./setup";
import { insertData, generateUUID } from "../src/services/database/core/supabaseClient";
import { registerUser } from "../src/services/database/auth/authService";
import { findProductByBarcode } from "../src/services/database/inventory/inventoryService";
import {
  formatRupiah,
  formatRupiahCompact,
  mapDbBarangToSembako,
  deductStock,
  warungStore,
} from "../src/store/kasbonStore";

function uniqueUser(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

describe("Fitur 3: Katalog Sembako, Inventaris & Format Rupiah (Inventory)", () => {
  beforeEach(() => {
    resetTestStorage();
    warungStore.setState((prev) => ({
      ...prev,
      catalog: [],
      inventoryProducts: [],
    }));
  });

  it("formatRupiah memformat nominal angka menjadi format Rupiah Indonesia", () => {
    expect(formatRupiah(0)).toBe("Rp 0");
    expect(formatRupiah(15000)).toBe("Rp 15.000");
    expect(formatRupiah(1250000)).toBe("Rp 1.250.000");
  });

  it("formatRupiahCompact memformat nominal angka secara ringkas", () => {
    expect(formatRupiahCompact(500)).toBe("Rp 500");
    expect(formatRupiahCompact(15000)).toBe("Rp 15 rb");
    expect(formatRupiahCompact(1200000)).toBe("Rp 1.2 jt");
  });

  it("berhasil menemukan produk berdasarkan SKU", async () => {
    const ownerReg = await registerUser({
      username: uniqueUser("owner_inv"),
      password: "password123",
      fullname: "Owner Inventory",
      role: "pemilik",
      shopName: "Warung Beras Makmur",
    });
    const tokoId = ownerReg.user!.toko_id!;
    const barangId = generateUUID();
    const sku = `SKU-BRS-${Date.now()}`;

    await insertData("barang", {
      id: barangId,
      sku,
      name: "Beras Pandan Wangi 5kg",
      category: "beras",
      toko_id: tokoId,
      harga_beli: 60000,
      harga_jual: 70000,
      stock: 20,
      min_stock: 5,
      unit: "sak",
    });

    const found = await findProductByBarcode(sku, tokoId);
    expect(found).not.toBeNull();
    expect(found.name).toBe("Beras Pandan Wangi 5kg");
    expect(Number(found.harga_jual)).toBe(70000);
  });

  it("berhasil menemukan produk berdasarkan barcode dari tabel barcode terpisah", async () => {
    const ownerReg = await registerUser({
      username: uniqueUser("owner_barcode"),
      password: "password123",
      fullname: "Owner Barcode",
      role: "pemilik",
      shopName: "Warung Minyak Makmur",
    });
    const tokoId = ownerReg.user!.toko_id!;
    const barangId = generateUUID();
    const sku = `SKU-MYK-${Date.now()}`;
    const barcode = `899${Date.now()}`;

    await insertData("barang", {
      id: barangId,
      sku,
      name: "Minyak Goreng 2L",
      category: "dapur",
      toko_id: tokoId,
      harga_beli: 25000,
      harga_jual: 30000,
      stock: 15,
      min_stock: 5,
      unit: "pouch",
    });

    await insertData("barcode", {
      id: generateUUID(),
      barang_id: barangId,
      barcode,
    });

    const found = await findProductByBarcode(barcode, tokoId);
    expect(found).not.toBeNull();
    expect(found.name).toBe("Minyak Goreng 2L");
  });

  it("mapDbBarangToSembako mengonversi entitas database ke model kartu belanja sembako", () => {
    const dbRow = {
      id: "prod-1",
      name: "Gula Pasir 1kg",
      harga_jual: 16000,
      unit: "kg",
      category: "beras",
      stock: 50,
      min_stock: 10,
      barcode: "123456",
      sku: "SKU-GLA",
    };

    const sembako = mapDbBarangToSembako(dbRow);
    expect(sembako.id).toBe("prod-1");
    expect(sembako.name).toBe("Gula Pasir 1kg");
    expect(sembako.unitPrice).toBe(16000);
    expect(sembako.stock).toBe(50);
  });

  it("deductStock mengurangi stok barang di catalog saat transaksi kasir", () => {
    warungStore.setState((prev) => ({
      ...prev,
      catalog: [
        {
          id: "item-1",
          name: "Telur 1kg",
          unitPrice: 26000,
          unit: "kg",
          iconType: "egg",
          category: "dapur",
          stock: 20,
        },
      ],
    }));

    // Simulasikan penjualan 3 kg telur
    deductStock([
      {
        id: "item-1",
        name: "Telur 1kg",
        unitPrice: 26000,
        unit: "kg",
        iconType: "egg",
        category: "dapur",
        stock: 20,
        qty: 3,
      },
    ]);

    const updatedItem = warungStore.state.catalog.find((c) => c.id === "item-1");
    expect(updatedItem?.stock).toBe(17);
  });
});
