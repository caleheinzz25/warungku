import { Accessor } from "solid-js";
import { formatRupiah } from "../../store/kasbonStore";
import {
  catatKasbonDpAmount as dpAmount,
  setCatatKasbonDpAmount as setDpAmount,
} from "../../store/uiState";

interface CatatPaymentSectionProps {
  totalBelanja: Accessor<number>;
  totalMasukKasbon: Accessor<number>;
}

export function CatatPaymentSection(props: CatatPaymentSectionProps) {
  return (
    <section class="wb-card">
      <div class="wb-card-header">
        <div class="wb-card-title-group">
          <div class="section-icon section-icon-amber">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <rect x="2" y="6" width="20" height="12" rx="2" stroke="#9a3412" stroke-width="2" />
              <circle cx="12" cy="12" r="2.5" stroke="#9a3412" stroke-width="2" />
            </svg>
          </div>
          <h2>Pembayaran Awal &amp; Kasbon</h2>
        </div>
      </div>

      <div class="total-belanja-row">
        <span class="total-belanja-label">Total Belanjaan</span>
        <span class="total-belanja-value">{formatRupiah(props.totalBelanja())}</span>
      </div>

      <div class="dp-box">
        <div class="dp-box-header">
          <span class="dp-box-title">Uang Muka / Dibayar Tunai</span>
          <span class="dp-box-optional">(Opsional)</span>
        </div>

        <div class="dp-input-wrapper">
          <span class="dp-rp-prefix">Rp</span>
          <input
            type="text"
            class="dp-input"
            value={dpAmount().toLocaleString("id-ID")}
            onInput={(e) => {
              const raw = e.currentTarget.value.replace(/\D/g, "");
              setDpAmount(raw ? parseInt(raw, 10) : 0);
            }}
          />
        </div>

        <div class="dp-quick-grid">
          <button
            type="button"
            class={`dp-quick-btn ${dpAmount() === 0 ? "active" : ""}`}
            onClick={() => setDpAmount(0)}
          >
            Tanpa DP (Rp 0)
          </button>
          <button
            type="button"
            class={`dp-quick-btn ${dpAmount() === 20000 ? "active" : ""}`}
            onClick={() => setDpAmount(20000)}
          >
            Rp 20.000
          </button>
          <button
            type="button"
            class={`dp-quick-btn ${dpAmount() === 50000 ? "active" : ""}`}
            onClick={() => setDpAmount(50000)}
          >
            Rp 50.000
          </button>
        </div>
      </div>

      <div class="total-masuk-kasbon-banner">
        <div>
          <div class="tmk-title">Total Masuk Kasbon</div>
          <div class="tmk-sub">Sisa utang dicatat</div>
        </div>
        <div class="tmk-amount">{formatRupiah(props.totalMasukKasbon())}</div>
      </div>
    </section>
  );
}
