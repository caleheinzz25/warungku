import { Accessor } from "solid-js";
import { formatRupiah } from "../../store/kasbonStore";
import { PeriodStats } from "../../types/statistik";

interface StatistikDualMetricsProps {
  stats: Accessor<PeriodStats>;
}

export function StatistikDualMetrics(props: StatistikDualMetricsProps) {
  const currentStats = () => props.stats();

  return (
    <section class="stat-dual-metrics">
      <div class="stat-metric-card">
        <div class="smc-header">
          <div class="smc-icon-box green">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="6" width="18" height="12" rx="2" stroke="#0b6644" stroke-width="2" />
              <path d="M7 12h10" stroke="#0b6644" stroke-width="2" stroke-linecap="round" />
            </svg>
          </div>
          <span class="smc-label">Estimasi Laba Bersih</span>
        </div>
        <div class="smc-value green">
          {formatRupiah(currentStats().labaBersih)}
        </div>
        <div class="smc-sub">
          <span class="smc-dot green" />
          <span>Margin rata-rata {currentStats().marginAvg}</span>
        </div>
      </div>

      <div class="stat-metric-card">
        <div class="smc-header">
          <div class="smc-icon-box blue">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path
                d="M20 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"
                stroke="#0284c7"
                stroke-width="2"
              />
              <circle cx="16.5" cy="13.5" r="1.5" fill="#0284c7" />
            </svg>
          </div>
          <span class="smc-label">Kas Masuk Riil</span>
        </div>
        <div class="smc-value dark">
          {formatRupiah(currentStats().kasMasuk)}
        </div>
        <div class="smc-sub">
          <span class="smc-dot blue" />
          <span>{currentStats().kasMasukPct} cair langsung</span>
        </div>
      </div>
    </section>
  );
}
