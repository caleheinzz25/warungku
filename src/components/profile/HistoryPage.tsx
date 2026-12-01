import { createSignal, onMount, For, Show, createMemo } from "solid-js";
import { useNavigate } from "@tanstack/solid-router";
import {
  getSessionUser,
  fetchStoreActivities,
  calculateStaffPerformance,
  fetchTokoStaff,
  fetchOwnerStores,
  type ActivityItem,
  type StaffPerformanceSummary,
} from "../../services/database";
import { formatRupiah } from "../../utils/formatters";
import { useKasbonStore } from "../../store/kasbonStore";
import { useI18n } from "../../i18n";
import { isOwnerAccess } from "../../types";

export default function HistoryPage() {
  const navigate = useNavigate();
  const { currentUser, currentTokoName, showToast } = useKasbonStore();
  const { t } = useI18n();

  const user = createMemo(() => currentUser() || getSessionUser());
  const isOwner = createMemo(() => isOwnerAccess(user()?.role));

  const [activities, setActivities] = createSignal<ActivityItem[]>([]);
  const [staffList, setStaffList] = createSignal<any[]>([]);
  const [loading, setLoading] = createSignal(true);

  // Filters
  const [selectedStaffFilter, setSelectedStaffFilter] = createSignal<string>("all");
  const [selectedActionFilter, setSelectedActionFilter] = createSignal<string>("all");
  const [selectedTimeFilter, setSelectedTimeFilter] = createSignal<"all" | "today" | "week">("all");

  const loadActivities = async () => {
    const usr = user();
    if (!usr) {
      navigate({ to: "/login" });
      return;
    }

    setLoading(true);
    try {
      const list = await fetchStoreActivities(usr.toko_id);
      setActivities(list);

      // Jika pemilik/admin, ambil juga daftar toko & staf untuk filter pemantauan
      if (isOwnerAccess(usr.role)) {
        const ownedStores = await fetchOwnerStores(usr.id);
        const targetTokoId = usr.toko_id || ownedStores[0]?.id;
        if (targetTokoId) {
          const staffs = await fetchTokoStaff(targetTokoId);
          setStaffList(staffs);
        }
      }
    } catch (e) {
      console.warn("Failed to load activities:", e);
      showToast("Gagal memuat riwayat aktivitas");
    } finally {
      setLoading(false);
    }
  };

  onMount(() => {
    loadActivities();
  });

  // Rekap performa staf (khusus pemilik)
  const staffSummaries = createMemo<StaffPerformanceSummary[]>(() => {
    if (!isOwner()) return [];
    return calculateStaffPerformance(activities());
  });

  // Filtered Activities
  const filteredActivities = createMemo(() => {
    let list = activities();

    // Filter Staf (Khusus Pemilik)
    if (isOwner() && selectedStaffFilter() !== "all") {
      list = list.filter(
        (a) =>
          a.user_id === selectedStaffFilter() ||
          a.user_name.toLowerCase() === selectedStaffFilter().toLowerCase()
      );
    }

    // Filter Aksi
    if (selectedActionFilter() !== "all") {
      list = list.filter((a) => {
        if (selectedActionFilter() === "pos_sale") return a.action_type === "pos_sale";
        if (selectedActionFilter() === "kasbon")
          return a.action_type === "kasbon_baru" || a.action_type === "kasbon_cicilan";
        if (selectedActionFilter() === "stok")
          return a.action_type === "stok_tambah" || a.action_type === "stok_update";
        if (selectedActionFilter() === "staff")
          return a.action_type === "staff_add" || a.action_type === "staff_reassign";
        return true;
      });
    }

    // Filter Waktu
    if (selectedTimeFilter() !== "all") {
      const now = new Date();
      list = list.filter((a) => {
        const itemDate = new Date(a.created_at);
        if (selectedTimeFilter() === "today") {
          return (
            itemDate.getDate() === now.getDate() &&
            itemDate.getMonth() === now.getMonth() &&
            itemDate.getFullYear() === now.getFullYear()
          );
        }
        if (selectedTimeFilter() === "week") {
          const diffMs = now.getTime() - itemDate.getTime();
          return diffMs <= 7 * 24 * 60 * 60 * 1000;
        }
        return true;
      });
    }

    return list;
  });

  // Helper formatting waktu
  const formatTimestamp = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoStr;
    }
  };

  // Helper badge aksi
  const getActionBadge = (actionType: string) => {
    switch (actionType) {
      case "pos_sale":
        return { label: "Kasir POS", bg: "#dcfce7", color: "#15803d" };
      case "kasbon_baru":
        return { label: "Kasbon Baru", bg: "#fef3c7", color: "#b45309" };
      case "kasbon_cicilan":
        return { label: "Setor Cicilan", bg: "#e0f2fe", color: "#0369a1" };
      case "stok_tambah":
      case "stok_update":
        return { label: "Stok Barang", bg: "#f3e8ff", color: "#7e22ce" };
      case "staff_add":
      case "staff_reassign":
        return { label: "Manajemen Staf", bg: "#f1f5f9", color: "#475569" };
      default:
        return { label: "Aktivitas", bg: "#f1f5f9", color: "#475569" };
    }
  };

  return (
    <div class="profile-page-container">
      {/* Top Navigation Bar */}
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

        <button
          type="button"
          class="btn-switch-store"
          style="padding: 6px 14px; font-size: 12px;"
          onClick={() => {
            loadActivities();
            showToast("Memperbarui riwayat aktivitas...");
          }}
        >
          {t("produk.sync")}
        </button>
      </div>

      {/* HEADER SECTION */}
      <header class="staff-header-hero" style="background: linear-gradient(135deg, #064e3b 0%, #059669 100%); padding: 18px 16px;">
        <div class="staff-hero-text">
          <div style="display: flex; align-items: center; gap: 8px;">
            <h1 style="color: white; font-size: 19px; font-weight: 800; margin: 0;">
              {t("history.title")}
            </h1>
            <span
              style={`padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; ${
                isOwner()
                  ? "background: #fef08a; color: #854d0e;"
                  : "background: #e0e7ff; color: #3730a3;"
              }`}
            >
              {isOwner() ? t("profile.ownerRole") : t("profile.staffRole")}
            </span>
          </div>
          <p style="color: #d1fae5; font-size: 12.5px; margin: 4px 0 0;">
            <Show
              when={isOwner()}
              fallback={`Merekam jejak transaksi & tugas kasir oleh ${user()?.fullname || "Anda"}`}
            >
              {t("history.subtitle")} ({currentTokoName()})
            </Show>
          </p>
        </div>
      </header>

      {/* KHUSUS PEMILIK: KARTU REKAP AKTIVITAS STAF */}
      <Show when={isOwner()}>
        <section class="wb-card">
          <div class="wb-card-header">
            <div class="wb-card-title-group">
              <div class="section-icon section-icon-green">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
                    stroke="#0b6644"
                    stroke-width="2"
                    stroke-linecap="round"
                  />
                  <circle cx="9" cy="7" r="4" stroke="#0b6644" stroke-width="2" />
                  <path
                    d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
                    stroke="#0b6644"
                    stroke-width="2"
                    stroke-linecap="round"
                  />
                </svg>
              </div>
              <div>
                <h2>Pantau Aktivitas Kasir &amp; Staf</h2>
                <p class="section-subtitle">
                  Kinerja transaksi dan pencatatan oleh karyawan bertugas
                </p>
              </div>
            </div>
          </div>

          {/* Grid Kinerja Staf */}
          <Show
            when={staffSummaries().length > 0}
            fallback={
              <div class="empty-staff-box" style="padding: 18px 14px;">
                <p style="margin: 0; font-size: 12.5px; color: #64748b;">
                  Belum ada aktivitas staf yang terekam hari ini.
                </p>
              </div>
            }
          >
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px; margin-top: 4px;">
              <For each={staffSummaries()}>
                {(s) => (
                  <div
                    class="hist-card" style="display: flex; flex-direction: column; gap: 8px;"
                  >
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                      <div style="display: flex; align-items: center; gap: 8px;">
                        <div
                          style="width: 32px; height: 32px; border-radius: 50%; background: #0b6644; color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px;"
                        >
                          {s.staffName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong class="hist-title">
                            {s.staffName}
                          </strong>
                          <span style="color: #64748b; font-size: 11px;">
                            Shift: {s.shift}
                          </span>
                        </div>
                      </div>
                      <span
                        style="background: #dcfce7; color: #166534; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 700;"
                      >
                        {s.totalTransactions} Transaksi
                      </span>
                    </div>

                    <div style="display: flex; justify-content: space-between; padding-top: 6px; border-top: 1px dashed #cbd5e1; font-size: 12px;">
                      <div>
                        <span style="color: #64748b; display: block; font-size: 10.5px;">Omzet Penjualan:</span>
                        <strong style="color: #0b6644; font-size: 13px;">{formatRupiah(s.totalOmzet)}</strong>
                      </div>
                      <Show when={s.totalCicilanReceived > 0}>
                        <div style="text-align: right;">
                          <span style="color: #64748b; display: block; font-size: 10.5px;">Cicilan Masuk:</span>
                          <strong style="color: #0369a1; font-size: 13px;">{formatRupiah(s.totalCicilanReceived)}</strong>
                        </div>
                      </Show>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </section>
      </Show>

      {/* FILTER & AUDIT TIMELINE */}
      <section class="wb-card">
        <div class="wb-card-header" style="flex-wrap: wrap; gap: 10px;">
          <div class="wb-card-title-group">
            <div class="section-icon section-icon-green">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="#0b6644" stroke-width="2" />
                <polyline points="12 6 12 12 16 14" stroke="#0b6644" stroke-width="2" />
              </svg>
            </div>
            <div>
              <h2>Log Riwayat Aktivitas</h2>
              <p class="section-subtitle">
                Menampilkan {filteredActivities().length} catatan aktivitas
              </p>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid #f1f5f9;">
          {/* Filter Staf (Khusus Pemilik) */}
          <Show when={isOwner() && staffList().length > 0}>
            <div style="display: flex; align-items: center; gap: 6px; overflow-x: auto; padding-bottom: 4px;">
              <span style="font-size: 12px; font-weight: 700; color: #475569; white-space: nowrap;">
                Staf:
              </span>
              <button
                type="button"
                style={`padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; white-space: nowrap; ${
                  selectedStaffFilter() === "all"
                    ? "background: #0b6644; color: white; border: 1px solid #0b6644;"
                    : "background: white; color: #475569; border: 1px solid #cbd5e1;"
                }`}
                onClick={() => setSelectedStaffFilter("all")}
              >
                Semua Staf
              </button>
              <For each={staffList()}>
                {(st) => (
                  <button
                    type="button"
                    style={`padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; white-space: nowrap; ${
                      selectedStaffFilter() === st.id || selectedStaffFilter() === st.fullname
                        ? "background: #0b6644; color: white; border: 1px solid #0b6644;"
                        : "background: white; color: #475569; border: 1px solid #cbd5e1;"
                    }`}
                    onClick={() => setSelectedStaffFilter(st.fullname)}
                  >
                    {st.fullname}
                  </button>
                )}
              </For>
            </div>
          </Show>

          {/* Filter Jenis Aksi & Waktu */}
          <div style="display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; flex-wrap: wrap;">
            <button
              type="button"
              style={`padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; white-space: nowrap; ${
                selectedActionFilter() === "all"
                  ? "background: #0f172a; color: white; border: 1px solid #0f172a;"
                  : "background: #f8fafc; color: #475569; border: 1px solid #cbd5e1;"
              }`}
              onClick={() => setSelectedActionFilter("all")}
            >
              Semua Jenis
            </button>
            <button
              type="button"
              style={`padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; white-space: nowrap; ${
                selectedActionFilter() === "pos_sale"
                  ? "background: #166534; color: white; border: 1px solid #166534;"
                  : "background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0;"
              }`}
              onClick={() => setSelectedActionFilter("pos_sale")}
            >
              Kasir POS
            </button>
            <button
              type="button"
              style={`padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; white-space: nowrap; ${
                selectedActionFilter() === "kasbon"
                  ? "background: #854d0e; color: white; border: 1px solid #854d0e;"
                  : "background: #fefce8; color: #854d0e; border: 1px solid #fef08a;"
              }`}
              onClick={() => setSelectedActionFilter("kasbon")}
            >
              Kasbon &amp; Cicilan
            </button>
            <span style="border-left: 1px solid #cbd5e1; margin: 0 4px;" />
            <button
              type="button"
              style={`padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; white-space: nowrap; ${
                selectedTimeFilter() === "all"
                  ? "background: #0b6644; color: white; border: 1px solid #0b6644;"
                  : "background: #f8fafc; color: #475569; border: 1px solid #cbd5e1;"
              }`}
              onClick={() => setSelectedTimeFilter("all")}
            >
              Semua Waktu
            </button>
            <button
              type="button"
              style={`padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; white-space: nowrap; ${
                selectedTimeFilter() === "today"
                  ? "background: #0b6644; color: white; border: 1px solid #0b6644;"
                  : "background: #f8fafc; color: #475569; border: 1px solid #cbd5e1;"
              }`}
              onClick={() => setSelectedTimeFilter("today")}
            >
              Hari Ini
            </button>
            <button
              type="button"
              style={`padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; white-space: nowrap; ${
                selectedTimeFilter() === "week"
                  ? "background: #0b6644; color: white; border: 1px solid #0b6644;"
                  : "background: #f8fafc; color: #475569; border: 1px solid #cbd5e1;"
              }`}
              onClick={() => setSelectedTimeFilter("week")}
            >
              7 Hari
            </button>
          </div>
        </div>

        {/* FEED AKTIVITAS TIMELINE */}
        <Show
          when={!loading()}
          fallback={
            <div class="empty-staff-box" style="padding: 30px;">
              <p style="font-size: 13px; color: #64748b;">
                Memuat riwayat aktivitas...
              </p>
            </div>
          }
        >
          <Show
            when={filteredActivities().length > 0}
            fallback={
              <div class="empty-staff-box" style="padding: 36px 16px;">
                <strong class="hist-title" style="margin-bottom: 4px; font-size: 14px;">
                  Belum Ada Riwayat Aktivitas
                </strong>
                <p style="margin: 0; font-size: 12.5px; color: #64748b; max-width: 300px; margin-left: auto; margin-right: auto;">
                  Aktivitas transaksi penjualan kasir, pencatatan kasbon, dan setoran cicilan akan tercatat otomatis di sini.
                </p>
              </div>
            }
          >
            <div style="display: flex; flex-direction: column; gap: 10px;">
              <For each={filteredActivities()}>
                {(act) => {
                  const badge = getActionBadge(act.action_type);
                  return (
                    <div
                      class="hist-card" style={`border-left: 4px solid ${badge.color}; transition: all 0.15s ease;`}
                    >
                      {/* Detail Aktivitas */}
                      <div>
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 4px;">
                          <div>
                            <strong class="hist-title" style="line-height: 1.3;">
                              {act.title}
                            </strong>
                            <div style="display: flex; align-items: center; gap: 6px; margin-top: 3px;">
                              <span
                                style="background: #f1f5f9; color: #475569; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600;"
                              >
                                {act.user_name}
                              </span>
                              <Show when={act.user_shift}>
                                <span
                                  style="color: #64748b; font-size: 11px;"
                                >
                                  • Shift {act.user_shift}
                                </span>
                              </Show>
                            </div>
                          </div>

                          <Show when={act.amount && act.amount > 0}>
                            <div style="text-align: right; flex-shrink: 0;">
                              <span
                                style="color: #0b6644; font-weight: 800; font-size: 13.5px; display: block;"
                              >
                                {formatRupiah(act.amount || 0)}
                              </span>
                            </div>
                          </Show>
                        </div>

                        <p style="margin: 0 0 6px; font-size: 12px; color: #475569; line-height: 1.4;">
                          {act.description}
                        </p>

                        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: #94a3b8;">
                          <span>{formatTimestamp(act.created_at)}</span>
                          <span
                            style={`padding: 1px 6px; border-radius: 4px; font-size: 10.5px; font-weight: 700; background: ${badge.bg}; color: ${badge.color};`}
                          >
                            {badge.label}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              </For>
            </div>
          </Show>
        </Show>
      </section>
    </div>
  );
}
