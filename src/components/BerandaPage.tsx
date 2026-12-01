import { createMemo, Show, For } from "solid-js";
import { Link, useNavigate } from "@tanstack/solid-router";
import { useKasbonStore, formatRupiah } from "../store/kasbonStore";
import { useI18n } from "../i18n";
import { isOwnerAccess } from "../types";

export default function BerandaPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const {
    currentUser,
    currentTokoName,
    customers,
    inventoryProducts,
    kasirSales,
    totalPiutang,
    activeCount,
    overdueCount,
    mendekatiCount,
  } = useKasbonStore();

  // Tanggal Hari Ini dalam Bahasa Indonesia
  const todayFormatted = createMemo(() => {
    const now = new Date();
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(now);
  });

  // Penjualan Kasir Hari Ini
  const todaySales = createMemo(() => {
    const sales = kasirSales();
    const totalOmzet = sales.reduce((sum, s) => sum + (s.totalBelanja || 0), 0);
    const txCount = sales.length;
    return {
      totalOmzet,
      txCount,
    };
  });

  // Barang Stok Kritis (Stok <= minSafeStock)
  const lowStockItems = createMemo(() => {
    return inventoryProducts().filter(
      (p) => (p.stock ?? 0) <= (p.minSafeStock ?? 5)
    );
  });

  // Pelanggan dengan Kasbon Mendesak
  const urgentKasbon = createMemo(() => {
    return customers()
      .filter((c) => c.activeKasbon > 0)
      .sort((a, b) => {
        if (a.dueStatus === "lewat" && b.dueStatus !== "lewat") return -1;
        if (b.dueStatus === "lewat" && a.dueStatus !== "lewat") return 1;
        if (a.dueStatus === "mendekati" && b.dueStatus === "aman") return -1;
        return b.activeKasbon - a.activeKasbon;
      })
      .slice(0, 3);
  });

  // Transaksi Penjualan Terakhir (3 transaksi)
  const recentTransactions = createMemo(() => {
    return kasirSales().slice(0, 3);
  });

  return (
    <div class="beranda-page-container" style="display: flex; flex-direction: column; gap: 14px; padding-bottom: 24px;">
      {/* 1. HERO BANNER: Salam & Info Toko */}
      <section
        class="wb-card"
        style="background: linear-gradient(135deg, #0b6644 0%, #064e3b 100%); color: white; border: none; padding: 18px 16px; border-radius: 16px; box-shadow: 0 4px 14px rgba(11, 102, 68, 0.18);"
      >
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
          <div>
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
              <span
                style="font-size: 11px; font-weight: 700; background: rgba(255, 255, 255, 0.2); padding: 2px 8px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.5px;"
              >
                {isOwnerAccess(currentUser()?.role) ? "Pemilik" : "Staff Kasir"}
              </span>
              <span style="font-size: 12px; color: #a7f3d0;">
                {todayFormatted()}
              </span>
            </div>
            <h1 style="font-size: 20px; font-weight: 800; margin: 0; line-height: 1.3;">
              {t("beranda.halo")}, {currentUser()?.fullname || "Sahabat Warung"}!
            </h1>
            <p style="font-size: 13px; color: #d1fae5; margin: 2px 0 0;">
              {t("beranda.ready")} <strong>{currentTokoName()}</strong>
            </p>
          </div>
        </div>

        {/* Quick Mini Stats Bar */}
        <div
          style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; background: rgba(0, 0, 0, 0.15); border-radius: 12px; padding: 10px;"
        >
          <div style="text-align: center;">
            <span style="font-size: 11px; color: #a7f3d0; display: block;">{t("beranda.omset")}</span>
            <strong style="font-size: 13.5px; font-weight: 700; color: #ffffff;">
              {formatRupiah(todaySales().totalOmzet)}
            </strong>
          </div>
          <div style="text-align: center; border-left: 1px solid rgba(255, 255, 255, 0.15); border-right: 1px solid rgba(255, 255, 255, 0.15);">
            <span style="font-size: 11px; color: #a7f3d0; display: block;">{t("beranda.piutang")}</span>
            <strong style="font-size: 13.5px; font-weight: 700; color: #ffffff;">
              {formatRupiah(totalPiutang())}
            </strong>
          </div>
          <div style="text-align: center;">
            <span style="font-size: 11px; color: #a7f3d0; display: block;">{t("beranda.stokKritis")}</span>
            <strong style="font-size: 13.5px; font-weight: 700; color: {lowStockItems().length > 0 ? '#fca5a5' : '#ffffff'};">
              {lowStockItems().length} SKU
            </strong>
          </div>
        </div>
      </section>

      {/* 2. PINTASAN AKSI CEPAT (Quick Action Grid) */}
      <section class="wb-card" style="padding: 14px 12px;">
        <div style="margin-bottom: 12px;">
          <h2 class="beranda-section-title">
            {t("beranda.quickMenu")}
          </h2>
          <span style="font-size: 12px; color: #64748b;">{t("beranda.quickMenuSub")}</span>
        </div>

        <div class="beranda-quick-grid">
          {/* Kasir POS */}
          <Link
            to="/kasir"
            class="beranda-quick-link beranda-quick-kasir"
          >
            <div class="beranda-quick-icon-box">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" stroke-width="2"/>
                <line x1="6" y1="8" x2="10" y2="8" stroke="currentColor" stroke-width="2"/>
                <line x1="6" y1="12" x2="8" y2="12" stroke="currentColor" stroke-width="2"/>
                <rect x="14" y="8" width="4" height="4" stroke="currentColor" stroke-width="2"/>
              </svg>
            </div>
            <strong class="beranda-quick-label">{t("beranda.kasirPos")}</strong>
          </Link>

          {/* Produk / Sembako */}
          <Link
            to="/produk"
            class="beranda-quick-link beranda-quick-produk"
          >
            <div class="beranda-quick-icon-box">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" stroke="currentColor" stroke-width="2"/>
              </svg>
            </div>
            <strong class="beranda-quick-label">{t("beranda.produk")}</strong>
          </Link>

          {/* Buku Kasbon */}
          <Link
            to="/buku-kasbon"
            class="beranda-quick-link beranda-quick-kasbon"
          >
            <div class="beranda-quick-icon-box">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke="currentColor" stroke-width="2"/>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" stroke="currentColor" stroke-width="2"/>
              </svg>
            </div>
            <strong class="beranda-quick-label">{t("beranda.kasbon")}</strong>
          </Link>

          {/* Statistik (Khusus Pemilik) atau Catat Bon (Untuk Staff) */}
          <Show
            when={isOwnerAccess(currentUser()?.role)}
            fallback={
              <Link
                to="/catat-kasbon"
                class="beranda-quick-link beranda-quick-stat"
              >
                <div class="beranda-quick-icon-box">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                    <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                  </svg>
                </div>
                <strong class="beranda-quick-label">{t("beranda.catatBon")}</strong>
              </Link>
            }
          >
            <Link
              to="/profile/statistik"
              class="beranda-quick-link beranda-quick-stat"
            >
              <div class="beranda-quick-icon-box">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <line x1="18" y1="20" x2="18" y2="10" stroke="currentColor" stroke-width="2"/>
                  <line x1="12" y1="20" x2="12" y2="4" stroke="currentColor" stroke-width="2"/>
                  <line x1="6" y1="20" x2="6" y2="14" stroke="currentColor" stroke-width="2"/>
                </svg>
              </div>
              <strong class="beranda-quick-label">{t("beranda.statistik")}</strong>
            </Link>
          </Show>
        </div>
      </section>

      {/* 3. PERINGATAN KASBON JATUH TEMPO (Jika ada) */}
      <Show when={overdueCount() > 0 || mendekatiCount() > 0}>
        <section
          class="wb-card"
          style="background: #fff7ed; border: 1px solid #fed7aa; border-left: 4px solid #ea580c; border-radius: 14px; padding: 14px;"
        >
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <div>
              <strong style="color: #9a3412; font-size: 13.5px; display: block;">
                Pengingat Kasbon Warga
              </strong>
              <span style="color: #c2410c; font-size: 12px;">
                {overdueCount()} kasbon telah lewat tempo, {mendekatiCount()} mendekati tempo
              </span>
            </div>
            <Link
              to="/buku-kasbon"
              class="beranda-link-warn-overdue"
            >
              Cek Kasbon →
            </Link>
          </div>
        </section>
      </Show>

      {/* 4. PERINGATAN STOK MENIPIS (Jika ada) */}
      <Show when={lowStockItems().length > 0}>
        <section
          class="wb-card"
          style="background: #fef2f2; border: 1px solid #fecaca; border-left: 4px solid #dc2626; border-radius: 14px; padding: 14px;"
        >
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <div>
              <strong style="color: #991b1b; font-size: 13.5px; display: block;">
                Peringatan Stok Kulakan Pasar
              </strong>
              <span style="color: #b91c1c; font-size: 12px;">
                {lowStockItems().length} barang telah mencapai batas stok kritis (≤ 5)
              </span>
            </div>
            <Link
              to="/produk"
              class="beranda-link-warn-stock"
            >
              Kulak Sekarang →
            </Link>
          </div>

          <div style="display: flex; gap: 6px; overflow-x: auto; padding-top: 4px;">
            <For each={lowStockItems().slice(0, 4)}>
              {(item) => (
                <div
                  style="background: #ffffff; border: 1px solid #fca5a5; border-radius: 8px; padding: 6px 10px; font-size: 12px; white-space: nowrap; display: flex; align-items: center; gap: 6px;"
                >
                  <strong style="color: #0f172a;">{item.name}</strong>
                  <span style="color: #dc2626; font-weight: 700;">
                    Sisa {item.stock} {item.unit}
                  </span>
                </div>
              )}
            </For>
          </div>
        </section>
      </Show>

      {/* 5. AKTIVITAS PENJUALAN TERAKHIR */}
      <section class="wb-card" style="padding: 14px 16px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <div>
            <h2 class="beranda-section-title">
              {t("beranda.recentTx")}
            </h2>
            <span style="font-size: 12px; color: #64748b;">
              {t("beranda.recentTxSub")}
            </span>
          </div>
          <Show when={isOwnerAccess(currentUser()?.role)}>
            <Link
              to="/profile/statistik"
              class="beranda-action-link"
            >
              {t("beranda.viewReport")}
            </Link>
          </Show>
        </div>

        <Show
          when={recentTransactions().length > 0}
          fallback={
            <div class="beranda-empty-box">
              <strong class="beranda-empty-title">
                {t("beranda.noTx")}
              </strong>
              <p style="color: #64748b; font-size: 12px; margin: 4px 0 12px;">
                {t("beranda.noTxSub")}
              </p>
              <button
                type="button"
                class="simpan-kasbon-btn"
                onClick={() => navigate({ to: "/kasir" })}
                style="padding: 6px 16px; font-size: 12px; margin: 0 auto;"
              >
                {t("beranda.openKasir")}
              </button>
            </div>
          }
        >
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <For each={recentTransactions()}>
              {(tx) => (
                <div
                  class="beranda-list-row"
                >
                  <div style="display: flex; gap: 10px; align-items: center;">
                    <div
                      style="width: 34px; height: 34px; border-radius: 8px; background: #ecfdf5; color: #0b6644; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 12px;"
                    >
                      {tx.method === "qris" ? "QR" : "RP"}
                    </div>
                    <div>
                      <strong class="beranda-row-title">
                        {tx.invoiceNo || "Transaksi Kasir"}
                      </strong>
                      <span style="font-size: 11px; color: #64748b;">
                        {tx.time || "Hari ini"} • {tx.method === "qris" ? "QRIS" : "Tunai"}
                      </span>
                    </div>
                  </div>
                  <div style="text-align: right;">
                    <strong style="font-size: 13.5px; color: #0b6644; display: block;">
                      {formatRupiah(tx.totalBelanja)}
                    </strong>
                    <span style="font-size: 11px; color: #94a3b8;">
                      {tx.items?.length || 0} item
                    </span>
                  </div>
                </div>
              )}
            </For>
          </div>
        </Show>
      </section>

      {/* 6. DAFTAR KASBON TERBARU / MENDESAK */}
      <section class="wb-card" style="padding: 14px 16px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <div>
            <h2 class="beranda-section-title">
              {t("beranda.urgentKasbon")}
            </h2>
            <span style="font-size: 12px; color: #64748b;">
              {t("beranda.urgentKasbonSub")}
            </span>
          </div>
          <Link
            to="/buku-kasbon"
            class="beranda-action-link"
          >
            Buku Kasbon ({activeCount()}) →
          </Link>
        </div>

        <Show
          when={urgentKasbon().length > 0}
          fallback={
            <div class="beranda-empty-box" style="padding: 20px 12px;">
              <strong class="beranda-empty-title">
                {t("beranda.allSafe")}
              </strong>
              <span style="color: #64748b; font-size: 12px;">
                {t("beranda.allSafeSub")}
              </span>
            </div>
          }
        >
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <For each={urgentKasbon()}>
              {(cust) => (
                <div
                  class="beranda-list-row" style="cursor: pointer;"
                  onClick={() => navigate({ to: `/buku-kasbon/${cust.id}` })}
                >
                  <div style="display: flex; gap: 10px; align-items: center;">
                    <div
                      style={`width: 36px; height: 36px; border-radius: 10px; background: ${cust.avatarBg || '#e0e7ff'}; color: ${cust.avatarText || '#4338ca'}; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px;`}
                    >
                      {cust.initials || "TT"}
                    </div>
                    <div>
                      <strong class="beranda-row-title">
                        {cust.name}
                      </strong>
                      <span
                        style={`font-size: 11px; font-weight: 600; color: ${cust.dueStatus === 'lewat' ? '#dc2626' : cust.dueStatus === 'mendekati' ? '#d97706' : '#64748b'};`}
                      >
                        {cust.dueBadgeText || cust.dueDate || "Aman"}
                      </span>
                    </div>
                  </div>

                  <div style="text-align: right;">
                    <strong style="font-size: 13.5px; color: #b45309; display: block;">
                      {formatRupiah(cust.activeKasbon)}
                    </strong>
                    <span style="font-size: 11px; color: #94a3b8;">
                      Sisa Tagihan
                    </span>
                  </div>
                </div>
              )}
            </For>
          </div>
        </Show>
      </section>
    </div>
  );
}
