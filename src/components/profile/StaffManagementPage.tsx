import { createSignal, onMount, For, Show, createMemo } from "solid-js";
import { useNavigate } from "@tanstack/solid-router";
import {
  getSessionUser,
  fetchOwnerStores,
  fetchTokoStaff,
  createStaffAccount,
  updateStaffAssignment,
  type TokoItem,
} from "../../services/database";
import { useKasbonStore } from "../../store/kasbonStore";
import { useI18n } from "../../i18n";
import { isOwnerAccess } from "../../types";
import { validateIndonesianPhone } from "../../utils/phoneValidation";

export default function StaffManagementPage() {
  const navigate = useNavigate();
  const { currentUser, showToast } = useKasbonStore();
  const { t } = useI18n();

  const user = createMemo(() => currentUser() || getSessionUser());

  const [stores, setStores] = createSignal<TokoItem[]>([]);
  const [selectedFilter, setSelectedFilter] = createSignal<string>("all");
  const [allStaffList, setAllStaffList] = createSignal<any[]>([]);
  const [loading, setLoading] = createSignal(false);

  // Modal Tambah Staff
  const [showAddModal, setShowAddModal] = createSignal(false);
  const [addStaffTokoId, setAddStaffTokoId] = createSignal("");
  const [staffName, setStaffName] = createSignal("");
  const [staffUsername, setStaffUsername] = createSignal("");
  const [staffPassword, setStaffPassword] = createSignal("");
  const [staffPhone, setStaffPhone] = createSignal("");
  const [staffShift, setStaffShift] = createSignal<"Pagi" | "Siang" | "Malam" | "Full Time">("Pagi");
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  // Modal Pindah Toko / Reassign
  const [showReassignModal, setShowReassignModal] = createSignal(false);
  const [reassignTargetStaff, setReassignTargetStaff] = createSignal<any | null>(null);
  const [reassignTokoId, setReassignTokoId] = createSignal("");
  const [reassignShift, setReassignShift] = createSignal<string>("Pagi");
  const [isReassigning, setIsReassigning] = createSignal(false);

  const loadData = async () => {
    const usr = user();
    if (!usr) {
      navigate({ to: "/login" });
      return;
    }

    if (!isOwnerAccess(usr.role)) {
      showToast("Halaman ini hanya dapat diakses oleh Pemilik Warung.");
      navigate({ to: "/profile" });
      return;
    }

    setLoading(true);
    try {
      const ownedStores = await fetchOwnerStores(usr.id);
      setStores(ownedStores);

      if (ownedStores.length > 0) {
        if (!addStaffTokoId()) {
          setAddStaffTokoId(usr.toko_id || ownedStores[0].id);
        }
      }

      // Ambil seluruh staff dari semua toko milik pemilik
      const staffAggregate: any[] = [];
      for (const st of ownedStores) {
        const staffInStore = await fetchTokoStaff(st.id);
        for (const s of staffInStore) {
          if (!staffAggregate.find((item) => item.id === s.id)) {
            staffAggregate.push({
              ...s,
              toko_name: st.name,
            });
          }
        }
      }
      setAllStaffList(staffAggregate);
    } catch (e) {
      console.warn("Failed to load staff management data:", e);
    } finally {
      setLoading(false);
    }
  };

  onMount(() => {
    loadData();
  });

  const filteredStaff = createMemo(() => {
    const filter = selectedFilter();
    const list = allStaffList();
    if (filter === "all") {
      return list;
    }
    return list.filter((s) => s.toko_id === filter);
  });

  const getStoreName = (tokoId: string) => {
    const st = stores().find((s) => s.id === tokoId);
    return st ? st.name : "Warung Tidak Diketahui";
  };

  const handleOpenAddModal = () => {
    if (stores().length === 0) {
      showToast("Anda harus membuat warung terlebih dahulu di halaman Profil.");
      return;
    }
    const defaultToko = selectedFilter() !== "all" ? selectedFilter() : (user()?.toko_id || stores()[0]?.id || "");
    setAddStaffTokoId(defaultToko);
    setShowAddModal(true);
  };

  const handleCreateStaff = async (e: Event) => {
    e.preventDefault();
    const tokoId = addStaffTokoId();

    if (!tokoId) {
      showToast("Pilih warung/toko penugasan untuk staff terlebih dahulu.");
      return;
    }

    const fName = staffName().trim();
    const uName = staffUsername().trim().toLowerCase().replace(/\s+/g, "");
    const pass = staffPassword();

    if (!fName || !uName || !pass) {
      showToast("Nama lengkap, username, dan kata sandi staff wajib diisi.");
      return;
    }

    let cleanStaffPhone = staffPhone().trim();
    if (cleanStaffPhone && cleanStaffPhone !== "-") {
      const check = validateIndonesianPhone(cleanStaffPhone);
      if (!check.valid) {
        showToast(check.error || "Nomor HP staff tidak valid.");
        return;
      }
      cleanStaffPhone = check.normalized;
    }

    setIsSubmitting(true);
    try {
      const res = await createStaffAccount({
        fullname: fName,
        username: uName,
        password: pass,
        phone: cleanStaffPhone,
        shift: staffShift(),
        toko_id: tokoId,
      });

      if (res.success) {
        showToast(`Akun staff "${fName}" berhasil ditambahkan ke ${getStoreName(tokoId)}!`);
        setShowAddModal(false);
        setStaffName("");
        setStaffUsername("");
        setStaffPassword("");
        setStaffPhone("");
        // Muat ulang data
        await loadData();
      } else {
        showToast(res.message || "Gagal membuat akun staff.");
      }
    } catch (err: any) {
      showToast(err?.message || "Terjadi kendala saat membuat akun staff.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenReassignModal = (stf: any) => {
    setReassignTargetStaff(stf);
    setReassignTokoId(stf.toko_id || stores()[0]?.id || "");
    setReassignShift(stf.shift || "Pagi");
    setShowReassignModal(true);
  };

  const handleSaveReassign = async (e: Event) => {
    e.preventDefault();
    const target = reassignTargetStaff();
    const newTokoId = reassignTokoId();
    if (!target || !newTokoId) return;

    setIsReassigning(true);
    try {
      const res = await updateStaffAssignment({
        staffId: target.id,
        toko_id: newTokoId,
        shift: reassignShift(),
      });

      if (res.success) {
        showToast(`Penugasan ${target.fullname} berhasil dipindahkan ke ${getStoreName(newTokoId)}!`);
        setShowReassignModal(false);
        setReassignTargetStaff(null);
        await loadData();
      } else {
        showToast(res.message || "Gagal memindahkan penugasan staff.");
      }
    } catch (err: any) {
      showToast(err?.message || "Terjadi kendala saat memperbarui penugasan.");
    } finally {
      setIsReassigning(false);
    }
  };

  return (
    <div class="profile-page-container">
      {/* Top Navigation Back Link */}
      <div class="subpage-nav-bar">
        <button
          type="button"
          class="btn-subpage-back"
          onClick={() => navigate({ to: "/profile" })}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M19 12H5M5 12L12 19M5 12L12 5"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>{t("nav.profil")}</span>
        </button>
      </div>

      {/* Main Staff Header Card */}
      <section class="wb-card">
        <div class="wb-card-header" style="flex-wrap: wrap; gap: 12px;">
          <div class="wb-card-title-group">
            <div class="section-icon section-icon-green">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
                  stroke="#0b6644"
                  stroke-width="2"
                  stroke-linecap="round"
                />
                <circle cx="9" cy="7" r="4" stroke="#0b6644" stroke-width="2" />
                <path
                  d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
                  stroke="#0b6644"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </div>
            <div>
              <h2 style="font-size: 17px; margin-bottom: 2px;">{t("staff.title")}</h2>
              <p class="section-subtitle">
                {t("staff.subtitle")}
              </p>
            </div>
          </div>

          <button
            type="button"
            class="btn-tambah-staff"
            onClick={handleOpenAddModal}
            disabled={stores().length === 0}
            style="font-size: 13px; padding: 8px 14px; display: flex; align-items: center; gap: 6px;"
          >
            <span>{t("staff.addNew")}</span>
          </button>
        </div>

        {/* Store Filter Tabs */}
        <Show when={stores().length > 0}>
          <div class="staff-info-box" style="margin: 10px 0 16px; padding: 10px 14px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <span style="font-size: 11.5px; font-weight: 700; color: #64748b;">
                FILTER PENUGASAN CABANG TOKO:
              </span>
              <span style="font-size: 11.5px; color: #0284c7; font-weight: 600;">
                {filteredStaff().length} Karyawan Ditampilkan
              </span>
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button
                type="button"
                class={`role-tab-btn ${selectedFilter() === "all" ? "active" : ""}`}
                style="padding: 6px 12px; border-radius: 8px; font-size: 12px;"
                onClick={() => setSelectedFilter("all")}
              >
                <strong>Semua Toko ({allStaffList().length})</strong>
              </button>

              <For each={stores()}>
                {(st) => {
                  const isSel = () => st.id === selectedFilter();
                  const count = () => allStaffList().filter((s) => s.toko_id === st.id).length;
                  return (
                    <button
                      type="button"
                      class={`role-tab-btn ${isSel() ? "active" : ""}`}
                      style="padding: 6px 12px; border-radius: 8px; font-size: 12px;"
                      onClick={() => setSelectedFilter(st.id)}
                    >
                      <strong>{st.name} ({count()})</strong>
                    </button>
                  );
                }}
              </For>
            </div>
          </div>
        </Show>

        {/* Staff List */}
        <div class="staff-list">
          <Show
            when={!loading()}
            fallback={<div class="empty-staff-box">Memuat data staff toko...</div>}
          >
            <Show
              when={filteredStaff().length > 0}
              fallback={
                <div class="empty-staff-box" style="padding: 28px 16px;">
                  <strong class="staff-title" style="display: block; margin-bottom: 4px;">
                    {selectedFilter() === "all"
                      ? "Belum Ada Akun Staff Terdaftar"
                      : `Belum Ada Staff di ${getStoreName(selectedFilter())}`}
                  </strong>
                  <p style="margin: 0 0 14px; font-size: 12px; color: #64748b;">
                    Tambahkan akun staf agar karyawan Anda dapat login mandiri dan melayani penjualan kasir.
                  </p>
                  <button
                    type="button"
                    class="btn-tambah-staff"
                    onClick={handleOpenAddModal}
                    disabled={stores().length === 0}
                  >
                    + Buat Akun Staff Sekarang
                  </button>
                </div>
              }
            >
              <For each={filteredStaff()}>
                {(stf) => (
                  <div class="staff-card-item" style="padding: 12px 14px; flex-wrap: wrap; gap: 12px;">
                    <div class="staff-avatar" style="width: 42px; height: 42px; font-size: 14px; font-weight: 700; background: #0b6644; color: white; display: flex; align-items: center; justify-content: center; border-radius: 50%;">
                      {stf.fullname ? stf.fullname.slice(0, 2).toUpperCase() : "ST"}
                    </div>
                    <div class="staff-info" style="min-width: 180px;">
                      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <strong class="staff-name" style="font-size: 14.5px;">{stf.fullname}</strong>
                        <span class="badge-shift-tag" style="font-size: 10.5px;">
                          Shift {stf.shift || "Pagi"}
                        </span>
                        <span class="staff-status-badge">
                          {stf.status || "Aktif"}
                        </span>
                      </div>
                      <span class="staff-meta" style="font-size: 12px; margin-top: 2px; display: block;">
                        @{stf.username} {stf.phone && stf.phone !== "-" ? `• ${stf.phone}` : ""}
                      </span>
                      <div class="staff-store-badge">
                        <span>Ditugaskan di:</span>
                        <strong>{stf.toko_name || getStoreName(stf.toko_id)}</strong>
                      </div>
                    </div>

                    <div style="display: flex; align-items: center; gap: 8px; margin-left: auto;">
                      <button
                        type="button"
                        class="btn-reassign-staff"
                        onClick={() => handleOpenReassignModal(stf)}
                        title="Pindahkan penugasan staff ke toko cabang lain"
                      >
                        Pindah Toko
                      </button>
                    </div>
                  </div>
                )}
              </For>
            </Show>
          </Show>
        </div>
      </section>

      {/* MODAL 1: Tambah Akun Staff Baru */}
      <Show when={showAddModal()}>
        <div class="wb-modal-backdrop" onClick={() => setShowAddModal(false)}>
          <form
            class="wb-modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateStaff}
          >
            <div class="wb-modal-header">
              <h3>Tambah Akun Staff Baru</h3>
              <button
                type="button"
                class="modal-close-btn"
                onClick={() => setShowAddModal(false)}
              >
                ✕
              </button>
            </div>

            <div class="inline-form">
              {/* Pilihan Toko Penugasan */}
              <div class="form-field-group">
                <label class="form-field-label">Pilih Warung/Toko Penugasan *</label>
                <select
                  value={addStaffTokoId()}
                  onChange={(e) => setAddStaffTokoId(e.currentTarget.value)}
                  required
                >
                  <For each={stores()}>
                    {(st) => (
                      <option value={st.id}>
                        {st.name} ({st.address || "Pusat"})
                      </option>
                    )}
                  </For>
                </select>
                <span style="font-size: 11px; color: #64748b; margin-top: 2px;">
                  Staff akan ditugaskan melayani transaksi dan kasbon di cabang ini.
                </span>
              </div>

              <div class="form-field-group">
                <label class="form-field-label">Nama Lengkap Staff *</label>
                <input
                  type="text"
                  placeholder="cth: Budi Santoso / Siti Rahayu"
                  value={staffName()}
                  onInput={(e) => setStaffName(e.currentTarget.value)}
                  required
                />
              </div>

              <div class="inline-form-row">
                <div class="form-field-group">
                  <label class="form-field-label">Username Login *</label>
                  <input
                    type="text"
                    placeholder="cth: staff_siti"
                    value={staffUsername()}
                    onInput={(e) => setStaffUsername(e.currentTarget.value)}
                    required
                  />
                </div>

                <div class="form-field-group">
                  <label class="form-field-label">Kata Sandi Login *</label>
                  <input
                    type="password"
                    placeholder="Minimal 5 karakter"
                    value={staffPassword()}
                    onInput={(e) => setStaffPassword(e.currentTarget.value)}
                    required
                  />
                </div>
              </div>

              <div class="inline-form-row">
                <div class="form-field-group">
                  <label class="form-field-label">Nomor WhatsApp / HP</label>
                  <input
                    type="tel"
                    placeholder="0812-xxxx-xxxx"
                    value={staffPhone()}
                    onInput={(e) => setStaffPhone(e.currentTarget.value)}
                  />
                </div>

                <div class="form-field-group">
                  <label class="form-field-label">Shift Kerja</label>
                  <select
                    value={staffShift()}
                    onChange={(e) => setStaffShift(e.currentTarget.value as any)}
                  >
                    <option value="Pagi">Shift Pagi</option>
                    <option value="Siang">Shift Siang</option>
                    <option value="Malam">Shift Malam</option>
                    <option value="Full Time">Full Time</option>
                  </select>
                </div>
              </div>

              <div class="role-feature-hint" style="background: #f0fdf4; border-color: #bbf7d0; color: #166534;">
                <strong>Otentikasi Mandiri:</strong> Akun staff ini dapat langsung login di halaman Masuk dengan Username dan Kata Sandi yang Anda buat di atas.
              </div>
            </div>

            <div class="wb-modal-footer">
              <button
                type="button"
                class="btn-secondary-sm"
                onClick={() => setShowAddModal(false)}
              >
                Batal
              </button>
              <button
                type="submit"
                class="simpan-kasbon-btn"
                disabled={isSubmitting()}
              >
                {isSubmitting() ? "Menyimpan..." : "Daftarkan Staff"}
              </button>
            </div>
          </form>
        </div>
      </Show>

      {/* MODAL 2: Pindah Toko / Reassign Penugasan Staff */}
      <Show when={showReassignModal()}>
        <div class="wb-modal-backdrop" onClick={() => setShowReassignModal(false)}>
          <form
            class="wb-modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveReassign}
          >
            <div class="wb-modal-header">
              <h3>Pindah Penugasan Toko Staff</h3>
              <button
                type="button"
                class="modal-close-btn"
                onClick={() => setShowReassignModal(false)}
              >
                ✕
              </button>
            </div>

            <div class="inline-form">
              <div class="staff-info-box" style="padding: 10px 12px; border-radius: 10px; margin-bottom: 6px;">
                <span style="font-size: 11px; color: #64748b; font-weight: 700; display: block;">KARYAWAN:</span>
                <strong class="staff-title" style="font-size: 14px;">{reassignTargetStaff()?.fullname}</strong>
                <span style="font-size: 12px; color: #64748b; display: block;">@{reassignTargetStaff()?.username}</span>
              </div>

              <div class="form-field-group">
                <label class="form-field-label">Pindahkan ke Warung/Toko *</label>
                <select
                  value={reassignTokoId()}
                  onChange={(e) => setReassignTokoId(e.currentTarget.value)}
                  required
                >
                  <For each={stores()}>
                    {(st) => (
                      <option value={st.id}>
                        {st.name} {st.id === reassignTargetStaff()?.toko_id ? "(Saat ini)" : ""}
                      </option>
                    )}
                  </For>
                </select>
              </div>

              <div class="form-field-group">
                <label class="form-field-label">Shift Kerja di Toko Baru</label>
                <select
                  value={reassignShift()}
                  onChange={(e) => setReassignShift(e.currentTarget.value)}
                >
                  <option value="Pagi">Shift Pagi</option>
                  <option value="Siang">Shift Siang</option>
                  <option value="Malam">Shift Malam</option>
                  <option value="Full Time">Full Time</option>
                </select>
              </div>

              <div class="role-feature-hint">
                ℹ️ Saat staf ini login berikutnya, sistem otomatis mengarahkan akses kasir POS ke toko yang baru dipilih.
              </div>
            </div>

            <div class="wb-modal-footer">
              <button
                type="button"
                class="btn-secondary-sm"
                onClick={() => setShowReassignModal(false)}
              >
                Batal
              </button>
              <button
                type="submit"
                class="simpan-kasbon-btn"
                disabled={isReassigning()}
              >
                {isReassigning() ? "Memindahkan..." : "Simpan Perpindahan"}
              </button>
            </div>
          </form>
        </div>
      </Show>
    </div>
  );
}
