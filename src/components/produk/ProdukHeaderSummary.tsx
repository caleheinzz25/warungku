import { Accessor } from "solid-js";
import { InventoryProduct } from "../../store/kasbonStore";
import { useI18n } from "../../i18n";

interface ProdukHeaderSummaryProps {
  products: Accessor<InventoryProduct[]>;
  criticalProducts: Accessor<InventoryProduct[]>;
  assetDisplay: Accessor<string>;
  isSyncing?: Accessor<boolean>;
  onRefresh?: () => void;
  onOpenAddModal: () => void;
  onMainScan: () => void;
  onFilterCritical: () => void;
}

export function ProdukHeaderSummary(props: ProdukHeaderSummaryProps) {
  const { t } = useI18n();

  return (
    <section class="wb-card inventaris-hero-card">
      <div class="inv-top-row">
        <div class="inv-title-left">
          <div class="inv-icon-box">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 9.5L12 4l9 5.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z"
                stroke="#0b6644"
                stroke-width="2"
                stroke-linejoin="round"
              />
              <rect
                x="9"
                y="13"
                width="6"
                height="8"
                stroke="#0b6644"
                stroke-width="2"
              />
            </svg>
          </div>
          <h1 class="inv-heading">
            {t("produk.title")}
          </h1>
        </div>

        <div class="sinkron-pill">
          <span class="sinkron-dot" />
          <span>{props.isSyncing?.() ? t("produk.syncing") : t("produk.sync")}</span>
        </div>
      </div>

      {/* 3 Stats Grid */}
      <div class="inv-stats-grid">
        <div class="inv-stat-box">
          <div class="inv-stat-label">{t("produk.totalSku")}</div>
          <div class="inv-stat-val-row">
            <span class="inv-stat-num">{props.products().length}</span>
            <span class="inv-stat-unit">{t("produk.itemUnit")}</span>
          </div>
        </div>

        <div class="inv-stat-box stat-kritis">
          <div class="inv-stat-label label-kritis">
            <span class="dot-kritis" />
            {t("produk.criticalStock")}
          </div>
          <div class="inv-stat-val-row">
            <span class="inv-stat-num num-kritis">
              {props.criticalProducts().length}
            </span>
            <span class="inv-stat-unit unit-kritis">{t("produk.itemCount")}</span>
          </div>
        </div>

        <div class="inv-stat-box">
          <div class="inv-stat-label">{t("produk.estAsset")}</div>
          <div class="inv-stat-val-row">
            <span class="inv-stat-rp">Rp</span>
            <span class="inv-stat-num num-aset">{props.assetDisplay()}</span>
          </div>
        </div>
      </div>

      {/* 2 Action Buttons */}
      <div class="inv-cta-grid">
        <button
          type="button"
          class="inv-btn-tambah"
          onClick={props.onOpenAddModal}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" />
            <path
              d="M12 8v8M8 12h8"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
          <span>
            {t("produk.addNew")}
          </span>
        </button>

        <button
          type="button"
          class="inv-btn-scan"
          onClick={props.onMainScan}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M4 7V5a1 1 0 0 1 1-1h2M4 17v2a1 1 0 0 0 1 1h2M18 4h2a1 1 0 0 1 1 1v2M18 20h2a1 1 0 0 0 1-1v-2"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
            <line x1="9" y1="7" x2="9" y2="17" stroke="currentColor" stroke-width="2" />
            <line x1="12" y1="7" x2="12" y2="17" stroke="currentColor" stroke-width="2" />
            <line x1="15" y1="7" x2="15" y2="17" stroke="currentColor" stroke-width="2" />
          </svg>
          <span>{t("produk.scanBarcode")}</span>
        </button>
      </div>

      {/* Daftar Kulakan Pasar Banner */}
      <div class="inv-kulakan-banner">
        <div class="inv-kulakan-left">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
            <path
              d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"
              stroke="#9a3412"
              stroke-width="2"
            />
            <line x1="3" y1="6" x2="21" y2="6" stroke="#9a3412" stroke-width="2" />
            <path d="M16 10a4 4 0 0 1-8 0" stroke="#9a3412" stroke-width="2" />
          </svg>
          <span>
            {t("produk.needKulak")} ({props.criticalProducts().length} {t("produk.itemCount")})
          </span>
        </div>

        <button
          type="button"
          class="inv-lihat-list-btn"
          onClick={props.onFilterCritical}
        >
          {t("kasbon.detail")}
        </button>
      </div>
    </section>
  );
}
