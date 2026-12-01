import { Accessor } from "solid-js";
import {
  bukuKasbonSearchQuery as searchQuery,
  setBukuKasbonSearchQuery as setSearchQuery,
  bukuKasbonActiveFilter as activeFilter,
  setBukuKasbonActiveFilter as setActiveFilter,
  bukuKasbonSortByUrgent as sortByUrgent,
  setBukuKasbonSortByUrgent as setSortByUrgent,
} from "../../store/uiState";
import { useI18n } from "../../i18n";

interface BukuKasbonFilterBarProps {
  activeCount: Accessor<number>;
  overdueCount: Accessor<number>;
  mendekatiCount: Accessor<number>;
  displayedCount: Accessor<number>;
}

export function BukuKasbonFilterBar(props: BukuKasbonFilterBarProps) {
  const { t } = useI18n();

  return (
    <>
      {/* White Search Box */}
      <div class="warga-search-box">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <circle cx="11" cy="11" r="7" stroke="#64748b" stroke-width="2" />
          <path
            d="M20 20L16.5 16.5"
            stroke="#64748b"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
        <input
          type="text"
          placeholder={t("kasbon.searchPlaceholder")}
          value={searchQuery()}
          onInput={(e) => setSearchQuery(e.currentTarget.value)}
        />
      </div>

      {/* Filter Pills */}
      <div class="warga-filter-pills">
        <button
          type="button"
          class={`warga-pill ${activeFilter() === "semua" ? "active" : ""}`}
          onClick={() => setActiveFilter("semua")}
        >
          <span>{t("kasbon.filterAll")}</span>
          <span class="warga-pill-count">{props.activeCount()}</span>
        </button>

        <button
          type="button"
          class={`warga-pill ${activeFilter() === "lewat" ? "active" : ""}`}
          onClick={() => setActiveFilter("lewat")}
        >
          <span class="pill-dot pill-dot-red" />
          <span>{t("kasbon.filterOverdue")}</span>
          <span class="pill-num-red">({props.overdueCount()})</span>
        </button>

        <button
          type="button"
          class={`warga-pill ${activeFilter() === "mendekati" ? "active" : ""}`}
          onClick={() => setActiveFilter("mendekati")}
        >
          <span class="pill-dot pill-dot-amber" />
          <span>{t("kasbon.filterUpcoming")}</span>
          <span class="pill-num-dark">({props.mendekatiCount()})</span>
        </button>
      </div>

      {/* Count & Sort Row */}
      <div class="warga-list-meta-row">
        <span class="warga-meta-count">
          {props.displayedCount()} {t("kasbon.activeReceivables")}
        </span>
        <button
          type="button"
          class="warga-sort-btn"
          onClick={() => setSortByUrgent(!sortByUrgent())}
        >
          <span>⇅</span>
          <span>
            {sortByUrgent() ? t("kasbon.sortUrgent") : "Nominal"}
          </span>
        </button>
      </div>
    </>
  );
}
