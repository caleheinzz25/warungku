import { Accessor } from "solid-js";
import { kasirCart as items, kasirPaymentMethod as paymentMethod } from "../../store/uiState";
import { useI18n } from "../../i18n";

interface KasirBottomSummaryProps {
  totalBelanja: Accessor<number>;
  selisihBayar: Accessor<number>;
  onSubmitSale: () => void;
}

export function KasirBottomSummary(props: KasirBottomSummaryProps) {
  const { t } = useI18n();
  const isKasbon = () => paymentMethod() === "kasbon" || props.selisihBayar() < 0;

  return (
    <div class="simpan-summary-bar">
      <div class="simpan-summary-left">
        <div class="simpan-summary-label">
          {isKasbon() ? t("kasbon.remaining") : t("kasir.totalPay")}
        </div>
        <div class="simpan-summary-price-row">
          <span
            class={`simpan-summary-price ${
              !isKasbon() && props.selisihBayar() >= 0 ? "price-green" : ""
            }`}
          >
            Rp
            <br />
            {(isKasbon()
              ? Math.abs(props.selisihBayar())
              : props.totalBelanja()
            ).toLocaleString("id-ID")}
          </span>
          <span class="simpan-summary-items">
            ({items().length} {t("kasir.item")})
          </span>
        </div>
      </div>

      <button
        type="button"
        class="simpan-kasbon-btn"
        onClick={props.onSubmitSale}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" />
          <path
            d="M8.5 12.5L10.8 14.8L15.5 9.5"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span>
          {isKasbon() ? t("kasbon.catatTitle") : t("kasir.btnConfirmOrder")}
        </span>
      </button>
    </div>
  );
}
