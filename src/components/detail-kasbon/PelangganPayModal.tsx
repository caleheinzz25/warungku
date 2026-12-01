import { Accessor, Setter, Show } from "solid-js";
import { CustomerKasbon, formatRupiah } from "../../store/kasbonStore";

interface PelangganPayModalProps {
  show: Accessor<boolean>;
  onClose: () => void;
  customer: Accessor<CustomerKasbon>;
  payAmount: Accessor<number>;
  setPayAmount: Setter<number>;
  payMethod: Accessor<"tunai" | "qris">;
  setPayMethod: Setter<"tunai" | "qris">;
  onConfirmPayment: (e: Event) => void;
}

export function PelangganPayModal(props: PelangganPayModalProps) {
  const cust = () => props.customer();

  return (
    <Show when={props.show()}>
      <div class="wb-modal-backdrop" onClick={props.onClose}>
        <form
          class="wb-modal-card"
          onClick={(e) => e.stopPropagation()}
          onSubmit={props.onConfirmPayment}
        >
          <div class="wb-modal-header">
            <h3>Catat Pembayaran Kasbon</h3>
            <button
              type="button"
              class="modal-close-btn"
              onClick={props.onClose}
            >
              ✕
            </button>
          </div>
          <div class="wb-modal-cust">
            <strong>{cust()?.name}</strong> ({cust()?.rtBlok})
            <div class="wb-modal-sisa">
              Sisa Tagihan:{" "}
              <strong>{formatRupiah(cust()?.activeKasbon || 0)}</strong>
            </div>
          </div>

          <div class="kasir-method-grid" style={{ "grid-template-columns": "1fr 1fr" }}>
            <button
              type="button"
              class={`kasir-method-btn ${
                props.payMethod() === "tunai" ? "selected" : ""
              }`}
              onClick={() => props.setPayMethod("tunai")}
            >
              <div class="method-title">Tunai Warung</div>
              <div class="method-sub">Kasir Langsung</div>
            </button>
            <button
              type="button"
              class={`kasir-method-btn ${
                props.payMethod() === "qris" ? "selected" : ""
              }`}
              onClick={() => props.setPayMethod("qris")}
            >
              <div class="method-title">QRIS Toko</div>
              <div class="method-sub">Scan QRIS kasir</div>
            </button>
          </div>

          <div class="dp-box">
            <div class="dp-box-header">
              <span class="dp-box-title">Nominal Pembayaran</span>
            </div>
            <div class="dp-input-wrapper">
              <span class="dp-rp-prefix">Rp</span>
              <input
                type="text"
                class="dp-input"
                value={props.payAmount().toLocaleString("id-ID")}
                onInput={(e) => {
                  const raw = e.currentTarget.value.replace(/\D/g, "");
                  props.setPayAmount(raw ? parseInt(raw, 10) : 0);
                }}
              />
            </div>
            <div class="dp-quick-grid">
              <button
                type="button"
                class={`dp-quick-btn ${
                  props.payAmount() === 50000 ? "active" : ""
                }`}
                onClick={() => props.setPayAmount(50000)}
              >
                Rp 50.000
              </button>
              <button
                type="button"
                class={`dp-quick-btn ${
                  props.payAmount() === 100000 ? "active" : ""
                }`}
                onClick={() => props.setPayAmount(100000)}
              >
                Rp 100.000
              </button>
              <button
                type="button"
                class={`dp-quick-btn ${
                  props.payAmount() === cust().activeKasbon ? "active" : ""
                }`}
                onClick={() => props.setPayAmount(cust().activeKasbon)}
              >
                Lunas Semua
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
    </Show>
  );
}
