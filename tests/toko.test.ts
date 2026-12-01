import { describe, it, expect, beforeEach } from "bun:test";
import "./setup";
import { resetTestStorage } from "./setup";
import { registerUser, createStaffAccount, clearSessionUser } from "../src/services/database/auth/authService";
import {
  createTokoForOwner,
  fetchOwnerStores,
  fetchTokoStaff,
  switchToko,
  getCurrentTokoId,
  getCurrentTokoName,
  MAX_STORES_PER_OWNER,
} from "../src/services/database/toko/tokoService";

function uniqueUser(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

describe("Fitur 2: Multi-Toko & Batas Maksimal 3 Toko (Store Management)", () => {
  beforeEach(() => {
    resetTestStorage();
    clearSessionUser();
  });

  it("konstanta MAX_STORES_PER_OWNER bernilai 3", () => {
    expect(MAX_STORES_PER_OWNER).toBe(3);
  });

  it("pemilik berhasil membuat toko pertama, kedua, dan ketiga", async () => {
    const ownerReg = await registerUser({
      username: uniqueUser("owner_limit"),
      password: "password123",
      fullname: "Pemilik Toko Multi",
      role: "pemilik",
    });
    const ownerId = ownerReg.user!.id;

    // Toko 1
    const t1 = await createTokoForOwner(ownerId, "Warung Cabang 1", "Alamat 1", "08111");
    expect(t1.success).toBe(true);
    expect(t1.toko?.name).toBe("Warung Cabang 1");

    // Toko 2
    const t2 = await createTokoForOwner(ownerId, "Warung Cabang 2", "Alamat 2", "08222");
    expect(t2.success).toBe(true);
    expect(t2.toko?.name).toBe("Warung Cabang 2");

    // Toko 3
    const t3 = await createTokoForOwner(ownerId, "Warung Cabang 3", "Alamat 3", "08333");
    expect(t3.success).toBe(true);
    expect(t3.toko?.name).toBe("Warung Cabang 3");

    // Ambil daftar toko pemilik
    const stores = await fetchOwnerStores(ownerId);
    expect(stores.length).toBe(3);
  });

  it("menolak pembuatan toko ke-4 karena melampaui batas maksimal 3 toko", async () => {
    const ownerReg = await registerUser({
      username: uniqueUser("owner_overlimit"),
      password: "password123",
      fullname: "Pemilik Overlimit",
      role: "pemilik",
    });
    const ownerId = ownerReg.user!.id;

    // Buat 3 toko
    await createTokoForOwner(ownerId, "Cabang 1");
    await createTokoForOwner(ownerId, "Cabang 2");
    await createTokoForOwner(ownerId, "Cabang 3");

    // Coba buat toko ke-4
    const t4 = await createTokoForOwner(ownerId, "Cabang 4 Melebihi Batas");
    expect(t4.success).toBe(false);
    expect(t4.message).toContain("Batas maksimal toko tercapai (3 toko)");
  });

  it("dapat berpindah (switch) antar toko aktif dan memperbarui sesi", async () => {
    const ownerReg = await registerUser({
      username: uniqueUser("owner_switch"),
      password: "password123",
      fullname: "Pemilik Switch",
      role: "pemilik",
      shopName: "Warung Utama",
    });
    const ownerId = ownerReg.user!.id;
    const toko1Id = ownerReg.user!.toko_id!;

    const t2 = await createTokoForOwner(ownerId, "Warung Cabang Pasar");
    const toko2Id = t2.toko!.id;

    // Awalnya di warung 1
    expect(getCurrentTokoId()).toBe(toko1Id);
    expect(getCurrentTokoName()).toBe("Warung Utama");

    // Switch ke toko 2
    switchToko(toko2Id, "Warung Cabang Pasar");
    expect(getCurrentTokoId()).toBe(toko2Id);
    expect(getCurrentTokoName()).toBe("Warung Cabang Pasar");
  });

  it("fetchTokoStaff hanya menampilkan staff yang terdaftar pada toko tersebut", async () => {
    const ownerReg = await registerUser({
      username: uniqueUser("owner_staff_filter"),
      password: "password123",
      fullname: "Pemilik Toko Staff",
      role: "pemilik",
      shopName: "Toko A",
    });
    const ownerId = ownerReg.user!.id;
    const tokoAId = ownerReg.user!.toko_id!;

    const tokoBRes = await createTokoForOwner(ownerId, "Toko B");
    const tokoBId = tokoBRes.toko!.id;

    // Daftarkan staff di Toko A
    await createStaffAccount({
      username: uniqueUser("staff_toko_a"),
      password: "password123",
      fullname: "Staff Toko A",
      toko_id: tokoAId,
    });

    // Daftarkan staff di Toko B
    await createStaffAccount({
      username: uniqueUser("staff_toko_b"),
      password: "password123",
      fullname: "Staff Toko B",
      toko_id: tokoBId,
    });

    const staffA = await fetchTokoStaff(tokoAId);
    expect(staffA.length).toBe(1);
    expect(staffA[0].fullname).toBe("Staff Toko A");

    const staffB = await fetchTokoStaff(tokoBId);
    expect(staffB.length).toBe(1);
    expect(staffB[0].fullname).toBe("Staff Toko B");
  });

  it("akun admin (caleheinzz) memiliki akses pemilik dan dapat membuat lebih dari 3 toko tanpa batasan", async () => {
    const { loginUser } = await import("../src/services/database/auth/authService");
    const { isOwnerAccess } = await import("../src/types");

    const loginRes = await loginUser("caleheinzz", "maquia2504");
    expect(loginRes.success).toBe(true);
    expect(loginRes.user?.role).toBe("admin");
    expect(isOwnerAccess(loginRes.user?.role)).toBe(true);

    const adminId = loginRes.user!.id;
    const t1 = await createTokoForOwner(adminId, "Warung Admin 1");
    const t2 = await createTokoForOwner(adminId, "Warung Admin 2");
    const t3 = await createTokoForOwner(adminId, "Warung Admin 3");
    const t4 = await createTokoForOwner(adminId, "Warung Admin 4");

    expect(t1.success).toBe(true);
    expect(t2.success).toBe(true);
    expect(t3.success).toBe(true);
    expect(t4.success).toBe(true);
  });
});
