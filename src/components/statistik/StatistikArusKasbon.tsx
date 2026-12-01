import { Accessor } from "solid-js";
import { formatRupiah } from "../../store/kasbonStore";
import { PeriodStats } from "../../types/statistik";

interface StatistikArusKasbonProps {
  stats: Accessor<PeriodStats>;
  onNavigateToKasbon: () => void;
}

export function StatistikArusKasbon(props: StatistikArusKasbonProps) {
  const currentStats = () => props.stats();

  return (
    <section class="stat-white-card">
      <div class="swc-header-row">
        <div class="swc-title-with-icon">
          <div class="swc-icon-box amber">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <path
                d="M2 5h6a3 3 0 0 1 3 3v12a2.5 2.5 0 0 0-2.5-2.5H2V5zM22 5h-6a3 3 0 0 0-3 3v12a2.5 2.5 0 0 1 2.5-2.5H22V5z"
                stroke="#c2410c"
                stroke-width="2"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <span class="swc-title-sm">Arus Kasbon 7 Hari</span>
        </div>
        <span class="stat-amber-badge">
          Rasio Sehat: {currentStats().rasioSehat}
        </span>
      </div>

      <div class="arus-kasbon-grid">
        <div
          class="arus-kasbon-box"
          onClick={props.onNavigateToKasbon}
        >
          <div class="akb-top orange">
            <span>↗</span>
            <span>Kasbon Baru</span>
          </div>
          <div class="akb-val dark">
            {formatRupiah(currentStats().kasbonBaru)}
          </div>
          <div class="akb-sub">
            Dari {currentStats().kasbonBaruTx} transaksi warga
          </div>
        </div>

        <div
          class="arus-kasbon-box"
          onClick={props.onNavigateToKasbon}
        >
          <div class="akb-top green">
            <span>↙</span>
            <span>Kasbon Dilunasi</span>
          </div>
          <div class="akb-val green">
            {formatRupiah(currentStats().kasbonLunas)}
          </div>
          <div class="akb-sub">
            {currentStats().kasbonLunasWarga} warga bayar lunas
          </div>
        </div>
      </div>
    </section>
  );
}
