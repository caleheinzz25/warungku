import { describe, it, expect, beforeEach } from "bun:test";
import "./setup";
import { resetTestStorage } from "./setup";
import {
  registerUser,
  loginUser,
  createStaffAccount,
  updateStaffAssignment,
  getSessionUser,
  setSessionUser,
  clearSessionUser,
  type ActiveUser,
} from "../src/services/database/auth/authService";
import { createTokoForOwner } from "../src/services/database/toko/tokoService";
import { selectData, generateUUID } from "../src/services/database/core/supabaseClient";

// Helper untuk membuat username unik setiap kali test dijalankan
function uniqueUser(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

describe("Fitur 1: Otentikasi & Manajemen Pengguna (Auth & Staff)", () => {
  beforeEach(() => {
    resetTestStorage();
    clearSessionUser();
  });

  it("berhasil mendaftarkan pengguna pemilik baru", async () => {
    const uname = uniqueUser("pemilik");
    const res = await registerUser({
      username: uname,
      password: "password123",
      fullname: "Budi Santoso",
      phone: "08123456789",
      role: "pemilik",
    });

    expect(res.success).toBe(true);
    expect(res.user?.username).toBe(uname);
    expect(res.user?.fullname).toBe("Budi Santoso");
    expect(res.user?.role).toBe("pemilik");

    const session = getSessionUser();
    expect(session?.username).toBe(uname);
  });

  it("berhasil mendaftarkan pemilik beserta toko pertamanya secara langsung", async () => {
    const uname = uniqueUser("pemilik_toko");
    const res = await registerUser({
      username: uname,
      password: "password123",
      fullname: "Pak Bambang",
      role: "pemilik",
      shopName: "Toko Sembako Jaya",
      shopAddress: "Jl. Mawar No. 5",
    });

    expect(res.success).toBe(true);
    expect(res.user?.toko_name).toBe("Toko Sembako Jaya");
    expect(res.user?.toko_id).toBeDefined();

    // Pastikan data toko tersimpan di database
    const stores = await selectData<any[]>("toko", {
      id: `eq.${res.user?.toko_id}`,
    });
    expect(stores.length).toBe(1);
    expect(stores[0].name).toBe("Toko Sembako Jaya");
    expect(stores[0].pemilik_id).toBe(res.user?.id);
  });

  it("menolak registrasi jika username sudah ada", async () => {
    const uname = uniqueUser("kembar");
    await registerUser({
      username: uname,
      password: "password123",
      fullname: "User Pertama",
    });

    const second = await registerUser({
      username: uname,
      password: "passwordsama",
      fullname: "User Kedua",
    });

    expect(second.success).toBe(false);
    expect(second.message).toContain("sudah terdaftar");
  });

  it("berhasil login dengan username dan password yang benar", async () => {
    const uname = uniqueUser("login_user");
    await registerUser({
      username: uname,
      password: "rahasia123",
      fullname: "Ahmad Dahlan",
      role: "pemilik",
    });

    const loginRes = await loginUser(uname, "rahasia123");
    expect(loginRes.success).toBe(true);
    expect(loginRes.user?.username).toBe(uname);
  });

  it("berhasil login menggunakan nomor HP yang terdaftar", async () => {
    const uname = uniqueUser("user_phone");
    const randomPhone = `08${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    await registerUser({
      username: uname,
      password: "password123",
      fullname: "User Ponsel",
      phone: randomPhone,
    });

    const loginRes = await loginUser(randomPhone, "password123");
    expect(loginRes.success).toBe(true);
    expect(loginRes.user?.username).toBe(uname);
  });

  it("gagal login jika kata sandi salah", async () => {
    const uname = uniqueUser("user_pwd");
    await registerUser({
      username: uname,
      password: "password_benar",
      fullname: "Tester",
    });

    const loginRes = await loginUser(uname, "password_salah");
    expect(loginRes.success).toBe(false);
    expect(loginRes.message).toContain("Kata sandi salah");
  });

  it("hanya pemilik yang berhak mendaftarkan akun staff (role guard)", async () => {
    const dummyTokoId = generateUUID();

    // 1. Coba tanpa sesi login
    const unauthorizedRes = await createStaffAccount({
      username: uniqueUser("staff_no_auth"),
      password: "password123",
      fullname: "Staff Tanpa Izin",
      toko_id: dummyTokoId,
    });
    expect(unauthorizedRes.success).toBe(false);
    expect(unauthorizedRes.message).toContain("Hanya pemilik toko");

    // 2. Coba login sebagai staff lalu membuat staff lain
    const staffSession: ActiveUser = {
      id: generateUUID(),
      username: uniqueUser("staff_kasir"),
      fullname: "Staff Biasa",
      role: "staff",
    };
    await setSessionUser(staffSession);

    const failStaffCreate = await createStaffAccount({
      username: uniqueUser("staff_second"),
      password: "password123",
      fullname: "Staff Kedua",
      toko_id: dummyTokoId,
    });
    expect(failStaffCreate.success).toBe(false);
    expect(failStaffCreate.message).toContain("Hanya pemilik toko");

    // 3. Login sebagai pemilik terdaftar di DB
    const ownerReg = await registerUser({
      username: uniqueUser("pemilik_valid"),
      password: "password123",
      fullname: "Pemilik Valid",
      role: "pemilik",
      shopName: "Warung Cabang Utama",
    });
    const tokoId = ownerReg.user?.toko_id!;

    const staffUname = uniqueUser("staff_resmi");
    const successStaff = await createStaffAccount({
      username: staffUname,
      password: "password123",
      fullname: "Siti Rahma",
      shift: "Pagi",
      toko_id: tokoId,
    });

    expect(successStaff.success).toBe(true);
    expect(successStaff.staff?.role).toBe("staff");
    expect(successStaff.staff?.toko_id).toBe(tokoId);
  });

  it("staff yang dibuat pemilik dapat langsung login mandiri", async () => {
    const ownerReg = await registerUser({
      username: uniqueUser("pemilik_toko"),
      password: "password123",
      fullname: "Pemilik Toko",
      role: "pemilik",
      shopName: "Toko Sembako Sejahtera",
    });
    const tokoId = ownerReg.user?.toko_id!;

    const staffUname = uniqueUser("kasir_andi");
    const createRes = await createStaffAccount({
      username: staffUname,
      password: "andi123",
      fullname: "Andi Saputra",
      toko_id: tokoId,
    });
    expect(createRes.success).toBe(true);

    // Staff melakukan login
    const staffLogin = await loginUser(staffUname, "andi123");
    expect(staffLogin.success).toBe(true);
    expect(staffLogin.user?.role).toBe("staff");
    expect(staffLogin.user?.toko_id).toBe(tokoId);
  });

  it("pemilik dapat memindahkan penugasan cabang toko staff (reassign)", async () => {
    const ownerReg = await registerUser({
      username: uniqueUser("pemilik_reassign"),
      password: "password123",
      fullname: "Pemilik Reassign",
      role: "pemilik",
      shopName: "Toko Asal Cabang 1",
    });
    const ownerId = ownerReg.user?.id!;
    const tokoAsalId = ownerReg.user?.toko_id!;

    // Buat toko kedua untuk pemilik yang sama
    const toko2 = await createTokoForOwner(ownerId, "Toko Tujuan Cabang 2");
    const tokoTujuanId = toko2.toko?.id!;

    const staffUname = uniqueUser("staff_pindah");
    const staffRes = await createStaffAccount({
      username: staffUname,
      password: "pass123",
      fullname: "Staff Pindah Cabang",
      toko_id: tokoAsalId,
      shift: "Pagi",
    });

    const staffId = staffRes.staff.id;

    // Pindahkan penugasan ke toko tujuan
    const reassignRes = await updateStaffAssignment({
      staffId,
      toko_id: tokoTujuanId,
      shift: "Malam",
    });

    expect(reassignRes.success).toBe(true);

    // Cek di database
    const updatedUsers = await selectData<any[]>("users", {
      id: `eq.${staffId}`,
    });
    expect(updatedUsers[0].toko_id).toBe(tokoTujuanId);
    expect(updatedUsers[0].shift).toBe("Malam");
  });

  it("role guard: hanya pemilik yang berhak mengakses statistik, staff dibatasi", async () => {
    // 1. Verifikasi peran Pemilik
    const ownerReg = await registerUser({
      username: uniqueUser("pemilik_stat"),
      password: "password123",
      fullname: "Pak Bos",
      role: "pemilik",
      shopName: "Warung Sukses",
    });
    setSessionUser(ownerReg.user!);
    const ownerSession = getSessionUser();
    expect(ownerSession?.role).toBe("pemilik");
    expect(ownerSession?.role === "pemilik").toBe(true);

    // 2. Verifikasi peran Staff
    const staffReg = await createStaffAccount({
      username: uniqueUser("staff_stat"),
      password: "password123",
      fullname: "Kasir Maya",
      toko_id: ownerReg.user?.toko_id!,
    });
    setSessionUser(staffReg.staff);
    const staffSession = getSessionUser();
    expect(staffSession?.role).toBe("staff");
    // Staff dilarang mengakses statistik (role !== "pemilik")
    const canAccessStatistik = staffSession?.role === "pemilik";
    expect(canAccessStatistik).toBe(false);
  });
});
