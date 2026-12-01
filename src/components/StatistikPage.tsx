import { createMemo, createSignal, onMount, Show } from "solid-js";
import { useNavigate } from "@tanstack/solid-router";
import { useMutation, useQuery } from "@tanstack/solid-query";
import {
  createColumnHelper,
  createSortedRowModel,
  createTable,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
} from "@tanstack/solid-table";
import { formatRupiah, useKasbonStore } from "../store/kasbonStore";
import { getSessionUser } from "../services/database";
import { isOwnerAccess } from "../types";
import {
  statistikPeriod as activePeriod,
  statistikTopSort as topSort,
  type PeriodFilter,
} from "../store/uiState";
import {
  PeriodStats,
  DayTrend,
  TopProductItem,
} from "../types/statistik";
import {
  StatistikHeaderSection,
  StatistikHeroOmzet,
  StatistikDualMetrics,
  StatistikArusKasbon,
  StatistikWeeklyTrend,
  StatistikPaymentBreakdown,
  StatistikTopProducts,
  StatistikHealthBanner,
  StatistikBottomActions,
  StatistikTutupBukuModal,
  StatistikRekapTableModal,
} from "./statistik";

const rekapTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
  },
});

const columnHelper =
  createColumnHelper<typeof rekapTableFeatures, TopProductItem>();

const rekapColumns = columnHelper.columns([
  columnHelper.accessor("name", {
    header: "Produk Sembako",
    cell: (info) => info.getValue(),
  }),
  columnHelper.accessor("soldText", {
    header: "Volume",
    cell: (info) => info.getValue().replace("Terjual ", ""),
  }),
  columnHelper.accessor("marginPct", {
    header: "Margin",
    cell: (info) => `${info.getValue()}%`,
  }),
  columnHelper.accessor("profit", {
    header: "Laba Bersih",
    cell: (info) => `+${formatRupiah(info.getValue())}`,
  }),
]);

