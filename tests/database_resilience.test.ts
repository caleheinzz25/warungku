import { describe, it, expect, beforeEach } from "bun:test";
import "./setup";
import { resetTestStorage, mockLocalStorage } from "./setup";
import {
  getLocalDevStore,
  saveLocalDevStore,
  purgeLegacyDummyData,
} from "../src/services/database/core/mockDevData";
import {
  selectData,
  insertData,
  updateData,
  deleteData,
  generateUUID,
} from "../src/services/database/core/supabaseClient";

describe("Fitur 6: Ketahanan Database Offline, CRUD & Auto-Purge Cache (Resilience)", () => {
  beforeEach(() => {
    resetTestStorage();
  });

  it("purgeLegacyDummyData membersihkan seluruh cache tabel dummy dan session bawaan", () => {
    // Simulasikan browser yang memiliki data dummy lama di localStorage
    mockLocalStorage.setItem("warungku_table_barang", JSON.stringify([{ id: "b1", name: "Beras Lama" }]));
    mockLocalStorage.setItem("warungku_table_pelanggan", JSON.stringify([{ id: "p1", name: "Pak Ahmad" }]));
    mockLocalStorage.setItem(
      "warungku_session",
      JSON.stringify({ username: "pemilik", id: "a0000000-0000-0000-0000-000000000002" })
    );

    // Jalankan pembersihan
    purgeLegacyDummyData();

    // Cache lama harus terhapus bersih
    expect(mockLocalStorage.getItem("warungku_table_barang")).toBeNull();
    expect(mockLocalStorage.getItem("warungku_table_pelanggan")).toBeNull();
    expect(mockLocalStorage.getItem("warungku_session")).toBeNull();
    expect(mockLocalStorage.getItem("warungku_dummy_purged_v2")).toBe("true");
  });

  it("saveLocalDevStore dan getLocalDevStore menyimpan dan membaca data secara akurat", () => {
    const sampleProducts = [
      { id: "item-a", name: "Kopi Sachet", price: 3000 },
      { id: "item-b", name: "Teh Celup", price: 5000 },
    ];

    saveLocalDevStore("barang_test", sampleProducts);

    const loaded = getLocalDevStore("barang_test");
    expect(loaded.length).toBe(2);
    expect(loaded[0].name).toBe("Kopi Sachet");
    expect(loaded[1].price).toBe(5000);
  });

  it("updateData secara presisi hanya memperbarui record yang cocok dengan ID query", async () => {
    const id1 = generateUUID();
    const id2 = generateUUID();

    const initial = [
      { id: id1, name: "Produk 1", price: 10000 },
      { id: id2, name: "Produk 2", price: 20000 },
    ];
    saveLocalDevStore("barang", initial);

    // Update hanya record id1
    await updateData("barang", { id: `eq.${id1}` }, { price: 15000 });

    const updatedStore = getLocalDevStore("barang");
    const p1 = updatedStore.find((item) => item.id === id1);
    const p2 = updatedStore.find((item) => item.id === id2);

    expect(p1?.price).toBe(15000); // Terupdate
    expect(p2?.price).toBe(20000); // Tidak berubah / tidak ter-overwrite!
  });

  it("deleteData hanya menghapus record yang cocok dengan target ID query", async () => {
    const idA = generateUUID();
    const idB = generateUUID();

    const initial = [
      { id: idA, name: "Data A" },
      { id: idB, name: "Data B" },
    ];
    saveLocalDevStore("test_delete", initial);

    // Hapus hanya idA
    await deleteData("test_delete", { id: `eq.${idA}` });

    const remaining = getLocalDevStore("test_delete");
    expect(remaining.length).toBe(1);
    expect(remaining[0].id).toBe(idB);
  });
});
