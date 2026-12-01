import { For, Show } from "solid-js";
import { formatRupiah, InventoryProduct } from "../../store/kasbonStore";
import { ProductThumbnail } from "../common/ProductThumbnail";
import { useI18n } from "../../i18n";

interface ProdukItemCardProps {
  product: InventoryProduct;
  index: number;
  onAdjustStock: (id: string, delta: number) => void;
  onEdit: (product: InventoryProduct) => void;
  onOpenKulak: (product: InventoryProduct) => void;
}

export function ProdukItemCard(props: ProdukItemCardProps) {
  const { t } = useI18n();
  const prod = () => props.product;
  const isOutOfStock = () => prod().stock <= 0;
  const isRedLine = () => prod().stock <= Math.max(prod().minSafeStock || 5, 5);
  const isCritical = () => isOutOfStock() || isRedLine();
  const profit = () => prod().sellPrice - prod().modalPrice;
  const marginPct = () => {
    const raw = (profit() / prod().modalPrice) * 100;
    return raw % 1 === 0 ? raw.toFixed(0) : raw.toFixed(1);
  };

  return (
    <article
      class={`produk-item-card ${
        isOutOfStock() ? "is-out-of-stock" : isRedLine() ? "is-red-line" : ""
      }`}
      data-index={props.index}
    >
      <div class="pic-top">
        <ProductThumbnail
          type={prod().visualType}
          imageUrl={prod().imageUrl}
          alt={prod().name}
        />

        <div class="pic-main">
          <div class="pic-title-row">
            <h3 class="pic-name">{prod().name}</h3>
            <Show
              when={isOutOfStock()}
              fallback={
                <Show
                  when={isRedLine()}
                  fallback={
                    <span class="pic-stock-badge badge-stok-aman">
                      {t("produk.stock")} {prod().stock} {prod().unit}
                    </span>
                  }
                >
                  <span class="pic-stock-badge badge-stok-redline">
                    {t("produk.remainingStock")} {prod().stock} {prod().unit}
                  </span>
                </Show>
              }
            >
              <span class="pic-stock-badge badge-stok-habis">
                Habis (0 {prod().unit})
              </span>
            </Show>
          </div>

          <div class="pic-sku-line">
            {prod().sku} • {prod().barcode}
          </div>

          <Show when={prod().categories && prod().categories!.length > 0}>
            <div style="display: flex; flex-wrap: wrap; gap: 4px; margin: 3px 0;">
              <For each={prod().categories?.slice(0, 3)}>
                {(cat) => (
                  <span
                    style="font-size: 10px; background: rgba(16, 185, 129, 0.12); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.25); border-radius: 4px; padding: 1px 5px; font-weight: 500;"
                  >
                    #{cat}
                  </span>
                )}
              </For>
              <Show when={(prod().categories?.length || 0) > 3}>
                <span style="font-size: 10px; color: #94a3b8; align-self: center;">
                  +{(prod().categories?.length || 0) - 3}
                </span>
              </Show>
            </div>
          </Show>

          <div class="pic-modal-line">
            {t("produk.buyPrice")} {formatRupiah(prod().modalPrice)}
          </div>

          <div class="pic-price-profit-row">
            <span class="pic-sell-price">
              {formatRupiah(prod().sellPrice)}
            </span>
            <span class="pic-profit-pill">
              {t("produk.margin")} +{formatRupiah(profit())} ({marginPct()}%)
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Stepper & Actions */}
      <div class="pic-bottom">
        <div class="pic-stepper">
          <button
            type="button"
            class="pic-step-btn"
            onClick={() => props.onAdjustStock(prod().id, -prod().stepSize)}
          >
            {prod().stepSize > 1 ? `-${prod().stepSize}` : "−"}
          </button>
          <span class={`pic-step-val ${isCritical() ? "val-critical" : ""}`}>
            {prod().stock} {prod().unit}
          </span>
          <button
            type="button"
            class="pic-step-btn"
            onClick={() => props.onAdjustStock(prod().id, prod().stepSize)}
          >
            {prod().stepSize > 1 ? `+${prod().stepSize}` : "+"}
          </button>
        </div>

        <div class="pic-actions-right">
          <Show
            when={isCritical()}
            fallback={
              <button
                type="button"
                class="pic-btn-ubah"
                onClick={() => props.onEdit({ ...prod() })}
              >
                {t("produk.actionEdit")}
              </button>
            }
          >
            <button
              type="button"
              class="pic-btn-kulakan"
              onClick={() => props.onOpenKulak(prod())}
            >
              {t("produk.btnKulak")}
            </button>
            <button
              type="button"
              class="pic-btn-ubah"
              onClick={() => props.onEdit({ ...prod() })}
            >
              {t("produk.actionEdit")}
            </button>
          </Show>
        </div>
      </div>
    </article>
  );
}
