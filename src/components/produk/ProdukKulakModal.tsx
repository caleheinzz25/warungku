import { Accessor, Setter, Show } from "solid-js";
import { InventoryProduct } from "../../store/kasbonStore";

interface ProdukKulakModalProps {
  product: Accessor<InventoryProduct | null>;
  onClose: () => void;
  kulakQty: Accessor<number>;
  setKulakQty: Setter<number>;
  onConfirm: (e: Event) => void;
}

export function ProdukKulakModal(props: ProdukKulakModalProps) {
  return (
    <Show when={props.product()}>
      {(prod) => (
        <div class="wb-modal-backdrop" onClick={props.onClose}>
          <form
            class="wb-modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={props.onConfirm}
          >
            <div class="wb-modal-header">
              <h3>Catat Kulakan / Restock</h3>
              <button
                type="button"
                class="modal-close-btn"
                onClick={props.onClose}
              >
                ✕
              </button>
            </div>
            <div class="wb-modal-cust">
              <strong>{prod().name}</strong>
              <div class="wb-modal-sisa">
                Stok Saat Ini:{" "}
                <strong>
                  {prod().stock} {prod().unit}
                </strong>{" "}
                • Agen: {prod().supplierName}
              </div>
            </div>

            <div class="dp-box">
              <div class="dp-box-header">
                <span class="dp-box-title">
                  Jumlah Barang Masuk ({prod().unit})
                </span>
              </div>
              <div class="dp-input-wrapper">
                <input
                  type="number"
                  class="dp-input"
                  value={props.kulakQty()}
                  onInput={(e) =>
                    props.setKulakQty(parseInt(e.currentTarget.value, 10) || 0)
                  }
                />
              </div>
              <div class="dp-quick-grid">
                <button
                  type="button"
                  class={`dp-quick-btn ${props.kulakQty() === 10 ? "active" : ""}`}
                  onClick={() => props.setKulakQty(10)}
                >
                  +10 {prod().unit}
                </button>
                <button
                  type="button"
                  class={`dp-quick-btn ${props.kulakQty() === 20 ? "active" : ""}`}
                  onClick={() => props.setKulakQty(20)}
                >
                  +20 {prod().unit}
                </button>
                <button
                  type="button"
                  class={`dp-quick-btn ${props.kulakQty() === 50 ? "active" : ""}`}
                  onClick={() => props.setKulakQty(50)}
                >
                  +50 {prod().unit}
                </button>
              </div>
            </div>

            <div class="wb-modal-footer">
              <button
                type="button"
                class="btn-secondary-sm"
                onClick={props.onClose}
              >
                Batal
              </button>
              <button type="submit" class="simpan-kasbon-btn">
                Simpan Stok Masuk
              </button>
            </div>
          </form>
        </div>
      )}
    </Show>
  );
}