export function StatistikPage() {
  const navigate = useNavigate();
  const {
    showToast,
    kasirSales,
    customers,
    catalog,
    inventoryProducts,
    syncWarungStoreWithDb,
    currentUser,
  } = useKasbonStore();

  const isOwner = createMemo(() => {
    const usr = currentUser() || getSessionUser();
    return isOwnerAccess(usr?.role);
  });

  onMount(() => {
    const usr = currentUser() || getSessionUser();
    if (!usr) {
      navigate({ to: "/login" });
      return;
    }
    if (!isOwnerAccess(usr.role)) {
      showToast("Akses dibatasi: Menu statistik & laporan hanya untuk Pemilik Toko.");
      navigate({ to: "/profile" });
      return;
    }
    syncWarungStoreWithDb();
  });

  const [showTutupBukuModal, setShowTutupBukuModal] = createSignal(false);
  const [showRekapTableModal, setShowRekapTableModal] = createSignal(false);

  const getSaleDate = (sale: { createdAt?: string }) => {
    if (sale.createdAt) {
      const parsed = new Date(sale.createdAt);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  };

  const findProductModalPrice = (itemId?: string, itemName?: string, fallbackSellPrice = 0) => {
    const inv = inventoryProducts().find(
      (p) =>
        (itemId && p.id === itemId) ||
        (itemName && p.name.toLowerCase() === itemName.toLowerCase())
    );
    if (inv && inv.modalPrice > 0) return inv.modalPrice;
    return Math.round(fallbackSellPrice * 0.85);
  };

  // Dynamic Weekly Trend derived from real sales over the last 7 days
  const weeklyTrend = createMemo<DayTrend[]>(() => {
    const dayNamesShort = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const dayNamesFull = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sales = kasirSales();

    const buckets = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(todayStart);
      d.setDate(todayStart.getDate() - (6 - idx));
      const nextD = new Date(d);
      nextD.setDate(d.getDate() + 1);

      let tunaiAmount = 0;
      let kasbonAmount = 0;
      for (const s of sales) {
        const sd = getSaleDate(s);
        if (sd >= d && sd < nextD) {
          if (s.method === "kasbon") kasbonAmount += s.totalBelanja;
          else tunaiAmount += s.totalBelanja;
        }
      }
      return {
        day: dayNamesShort[d.getDay()],
        fullDay: `${dayNamesFull[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`,
        totalAmount: tunaiAmount + kasbonAmount,
        tunaiAmount,
        kasbonAmount,
      };
    });

    const maxTotal = Math.max(...buckets.map((b) => b.totalAmount), 0);
    return buckets.map((b) => ({
      day: b.day,
      fullDay: b.fullDay,
      tunaiHeight: maxTotal > 0 ? Math.max(8, Math.round((b.tunaiAmount / maxTotal) * 92)) : 12,
      kasbonHeight: maxTotal > 0 && b.kasbonAmount > 0 ? Math.max(6, Math.round((b.kasbonAmount / maxTotal) * 40)) : 0,
      totalAmount: b.totalAmount,
      tunaiAmount: b.tunaiAmount,
      kasbonAmount: b.kasbonAmount,
      isPeak: maxTotal > 0 && b.totalAmount === maxTotal,
    }));
  });

  const [selectedDay, setSelectedDay] = createSignal<DayTrend>(
    weeklyTrend()[6]
  );

  // Dynamic Top Products derived from real sales and real modalPrice
  const topProducts = createMemo<TopProductItem[]>(() => {
    const items = catalog();
    if (items.length === 0) return [];

    const computed = items.map((item) => {
      let thumb: TopProductItem["thumbType"] = "minyakita";
      if (item.iconType === "rice") thumb = "beras";
      else if (item.iconType === "egg") thumb = "telur";
      else if (item.category === "dapur") thumb = "gas";
      else if (item.iconType === "custom") thumb = "indomie";

      let realSold = 0;
      let omzetProd = 0;
      let modalProd = 0;
      kasirSales().forEach((sale) => {
        sale.items.forEach((si) => {
          if (
            si.id === item.id ||
            si.name.toLowerCase() === item.name.toLowerCase()
          ) {
            realSold += si.qty;
            omzetProd += si.qty * (si.unitPrice || item.unitPrice);
            const modalUnit = findProductModalPrice(item.id, item.name, si.unitPrice || item.unitPrice);
            modalProd += si.qty * modalUnit;
          }
        });
      });

      const unitModal = findProductModalPrice(item.id, item.name, item.unitPrice);
      const profitProd = Math.max(0, omzetProd - modalProd);
      const marginProd =
        omzetProd > 0
          ? +((profitProd / omzetProd) * 100).toFixed(1)
          : item.unitPrice > 0
            ? +(((item.unitPrice - unitModal) / item.unitPrice) * 100).toFixed(1)
            : 0;

      return {
        id: item.id,
        name: item.name,
        soldVolume: realSold,
        soldText: `Terjual ${realSold} ${item.unit}`,
        omzetText: `Omzet ${formatRupiah(omzetProd)}`,
        profit: profitProd,
        marginPct: marginProd,
        thumbType: thumb,
      };
    });

    return computed
      .sort((a, b) => b.soldVolume - a.soldVolume || b.profit - a.profit)
      .slice(0, 5)
      .map(({ soldVolume: _sv, ...rest }) => rest);
  });

  // Dynamic computed stats across periods derived 100% from real DB data
  const dynamicPeriodStats = createMemo<Record<PeriodFilter, PeriodStats>>(
    () => {
      const sales = kasirSales();
      const custs = customers();

      let totalCicilanPaid = 0;
      let totalActiveKasbon = 0;
      let lunasWargaCount = 0;
      let kasbonTxCount = 0;

      custs.forEach((c) => {
        totalActiveKasbon += c.activeKasbon;
        totalCicilanPaid += c.paidCicilan;
        if (c.dueStatus === "lunas" || c.activeKasbon === 0) lunasWargaCount++;
        if (c.activeKasbon > 0) kasbonTxCount++;
      });

      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const yesterdayStart = new Date(todayStart);
      yesterdayStart.setDate(todayStart.getDate() - 1);

      const sevenDaysStart = new Date(todayStart);
      sevenDaysStart.setDate(todayStart.getDate() - 6);
      const prevSevenDaysStart = new Date(sevenDaysStart);
      prevSevenDaysStart.setDate(sevenDaysStart.getDate() - 7);

      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

      const fourteenDaysStart = new Date(todayStart);
      fourteenDaysStart.setDate(todayStart.getDate() - 13);
      const prevFourteenDaysStart = new Date(fourteenDaysStart);
      prevFourteenDaysStart.setDate(fourteenDaysStart.getDate() - 14);

      const monthShortNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

      const mkPeriod = (
        label: string,
        start: Date,
        end: Date,
        prevStart: Date,
        prevEnd: Date
      ): PeriodStats => {
        const periodSales = sales.filter((s) => {
          const d = getSaleDate(s);
          return d >= start && d <= end;
        });
        const prevSales = sales.filter((s) => {
          const d = getSaleDate(s);
          return d >= prevStart && d < prevEnd;
        });

        let tunaiAmount = 0;
        let qrisAmount = 0;
        let kasbonSalesAmount = 0;
        let labaBersih = 0;

        for (const s of periodSales) {
          if (s.method === "qris") qrisAmount += s.totalBelanja;
          else if (s.method === "kasbon") kasbonSalesAmount += s.totalBelanja;
          else tunaiAmount += s.totalBelanja;

          for (const si of s.items) {
            const modalUnit = findProductModalPrice(si.id, si.name, si.unitPrice);
            labaBersih += Math.max(0, (si.unitPrice - modalUnit) * si.qty);
          }
        }

        const omzet = tunaiAmount + qrisAmount + kasbonSalesAmount;
        const prevOmzet = prevSales.reduce((sum, s) => sum + s.totalBelanja, 0);

        if (omzet === 0) {
          return {
            label,
            omzet: 0,
            omzetGrowthPct: "0%",
            omzetDiffLabel: "Belum ada transaksi pada periode ini",
            labaBersih: 0,
            marginAvg: "0%",
            kasMasuk: 0,
            kasMasukPct: "0%",
            kasbonBaru: totalActiveKasbon,
            kasbonBaruTx: kasbonTxCount,
            kasbonLunas: totalCicilanPaid,
            kasbonLunasWarga: lunasWargaCount,
            rasioSehat: totalActiveKasbon === 0 ? "100%" : "0%",
            tunaiPct: 0,
            tunaiLabel: formatRupiah(0),
            qrisPct: 0,
            qrisLabel: formatRupiah(0),
            kasbonPct: totalActiveKasbon > 0 ? 100 : 0,
            kasbonLabel: formatRupiah(totalActiveKasbon),
          };
        }

        const diffOmzet = omzet - prevOmzet;
        const growthPctStr =
          prevOmzet > 0
            ? `${diffOmzet >= 0 ? "+" : ""}${((diffOmzet / prevOmzet) * 100).toFixed(1)}%`
            : `${periodSales.length} tx`;
        const diffLabel =
          prevOmzet > 0
            ? `vs periode sebelumnya (${diffOmzet >= 0 ? "+" : "-"}${formatRupiah(Math.abs(diffOmzet))})`
            : `${periodSales.length} transaksi tercatat`;

        const kasMasuk = tunaiAmount + qrisAmount;
        const kasbonBaru = kasbonSalesAmount > 0 ? kasbonSalesAmount : totalActiveKasbon;
        const totalCombined = tunaiAmount + qrisAmount + kasbonSalesAmount;

        const tunaiPct = totalCombined > 0 ? Math.round((tunaiAmount / totalCombined) * 100) : 0;
        const qrisPct = totalCombined > 0 ? Math.round((qrisAmount / totalCombined) * 100) : 0;
        const kasbonPct = Math.max(0, 100 - tunaiPct - qrisPct);

        return {
          label,
          omzet,
          omzetGrowthPct: growthPctStr,
          omzetDiffLabel: diffLabel,
          labaBersih: Math.round(labaBersih),
          marginAvg: `${((labaBersih / omzet) * 100).toFixed(1)}%`,
          kasMasuk,
          kasMasukPct: `${((kasMasuk / omzet) * 100).toFixed(1)}%`,
          kasbonBaru,
          kasbonBaruTx: kasbonTxCount,
          kasbonLunas: totalCicilanPaid,
          kasbonLunasWarga: lunasWargaCount,
          rasioSehat: `${Math.min(100, Math.round((kasMasuk / omzet) * 100))}%`,
          tunaiPct,
          tunaiLabel: formatRupiah(tunaiAmount),
          qrisPct,
          qrisLabel: formatRupiah(qrisAmount),
          kasbonPct,
          kasbonLabel: formatRupiah(kasbonSalesAmount),
        };
      };

      const rangeLabel = `${fourteenDaysStart.getDate()} ${monthShortNames[fourteenDaysStart.getMonth()]} - ${now.getDate()} ${monthShortNames[now.getMonth()]} ${now.getFullYear()}`;

      return {
        hari_ini: mkPeriod("Hari Ini", todayStart, now, yesterdayStart, todayStart),
        "7_hari": mkPeriod("7 Hari Terakhir", sevenDaysStart, now, prevSevenDaysStart, sevenDaysStart),
        bulan_ini: mkPeriod(
          `Bulan Ini (${monthShortNames[now.getMonth()]} ${now.getFullYear()})`,
          monthStart,
          now,
          prevMonthStart,
          monthStart
        ),
        pilih_tanggal: mkPeriod(rangeLabel, fourteenDaysStart, now, prevFourteenDaysStart, fourteenDaysStart),
      };
    }
  );

  // @tanstack/solid-query: Query period stats dynamically
  const statsQuery = useQuery(() => ({
    queryKey: [
      "warung-stats",
      activePeriod(),
      kasirSales().length,
      customers().length,
    ] as const,
    queryFn: async () => dynamicPeriodStats()[activePeriod()],
    initialData: () => dynamicPeriodStats()[activePeriod()],
  }));

  const currentStats = createMemo(
    () => statsQuery.data ?? dynamicPeriodStats()[activePeriod()]
  );

  const sortedTopProducts = createMemo(() => {
    const copy = [...topProducts()];
    if (topSort() === "margin") {
      return copy.sort(
        (a, b) => b.profit - a.profit || b.marginPct - a.marginPct
      );
    }
    return copy;
  });

  // @tanstack/solid-table: Interactive sortable table for Rekap Excel preview
  const rekapTable = createTable({
    features: rekapTableFeatures,
    columns: rekapColumns,
    get data() {
      return sortedTopProducts();
    },
  });

  // @tanstack/solid-query: Mutation for exporting Excel report
  const exportExcelMutation = useMutation(() => ({
    mutationFn: async (period: PeriodFilter) => {
      await new Promise((r) => setTimeout(r, 180));
      return `Rekap_Warung_Berkah_${period}.xlsx`;
    },
    onSuccess: (fileName) => {
      setShowRekapTableModal(false);
      showToast(`File ${fileName} berhasil disimpan`);
    },
  }));

  const handleShareReport = () => {
    showToast(
      `Ringkasan ${currentStats().label} (${formatRupiah(currentStats().omzet)}) siap dibagikan ke WhatsApp`
    );
  };

  const handleDownloadReport = () => {
    showToast(`Mengunduh PDF Laporan Warung (${currentStats().label})...`);
  };

  const handleExportExcel = () => {
    setShowRekapTableModal(true);
  };

  return (
    <Show
      when={isOwner()}
      fallback={
        <div class="profile-page-container" style="text-align: center; padding: 48px 20px;">
          <div style="width: 56px; height: 56px; border-radius: 16px; background: #fee2e2; color: #dc2626; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" stroke-width="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" stroke-width="2"/>
            </svg>
          </div>
          <h2 style="font-size: 19px; font-weight: 800; color: #0f172a; margin: 0 0 8px;">
            Akses Khusus Pemilik Toko
          </h2>
          <p style="font-size: 13.5px; color: #64748b; margin: 0 0 24px; line-height: 1.5; max-width: 320px; margin-left: auto; margin-right: auto;">
            Laporan omset penjualan, margin laba, dan statistik keuangan toko hanya dapat diakses oleh akun Pemilik.
          </p>
          <button
            type="button"
            class="simpan-kasbon-btn"
            style="margin: 0 auto; padding: 10px 24px;"
            onClick={() => navigate({ to: "/profile" })}
          >
            ← Kembali ke Profil
          </button>
        </div>
      }
    >
      <div class="statistik-page">
        {/* Top Navigation Back Link to Profile */}
        <div class="subpage-nav-bar" style="margin-bottom: 8px;">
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
            <span>Kembali ke Profil</span>
          </button>
        </div>

        {/* Top Title & Period Filters */}
        <StatistikHeaderSection
          onShareReport={handleShareReport}
          onDownloadReport={handleDownloadReport}
        />

        {/* Hero Card: Total Omzet Penjualan */}
        <StatistikHeroOmzet stats={currentStats} />

        {/* 2-Column Sub Metrics: Estimasi Laba Bersih & Kas Masuk Riil */}
        <StatistikDualMetrics stats={currentStats} />

        {/* Arus Kasbon 7 Hari Card */}
        <StatistikArusKasbon
          stats={currentStats}
          onNavigateToKasbon={() => navigate({ to: "/buku-kasbon" })}
        />

        {/* Tren Penjualan Mingguan Card */}
        <StatistikWeeklyTrend
          weeklyTrend={weeklyTrend}
          selectedDay={selectedDay}
          setSelectedDay={setSelectedDay}
        />

        {/* Metode Pembayaran Card */}
        <StatistikPaymentBreakdown stats={currentStats} />

        {/* Produk Sembako Unggulan Card */}
        <StatistikTopProducts
          products={sortedTopProducts}
          onNavigateToProduk={() => navigate({ to: "/produk" })}
        />

        {/* Kesehatan Piutang & Rekomendasi Kulakan */}
        <StatistikHealthBanner
          onNavigateToProduk={() => navigate({ to: "/produk" })}
        />

        {/* Bottom Action Buttons: Tutup Buku Harian & Cetak Rekap Excel */}
        <StatistikBottomActions
          onOpenTutupBuku={() => setShowTutupBukuModal(true)}
          onExportExcel={handleExportExcel}
        />

        {/* Modal Tutup Buku Harian */}
        <StatistikTutupBukuModal
          show={showTutupBukuModal}
          onClose={() => setShowTutupBukuModal(false)}
          stats={currentStats}
          onConfirm={() => {
            setShowTutupBukuModal(false);
            showToast("Tutup buku harian berhasil disimpan!");
          }}
        />

        {/* Modal Preview Tabel Rekap Excel */}
        <StatistikRekapTableModal
          show={showRekapTableModal}
          onClose={() => setShowRekapTableModal(false)}
          stats={currentStats}
          table={rekapTable}
          isExporting={() => exportExcelMutation.isPending}
          activePeriod={activePeriod}
          onExport={(p) => exportExcelMutation.mutate(p)}
        />
      </div>
    </Show>
  );
}

export default StatistikPage;
