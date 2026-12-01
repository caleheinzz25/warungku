import { describe, it, expect, beforeEach } from "bun:test";
import "./setup";
import { resetTestStorage } from "./setup";
import {
  registerUser,
  createStaffAccount,
  setSessionUser,
  clearSessionUser,
} from "../src/services/database/auth/authService";
import {
  recordActivity,
  fetchStoreActivities,
  calculateStaffPerformance,
} from "../src/services/database/activity/activityService";
import type { ActivityItem } from "../src/types/activity";

function uniqueUser(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

describe("Fitur 7: Riwayat & Pantau Aktivitas Staf (History & Staff Audit Log)", () => {
  beforeEach(() => {
    resetTestStorage();
    clearSessionUser();
  });

  it("berhasil mencatat aktivitas transaksi kasir POS oleh staf", async () => {
    // 1. Buat akun pemilik & toko
    const owner = await registerUser({
      username: uniqueUser("owner_hist"),
      password: "password123",
      fullname: "Pak Haji Somad",
      role: "pemilik",
      shopName: "Warung Berkah Utama",
    });
    const tokoId = owner.user?.toko_id!;

    // 2. Buat staf kasir
    const staff = await createStaffAccount({
      username: uniqueUser("kasir_siti"),
      password: "password123",
      fullname: "Siti Rahma",
      toko_id: tokoId,
      shift: "Pagi",
    });

    // 3. Set session staf
    setSessionUser(staff.staff);

    // 4. Catat aktivitas transaksi
    const act = await recordActivity({
      toko_id: tokoId,
      action_type: "pos_sale",
      title: "Transaksi Kasir #TX-20261123-001",
      description: "Penjualan 3 item sembako via TUNAI",
      amount: 45000,
      ref_id: "#TX-20261123-001",
      metadata: { items: 3, payment: "tunai" },
    });

    expect(act.id).toBeDefined();
    expect(act.user_name).toBe("Siti Rahma");
    expect(act.user_role).toBe("staff");
    expect(act.user_shift).toBe("Pagi");
    expect(act.amount).toBe(45000);
    expect(act.action_type).toBe("pos_sale");
  });

  it("pemilik dapat melihat dan memantau seluruh aktivitas staf", async () => {
    // 1. Buat pemilik
    const owner = await registerUser({
      username: uniqueUser("bos_audit"),
      password: "password123",
      fullname: "Bos Hendra",
      role: "pemilik",
      shopName: "Toko Sembako Hendra",
    });
    const tokoId = owner.user?.toko_id!;

    // 2. Buat Staf A dan Staf B
    const staffA = await createStaffAccount({
      username: uniqueUser("staff_a"),
      password: "password123",
      fullname: "Kasir Agus",
      toko_id: tokoId,
      shift: "Pagi",
    });
    const staffB = await createStaffAccount({
      username: uniqueUser("staff_b"),
      password: "password123",
      fullname: "Kasir Budi",
      toko_id: tokoId,
      shift: "Siang",
    });

    // Catat aktivitas oleh Staf A
    await recordActivity({
      toko_id: tokoId,
      user_id: staffA.staff.id,
      user_name: staffA.staff.fullname,
      user_role: "staff",
      user_shift: "Pagi",
      action_type: "pos_sale",
      title: "Transaksi POS Agus",
      description: "Belanja minyak dan beras",
      amount: 75000,
    });

    // Catat aktivitas oleh Staf B
    await recordActivity({
      toko_id: tokoId,
      user_id: staffB.staff.id,
      user_name: staffB.staff.fullname,
      user_role: "staff",
      user_shift: "Siang",
      action_type: "kasbon_cicilan",
      title: "Setoran Cicilan Budi",
      description: "Terima cicilan kasbon",
      amount: 50000,
    });

    // Pemilik membuka riwayat toko
    setSessionUser(owner.user!);
    const ownerActivities = await fetchStoreActivities(tokoId);

    // Pemilik harus dapat melihat kedua aktivitas staf
    expect(ownerActivities.length).toBeGreaterThanOrEqual(2);
    const hasAgus = ownerActivities.some((a) => a.user_name === "Kasir Agus");
    const hasBudi = ownerActivities.some((a) => a.user_name === "Kasir Budi");
    expect(hasAgus).toBe(true);
    expect(hasBudi).toBe(true);
  });

  it("role guard: staf kasir hanya dapat melihat riwayat aktivitasnya sendiri", async () => {
    const owner = await registerUser({
      username: uniqueUser("owner_guard"),
      password: "password123",
      fullname: "Pemilik Toko",
      role: "pemilik",
      shopName: "Toko Makmur",
    });
    const tokoId = owner.user?.toko_id!;

    const staff1 = await createStaffAccount({
      username: uniqueUser("staff1"),
      password: "password123",
      fullname: "Kasir Rian",
      toko_id: tokoId,
      shift: "Pagi",
    });

    const staff2 = await createStaffAccount({
      username: uniqueUser("staff2"),
      password: "password123",
      fullname: "Kasir Dita",
      toko_id: tokoId,
      shift: "Malam",
    });

    // Aktivitas Rian
    await recordActivity({
      toko_id: tokoId,
      user_id: staff1.staff.id,
      user_name: staff1.staff.fullname,
      user_role: "staff",
      action_type: "pos_sale",
      title: "Transaksi Rian",
      description: "Penjualan gula pasir",
      amount: 18000,
    });

    // Aktivitas Dita
    await recordActivity({
      toko_id: tokoId,
      user_id: staff2.staff.id,
      user_name: staff2.staff.fullname,
      user_role: "staff",
      action_type: "pos_sale",
      title: "Transaksi Dita",
      description: "Penjualan kopi sachet",
      amount: 15000,
    });

    // Staff Rian melihat riwayat
    setSessionUser(staff1.staff);
    const rianActivities = await fetchStoreActivities(tokoId);

    // Rian hanya boleh melihat aktivitas miliknya, bukan Dita
    expect(rianActivities.length).toBeGreaterThanOrEqual(1);
    const onlyRian = rianActivities.every((a) => a.user_name === "Kasir Rian");
    expect(onlyRian).toBe(true);
    const seesDita = rianActivities.some((a) => a.user_name === "Kasir Dita");
    expect(seesDita).toBe(false);
  });

  it("calculateStaffPerformance menghitung rekap transaksi dan omzet per staf dengan akurat", () => {
    const mockActivities: ActivityItem[] = [
      {
        id: "act-1",
        toko_id: "toko-1",
        user_id: "staff-1",
        user_name: "Kasir Andi",
        user_role: "staff",
        user_shift: "Pagi",
        action_type: "pos_sale",
        title: "Transaksi 1",
        description: "Penjualan beras",
        amount: 65000,
        created_at: new Date(Date.now() - 3600000).toISOString(),
      },
      {
        id: "act-2",
        toko_id: "toko-1",
        user_id: "staff-1",
        user_name: "Kasir Andi",
        user_role: "staff",
        user_shift: "Pagi",
        action_type: "pos_sale",
        title: "Transaksi 2",
        description: "Penjualan minyak",
        amount: 35000,
        created_at: new Date(Date.now() - 1800000).toISOString(),
      },
      {
        id: "act-3",
        toko_id: "toko-1",
        user_id: "staff-2",
        user_name: "Kasir Dewi",
        user_role: "staff",
        user_shift: "Sore",
        action_type: "pos_sale",
        title: "Transaksi 3",
        description: "Penjualan telur",
        amount: 50000,
        created_at: new Date().toISOString(),
      },
      {
        id: "act-4",
        toko_id: "toko-1",
        user_id: "staff-2",
        user_name: "Kasir Dewi",
        user_role: "staff",
        user_shift: "Sore",
        action_type: "kasbon_cicilan",
        title: "Cicilan 1",
        description: "Setoran kasbon",
        amount: 25000,
        created_at: new Date().toISOString(),
      },
    ];

    const performance = calculateStaffPerformance(mockActivities);

    expect(performance.length).toBe(2);

    const andi = performance.find((p) => p.staffName === "Kasir Andi");
    expect(andi).toBeDefined();
    expect(andi?.totalTransactions).toBe(2);
    expect(andi?.totalOmzet).toBe(100000);
    expect(andi?.shift).toBe("Pagi");

    const dewi = performance.find((p) => p.staffName === "Kasir Dewi");
    expect(dewi).toBeDefined();
    expect(dewi?.totalTransactions).toBe(1);
    expect(dewi?.totalOmzet).toBe(50000);
    expect(dewi?.totalCicilanReceived).toBe(25000);
  });
});
