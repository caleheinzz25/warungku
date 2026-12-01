import { For, Show } from "solid-js";
import { formatRupiah } from "../../store/kasbonStore";
import { kasirCart as items } from "../../store/uiState";
import { ItemIcon } from "../common/ItemIcon";
import { useI18n } from "../../i18n";

interface KasirCartListProps {
  getProductStock: (id: string) => number;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
}

export function KasirCartList(props: KasirCartListProps) {
  const { t } = useI18n();
  return (
    <>
      {/* Cart Items List */}
      <div class="kasir-items-list">
        <For
          each={items()}
          fallback={
            <div class="empty-cart-state">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                <circle cx="9" cy="21" r="1" stroke="#94a3b8" stroke-width="2" />
                <circle cx="20" cy="21" r="1" stroke="#94a3b8" stroke-width="2" />
                <path
                  d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"
                  stroke="#94a3b8"
                  stroke-width="2"
                />
              </svg>
              <p>{t("kasir.cartEmpty")}</p>
              <span>
                {t("kasir.cartEmptySub")}
              </span>
            </div>
          }
        >
          {(item) => {
            const maxStock = () => props.getProductStock(item.id);
            const isMaxReached = () => item.qty >= maxStock();

            return (
              <div class="kasir-item-row">
                <ItemIcon type={item.iconType} imageUrl={item.imageUrl} />
                <div class="kasir-item-detail">
                  <div class="kasir-item-name">{item.name}</div>
                  <div class="kasir-item-unit-price">
                    {formatRupiah(item.unitPrice)} / {item.unit}
                    <Show when={maxStock() < 999999}>
                      <span class="item-stock-limit"> (Stok: {maxStock()})</span>
                    </Show>
                  </div>
                </div>

                <div class="kasir-qty-stepper">
                  <button
                    type="button"
                    class="stepper-btn"
                    onClick={() => props.onUpdateQty(item.id, -1)}
                    title="Kurangi"
                  >
                    -
                  </button>
                  <span class="stepper-val">{item.qty}</span>
                  <button
                    type="button"
                    class={`stepper-btn ${isMaxReached() ? "stepper-btn-disabled" : ""}`}
                    disabled={isMaxReached()}
                    onClick={() => props.onUpdateQty(item.id, 1)}
                    title={
                      isMaxReached()
                        ? `Maksimal stok tercapai (${maxStock()})`
                        : "Tambah"
                    }
                  >
                    +
                  </button>
                </div>

                <div class="kasir-item-subtotal">
                  {formatRupiah(item.unitPrice * item.qty)}
                </div>

                <button
                  type="button"
                  class="btn-remove-item"
                  onClick={() => props.onRemoveItem(item.id)}
                  title="Hapus barang"
                >
                  ✕
                </button>
              </div>
            );
          }}
        </For>
      </div>
    </>
  );
}
