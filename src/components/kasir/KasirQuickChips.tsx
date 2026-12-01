import { Accessor, For, Show } from "solid-js";
import { formatRupiah, SembakoItem } from "../../store/kasbonStore";
import { useI18n } from "../../i18n";
import {
  kasirCart as items,
  kasirItemSearch as itemSearch,
  setKasirItemSearch as setItemSearch,
  kasirSelectedCategory as selectedCategory,
  setKasirSelectedCategory as setSelectedCategory,
} from "../../store/uiState";

type CatalogItem = Omit<SembakoItem, "qty">;

interface KasirQuickChipsProps {
  catalog: Accessor<CatalogItem[]>;
  filteredCatalog: Accessor<CatalogItem[]>;
  getProductStock: (id: string) => number;
  onQuickAddItem: (catalogId: string) => void;
  onBarcodeScan: () => void;
}

export function KasirQuickChips(props: KasirQuickChipsProps) {
  const { t } = useI18n();
  return (
    <>
      {/* Search Sembako + Barcode Scanner */}
      <div class="sembako-search-row">
        <div class="sembako-search-input">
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
            placeholder={t("kasir.searchPlaceholder")}
            value={itemSearch()}
            onInput={(e) => setItemSearch(e.currentTarget.value)}
          />
        </div>
        <button
          type="button"
          class="barcode-btn"
          style="width: auto; padding: 0 14px; gap: 6px; color: #ffffff; font-weight: 700; font-size: 12px; display: inline-flex; align-items: center;"
          title="Scan Barcode Sembako"
          onClick={props.onBarcodeScan}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M4 7V5a1 1 0 0 1 1-1h2M4 17v2a1 1 0 0 0 1 1h2M18 4h2a1 1 0 0 1 1 1v2M18 20h2a1 1 0 0 0 1-1v-2"
              stroke="#ffffff"
              stroke-width="2"
              stroke-linecap="round"
            />
            <line x1="8" y1="7" x2="8" y2="17" stroke="#ffffff" stroke-width="2" />
            <line x1="12" y1="7" x2="12" y2="17" stroke="#ffffff" stroke-width="2" />
            <line x1="16" y1="7" x2="16" y2="17" stroke="#ffffff" stroke-width="2" />
          </svg>
          <span>{t("kasir.scanShort")}</span>
        </button>
      </div>

      {/* Category Pills */}
      <div class="quick-chips-row" style="margin: 8px 0 10px 0;">
        <button
          type="button"
          class={`filter-chip ${selectedCategory() === "semua" ? "active" : ""}`}
          onClick={() => setSelectedCategory("semua")}
        >
          {t("kasir.all")} ({props.catalog().length})
        </button>
        <button
          type="button"
          class={`filter-chip ${selectedCategory() === "pokok" ? "active" : ""}`}
          onClick={() => setSelectedCategory("pokok")}
        >
          {t("kasir.catStaple")}
        </button>
        <button
          type="button"
          class={`filter-chip ${selectedCategory() === "dapur" ? "active" : ""}`}
          onClick={() => setSelectedCategory("dapur")}
        >
          {t("kasir.catKitchen")}
        </button>
        <button
          type="button"
          class={`filter-chip ${selectedCategory() === "minuman" ? "active" : ""}`}
          onClick={() => setSelectedCategory("minuman")}
        >
          {t("kasir.catDrinks")}
        </button>
      </div>

      {/* Quick Chips Grid */}
      <div class="quick-chips-grid">
        <For
          each={props.filteredCatalog()}
          fallback={
            <div class="empty-catalog-text">
              Tidak ada produk yang cocok dengan pencarian
            </div>
          }
        >
          {(cat) => {
            const stock = () => props.getProductStock(cat.id);
            const inCart = () => items().find((it) => it.id === cat.id);
            const currentQty = () => inCart()?.qty ?? 0;
            const isOutOfStock = () => stock() <= 0;
            const isMaxReached = () => currentQty() >= stock();
            const isRedLine = () => stock() > 0 && stock() <= 5;

            return (
              <button
                type="button"
                class={`quick-chip-btn ${isOutOfStock() ? "chip-disabled" : ""} ${isRedLine() ? "chip-redline" : ""}`}
                disabled={isOutOfStock() || isMaxReached()}
                onClick={() => props.onQuickAddItem(cat.id)}
                title={
                  isOutOfStock()
                    ? "Stok Habis"
                    : isMaxReached()
                    ? `Maksimal stok tercapai (${stock()} ${cat.unit || "pcs"})`
                    : `Tambah ${cat.name}`
                }
              >
                <div class="quick-chip-name">{cat.name}</div>
                <div class="quick-chip-price">
                  {formatRupiah(cat.unitPrice)}
                  <Show when={cat.unit}>
                    <span class="quick-chip-unit">/{cat.unit}</span>
                  </Show>
                </div>
                <div class="quick-chip-stock">
                  <Show
                    when={!isOutOfStock()}
                    fallback={<span class="stock-badge stock-empty">Habis</span>}
                  >
                    <span
                      class={`stock-badge ${isRedLine() ? "stock-redline" : "stock-ok"}`}
                    >
                      {isRedLine() ? `Sisa ${stock()}` : `Sisa ${stock()}`}
                    </span>
                  </Show>
                  <Show when={currentQty() > 0}>
                    <span class="stock-cart-badge">{currentQty()} di nota</span>
                  </Show>
                </div>
              </button>
            );
          }}
        </For>
      </div>
    </>
  );
}
