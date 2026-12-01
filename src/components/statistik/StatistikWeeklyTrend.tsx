import { Accessor, For, Setter, Show } from "solid-js";
import { formatRupiah } from "../../store/kasbonStore";
import { DayTrend } from "../../types/statistik";

interface StatistikWeeklyTrendProps {
  weeklyTrend: Accessor<DayTrend[]>;
  selectedDay: Accessor<DayTrend>;
  setSelectedDay: Setter<DayTrend>;
}

export function StatistikWeeklyTrend(props: StatistikWeeklyTrendProps) {
  return (
    <section class="stat-white-card">
      <div class="tren-header">
        <div class="tren-title-col">
          <h2 class="swc-title">Tren Penjualan Mingguan</h2>
          <p class="swc-subtitle">Porsi Kasir Tunai/QRIS vs Catat Kasbon</p>
        </div>

        <div class="tren-legend">
          <span class="legend-item">
            <i class="legend-sq green" />
            Tunai/QRIS
          </span>
          <span class="legend-item">
            <i class="legend-sq orange" />
            Kasbon
          </span>
        </div>
      </div>

      {/* Peak Highlight Bar */}
      <div class="tren-peak-banner">
        <div class="tpb-left">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="#0b6644" stroke-width="2" />
            <path d="M9 12l2 2 4-4" stroke="#0b6644" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>
            Puncak Belanja:{" "}
            <strong class="tpb-strong">
              {props.selectedDay().fullDay} ({formatRupiah(props.selectedDay().totalAmount)})
            </strong>
          </span>
        </div>
        <span class="tpb-right">Awal Bulan</span>
      </div>

      {/* Stacked Bar Chart */}
      <div class="tren-chart-area">
        <div class="tren-gridlines" aria-hidden="true">
          <div class="tren-grid-line" />
          <div class="tren-grid-line" />
          <div class="tren-grid-line" />
        </div>

        <div class="tren-bars-row">
          <For each={props.weeklyTrend()}>
            {(item) => {
              const isSelected = () => props.selectedDay().day === item.day;
              return (
                <button
                  type="button"
                  class={`tren-bar-col ${
                    item.isPeak || isSelected() ? "is-peak" : ""
                  }`}
                  onClick={() => props.setSelectedDay(item)}
                >
                  <div class="tren-bar-track">
                    <Show when={item.isPeak}>
                      <span class="tren-peak-dot" />
                    </Show>
                    <div
                      class="tren-seg-kasbon"
                      style={{ height: `${item.kasbonHeight}px` }}
                    />
                    <div
                      class="tren-seg-tunai"
                      style={{ height: `${item.tunaiHeight}px` }}
                    />
                  </div>
                  <span
                    class={`tren-day-label ${
                      item.isPeak || isSelected() ? "peak-label" : ""
                    }`}
                  >
                    {item.day}
                  </span>
                </button>
              );
            }}
          </For>
        </div>
      </div>
    </section>
  );
}
