import { Accessor, For, Show } from "solid-js";
import { InventoryProduct } from "../../store/kasbonStore";
import { useI18n } from "../../i18n";

interface ProdukMendesakSectionProps {
  criticalProducts: Accessor<InventoryProduct[]>;
  onOpenKulak: (prod: InventoryProduct) => void;
}

export function ProdukMendesakSection(props: ProdukMendesakSectionProps) {
  const { t } = useI18n();

  return (
    <Show when={props.criticalProducts().length > 0}>
      <div class="mendesak-section">
        <div class="mendesak-header">
          <div class="mendesak-title-group">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <path
                d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
                stroke="#b91c1c"
                stroke-width="2"
              />
              <line
                x1="12"
                y1="9"
                x2="12"
                y2="13"
                stroke="#b91c1c"
                stroke-width="2"
                stroke-linecap="round"
              />
              <circle cx="12" cy="17" r="1" fill="#b91c1c" />
            </svg>
            <h2>{t("produk.urgentSection")}</h2>
          </div>
          <span class="mendesak-count">{props.criticalProducts().length} {t("produk.itemCount")}</span>
        </div>

        <div class="mendesak-scroll">
          <For each={props.criticalProducts()}>
            {(item) => {
              const isOutOfStock = () => item.stock <= 0;
              const isRedLine = () => item.stock <= 5;
              return (
                <div
                  class="mendesak-card"
                  style={
                    isOutOfStock()
                      ? "border-left: 4px solid #881337; background: #fff5f5;"
                      : isRedLine()
                      ? "border-left: 4px solid #e11d48; background: #fffbfb;"
                      : ""
                  }
                >
                  <div class="mc-top">
                    <span class="mc-name">{item.name}</span>
                    <span
                      class="mc-sisa-pill"
                      style={
                        isOutOfStock()
                          ? "background: #881337; color: #ffffff;"
                          : isRedLine()
                          ? "background: #ffe4e6; color: #be123c; font-weight: 800;"
                          : ""
                      }
                    >
                      {isOutOfStock()
                        ? "Habis (0)"
                        : isRedLine()
                        ? `${t("produk.remainingStock")} ${item.stock} ${item.unit}`
                        : `${t("produk.remainingStock")} ${item.stock} ${item.unit}`}
                    </span>
                  </div>
                  <div class="mc-sub">
                    {isRedLine()
                      ? `Red Line Stok (≤ 5 ${item.unit})`
                      : `Batas aman: min ${item.minSafeStock} ${item.unit}`}
                  </div>
                  <div class="mc-bottom">
                    <span class="mc-supplier">{item.supplierName}</span>
                    <button
                      type="button"
                      class="mc-btn-kulak"
                      onClick={() => props.onOpenKulak(item)}
                    >
                      {t("produk.btnKulak")}
                    </button>
                  </div>
                </div>
              );
            }}
          </For>
        </div>
      </div>
    </Show>
  );
}
