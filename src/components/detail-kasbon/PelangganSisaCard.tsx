import { Accessor } from "solid-js";
import { CustomerKasbon, formatRupiah } from "../../store/kasbonStore";

interface PelangganSisaCardProps {
  customer: Accessor<CustomerKasbon>;
  paidPercent: Accessor<number>;
  remainPercent: Accessor<number>;
}

export function PelangganSisaCard(props: PelangganSisaCardProps) {
  const cust = () => props.customer();

  return (
    <section class="wb-card detail-sisa-card">
      <div class="dsc-top-row">
        <span class="dsc-heading">SISA TAGIHAN KASBON</span>
        <span class="dsc-status-pill">
          {cust().activeKasbon > 0 ? "Belum Lunas" : "Sudah Lunas"}
        </span>
      </div>

      <div class="dsc-amount-row">
        <span class="dsc-main-amount">
          {formatRupiah(cust().activeKasbon)}
        </span>
        <span class="dsc-from-amount">
          dari {formatRupiah(cust().totalInitialKasbon)}
        </span>
      </div>

      {/* Dual Progress Bar */}
      <div class="dsc-dual-bar">
        <div
          class="dsc-bar-paid"
          style={{ width: `${Math.max(8, props.paidPercent())}%` }}
        />
        <div
          class="dsc-bar-remain"
          style={{ width: `${Math.max(8, props.remainPercent())}%` }}
        />
      </div>

      <div class="dsc-legend-row">
        <div class="dsc-legend-item legend-paid">
          <span class="legend-dot dot-green" />
          <span>
            Sudah Dicicil: {formatRupiah(cust().paidCicilan)} (
            {props.paidPercent()}%)
          </span>
        </div>
        <div class="dsc-legend-item legend-remain">
          <span class="legend-dot dot-amber" />
          <span>
            Tersisa: {formatRupiah(cust().activeKasbon)} ({props.remainPercent()}%)
          </span>
        </div>
      </div>

      {/* 2 Metric Boxes */}
      <div class="dsc-metrics-grid">
        <div class="dsc-metric-box">
          <div class="dsc-metric-label">Total Belanja Kasbon</div>
          <div class="dsc-metric-val">
            {formatRupiah(cust().totalInitialKasbon)}
          </div>
        </div>
        <div class="dsc-metric-box">
          <div class="dsc-metric-label">Terakhir Dicicil</div>
          <div class="dsc-metric-val val-green">
            {cust().lastCicilLabel}
          </div>
        </div>
      </div>
    </section>
  );
}
