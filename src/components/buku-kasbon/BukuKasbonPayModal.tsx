import { Accessor, Setter, Show } from "solid-js";
import { CustomerKasbon, formatRupiah } from "../../store/kasbonStore";

interface BukuKasbonPayModalProps {
  customer: Accessor<CustomerKasbon | null>;
  payAmountInput: Accessor<number>;
  setPayAmountInput: Setter<number>;
  onClose: () => void;
  onConfirm: (e: Event) => void;
}

export function BukuKasbonPayModal(props: BukuKasbonPayModalProps) {
  return (
    <Show when={props.customer()}>
      {(cust) => (
        <div class="wb-modal-backdrop" onClick={props.onClose}>
          <form
            class="wb-modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={props.onConfirm}
          >
            <div class="wb-modal-header">
              <h3>Terima Pembayaran Kasbon</h3>
              <button
                type="button"
                class="modal-close-btn"
                onClick={props.onClose}
              >
                ✕
              </button>
            </div>
            <div class="wb-modal-cust">
              <strong>{cust().name}</strong> ({cust().rtBlok})
              <div class="wb-modal-sisa">
                Tagihan Saat Ini:{" "}
                <strong>{formatRupiah(cust().activeKasbon)}</strong>
              </div>
            </div>

            <div class="dp-box">
              <div class="dp-box-header">
                <span class="dp-box-title">Nominal Diterima</span>
              </div>
              <div class="dp-input-wrapper">
                <span class="dp-rp-prefix">Rp</span>
                <input
                  type="text"
                  class="dp-input"
                  value={props.payAmountInput().toLocaleString("id-ID")}
                  onInput={(e) => {
                    const raw = e.currentTarget.value.replace(/\D/g, "");
                    props.setPayAmountInput(raw ? parseInt(raw, 10) : 0);
                  }}
                />
              </div>
              <div class="dp-quick-grid">
                <button
                  type="button"
                  class={`dp-quick-btn ${
                    props.payAmountInput() === 50000 ? "active" : ""
                  }`}
                  onClick={() => props.setPayAmountInput(50000)}
                >
                  Cicil Rp 50rb
                </button>
                <button
                  type="button"
                  class={`dp-quick-btn ${
                    props.payAmountInput() === 100000 ? "active" : ""
                  }`}
                  onClick={() => props.setPayAmountInput(100000)}
                >
                  Cicil Rp 100rb
                </button>
                <button
                  type="button"
                  class={`dp-quick-btn ${
                    props.payAmountInput() === cust().activeKasbon ? "active" : ""
                  }`}
                  onClick={() => props.setPayAmountInput(cust().activeKasbon)}
                >
                  Lunasi Semua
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
                Simpan Pembayaran
              </button>
            </div>
          </form>
        </div>
      )}
    </Show>
  );
}
