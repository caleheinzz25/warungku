import { Accessor } from "solid-js";
import {
  produkSearchQuery as searchQuery,
  setProdukSearchQuery as setSearchQuery,
  produkActiveFilter as activeFilter,
  setProdukActiveFilter as setActiveFilter,
} from "../../store/uiState";
import { useI18n } from "../../i18n";

interface ProdukFilterBarProps {
  totalCount: Accessor<number>;
  criticalCount: Accessor<number>;
  berasCount: Accessor<number>;
  dapurCount: Accessor<number>;
}

export function ProdukFilterBar(props: ProdukFilterBarProps) {
  const { t } = useI18n();

  return (
    <>
      {/* Search Box */}
      <div class="produk-search-box">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <circle cx="11" cy="11" r="7" stroke="#475569" stroke-width="2" />
          <path
            d="M20 20L16.5 16.5"
            stroke="#475569"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
        <input
          type="text"
          placeholder={t("produk.searchPlaceholder")}
          value={searchQuery()}
          onInput={(e) => setSearchQuery(e.currentTarget.value)}
        />
        <button
          type="button"
          class="search-clear-btn"
          aria-label="Bersihkan pencarian"
          onClick={() => setSearchQuery("")}
        >
          ✕
        </button>
      </div>

      {/* Category Filter Pills */}
      <div class="produk-filter-pills">
        <button
          type="button"
          class={`prod-pill ${activeFilter() === "semua" ? "active" : ""}`}
          onClick={() => setActiveFilter("semua")}
        >
          {t("produk.allCategories")} ({props.totalCount()})
        </button>

        <button
          type="button"
          class={`prod-pill pill-kritis ${
            activeFilter() === "kritis" ? "active" : ""
          }`}
          onClick={() => setActiveFilter("kritis")}
        >
          <span>{t("produk.criticalStock")} ({props.criticalCount()})</span>
        </button>

        <button
          type="button"
          class={`prod-pill ${activeFilter() === "beras" ? "active" : ""}`}
          onClick={() => setActiveFilter("beras")}
        >
          <span>{t("produk.catBeras")} ({props.berasCount()})</span>
        </button>

        <button
          type="button"
          class={`prod-pill ${activeFilter() === "dapur" ? "active" : ""}`}
          onClick={() => setActiveFilter("dapur")}
        >
          <span>{t("produk.catDapur")} ({props.dapurCount()})</span>
        </button>
      </div>
    </>
  );
}
