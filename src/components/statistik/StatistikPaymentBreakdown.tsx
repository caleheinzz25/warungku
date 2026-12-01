import { Accessor } from "solid-js";
import { PeriodStats } from "../../types/statistik";

interface StatistikPaymentBreakdownProps {
  stats: Accessor<PeriodStats>;
}

export function StatistikPaymentBreakdown(props: StatistikPaymentBreakdownProps) {
  const currentStats = () => props.stats();

  return (
    <section class="stat-white-card">
      <div class="swc-header-row">
        <div>
          <h2 class="swc-title">Metode Pembayaran</h2>
          <p class="swc-subtitle">Arus perputaran uang di meja kasir</p>
        </div>
        <div class="stat-pie-icon-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M21.21 15.89A10 10 0 1 1 8 2.83"
              stroke="#334155"
              stroke-width="2"
              stroke-linecap="round"
            />
            <path
              d="M22 12A10 10 0 0 0 12 2v10z"
              stroke="#334155"
              stroke-width="2"
              stroke-linejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Multi-segment bar */}
      <div class="pay-method-bar">
        <div
          class="pmb-seg green"
          style={{ width: `${currentStats().tunaiPct}%` }}
        />
        <div
          class="pmb-seg blue"
          style={{ width: `${currentStats().qrisPct}%` }}
        />
        <div
          class="pmb-seg orange"
          style={{ width: `${currentStats().kasbonPct}%` }}
        />
      </div>

      {/* 3 Breakdown Pill Cards */}
      <div class="pay-method-cards">
        <div class="pmc-box">
          <div class="pmc-top">
            <span class="pmc-dot green" />
            <span>Tunai ({currentStats().tunaiPct}%)</span>
          </div>
          <div class="pmc-val dark">{currentStats().tunaiLabel}</div>
        </div>

        <div class="pmc-box">
          <div class="pmc-top">
            <span class="pmc-dot blue" />
            <span>QRIS ({currentStats().qrisPct}%)</span>
          </div>
          <div class="pmc-val dark">{currentStats().qrisLabel}</div>
        </div>

        <div class="pmc-box">
          <div class="pmc-top">
            <span class="pmc-dot orange" />
            <span>Kasbon ({currentStats().kasbonPct}%)</span>
          </div>
          <div class="pmc-val orange">{currentStats().kasbonLabel}</div>
        </div>
      </div>
    </section>
  );
}
