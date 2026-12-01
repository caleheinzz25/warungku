import { Accessor } from "solid-js";
import { formatRupiah } from "../../store/kasbonStore";
import { PeriodStats } from "../../types/statistik";

interface StatistikHeroOmzetProps {
  stats: Accessor<PeriodStats>;
}

export function StatistikHeroOmzet(props: StatistikHeroOmzetProps) {
  const currentStats = () => props.stats();

  return (
    <section class="stat-omzet-hero-card">
      <div class="soh-top">
        <div class="soh-label-wrap">
          <div class="soh-icon-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <rect x="2" y="6" width="20" height="12" rx="2" stroke="#0b6644" stroke-width="2" />
              <circle cx="12" cy="12" r="2.5" stroke="#0b6644" stroke-width="2" />
            </svg>
          </div>
          <span class="soh-title">Total Omzet Penjualan</span>
        </div>

        <span class="soh-growth-pill">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
            <path
              d="M23 6l-9.5 9.5-5-5L1 18"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M17 6h6v6"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          {currentStats().omzetGrowthPct}
        </span>
      </div>

      <div class="soh-body">
        <div class="soh-amount-col">
          <div class="soh-amount-val">
            {formatRupiah(currentStats().omzet)}
          </div>
          <div class="soh-amount-sub">{currentStats().omzetDiffLabel}</div>
        </div>

        <div class="soh-mini-bars" aria-hidden="true">
          <span class="soh-bar b1" />
          <span class="soh-bar b2" />
          <span class="soh-bar b3" />
          <span class="soh-bar b4" />
          <span class="soh-bar b5 active" />
        </div>
      </div>
    </section>
  );
}
