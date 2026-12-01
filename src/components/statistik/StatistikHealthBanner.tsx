import { Show, createMemo } from "solid-js";
import { formatRupiah, useKasbonStore } from "../../store/kasbonStore";

interface StatistikHealthBannerProps {
  onNavigateToProduk: () => void;
  onNavigateToKasbon?: () => void;
}

export function StatistikHealthBanner(props: StatistikHealthBannerProps) {
  const { totalPiutang, activeCount, inventoryProducts } = useKasbonStore();

  const lowestStockItem = createMemo(() => {
    const items = inventoryProducts().filter((i) => (i.stock ?? 0) <= (i.minSafeStock ?? 5));
    if (items.length === 0) return null;
    return [...items].sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0))[0];
  });

  const healthStatus = createMemo(() => {
    if (totalPiutang() === 0) return { label: "Sangat Aman", class: "stat-status-aman-pill" };
    if (totalPiutang() > 5000000) return { label: "Perhatian", class: "stat-status-warning-pill" };
    return { label: "Aman", class: "stat-status-aman-pill" };
  });

  return (
    <>
      {/* Kesehatan Piutang Kasbon Card */}
      <section class="stat-white-card">
        <div class="swc-header-row">
          <div class="swc-title-with-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                stroke="#0b6644"
                stroke-width="2"
                stroke-linejoin="round"
              />
              <path
                d="M12 9v6M9 12h6"
                stroke="#0b6644"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
            <h2 class="swc-title">Kesehatan Piutang Kasbon</h2>
          </div>
          <span class={healthStatus().class}>
            Status
            <br />
            {healthStatus().label}
          </span>
        </div>

        <Show
          when={totalPiutang() > 0}
          fallback={
            <p class="piutang-health-desc">
              Saat ini <strong>tidak ada piutang kasbon</strong> yang beredar.
              Seluruh transaksi dan catatan kasbon warung dalam keadaan bersih dan aman.
            </p>
          }
        >
          <p class="piutang-health-desc">
            Total piutang beredar saat ini <strong>{formatRupiah(totalPiutang())}</strong> dari{" "}
            <strong>{activeCount()} pelanggan</strong> aktif.
          </p>
        </Show>
      </section>

      {/* Rekomendasi Kulakan Cerdas Banner (Hanya muncul jika ada stok menipis) */}
      <Show when={lowestStockItem()}>
        {(item) => (
          <section
            class="stat-rekomendasi-banner"
            onClick={props.onNavigateToProduk}
          >
            <div class="srb-icon-box">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26A7 7 0 0 0 12 2z"
                  stroke="#0f172a"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
            <div class="srb-content">
              <div class="srb-title">Rekomendasi Kulakan Cerdas</div>
              <p class="srb-text">
                Stok <strong>{item().name}</strong> menipis (sisa {item().stock} {item().unit}), disarankan kulakan segera sebelum stok habis.
              </p>
            </div>
          </section>
        )}
      </Show>
    </>
  );
}
