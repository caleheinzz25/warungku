import {
  statistikPeriod as activePeriod,
  setStatistikPeriod as setActivePeriod,
} from "../../store/uiState";
import { useI18n } from "../../i18n";

interface StatistikHeaderSectionProps {
  onShareReport: () => void;
  onDownloadReport: () => void;
}

export function StatistikHeaderSection(props: StatistikHeaderSectionProps) {
  const { t } = useI18n();

  return (
    <section class="stat-header-section">
      <div class="stat-header-top">
        <div class="stat-header-titles">
          <h1>{t("stats.title")}</h1>
          <p>{t("stats.subtitle")}</p>
        </div>
        <div class="stat-header-actions">
          <button
            type="button"
            class="stat-icon-btn-light"
            aria-label="Bagikan Laporan"
            onClick={props.onShareReport}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <circle cx="18" cy="5" r="3" stroke="currentColor" stroke-width="2" />
              <circle cx="6" cy="12" r="3" stroke="currentColor" stroke-width="2" />
              <circle cx="18" cy="19" r="3" stroke="currentColor" stroke-width="2" />
              <path
                d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
          </button>
          <button
            type="button"
            class="stat-icon-btn-green"
            aria-label="Unduh Laporan"
            onClick={props.onDownloadReport}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <path
                d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"
                stroke="#ffffff"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Period Filter Pills */}
      <div class="stat-period-pills">
        <button
          type="button"
          class={`stat-period-pill ${
            activePeriod() === "hari_ini" ? "active" : ""
          }`}
          onClick={() => setActivePeriod("hari_ini")}
        >
          {t("stats.todayRevenue")}
        </button>

        <button
          type="button"
          class={`stat-period-pill ${
            activePeriod() === "7_hari" ? "active" : ""
          }`}
          onClick={() => setActivePeriod("7_hari")}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2.1" />
            <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
          </svg>
          <span>{t("stats.weeklyTrend")}</span>
        </button>

        <button
          type="button"
          class={`stat-period-pill ${
            activePeriod() === "bulan_ini" ? "active" : ""
          }`}
          onClick={() => setActivePeriod("bulan_ini")}
        >
          Bulan Ini
        </button>

        <button
          type="button"
          class={`stat-period-pill ${
            activePeriod() === "pilih_tanggal" ? "active" : ""
          }`}
          onClick={() => setActivePeriod("pilih_tanggal")}
        >
          {t("history.filterDate")}
        </button>
      </div>
    </section>
  );
}
