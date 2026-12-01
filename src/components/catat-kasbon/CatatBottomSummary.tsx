import { Accessor } from "solid-js";
import { catatKasbonItems as items } from "../../store/uiState";

interface CatatBottomSummaryProps {
  totalMasukKasbon: Accessor<number>;
  onSubmit: () => void;
}

export function CatatBottomSummary(props: CatatBottomSummaryProps) {
  return (
    <div class="simpan-summary-bar">
      <div class="simpan-summary-left">
        <div class="simpan-summary-label">Total Kasbon Baru</div>
        <div class="simpan-summary-price-row">
          <span class="simpan-summary-price">
            Rp
            <br />
            {props.totalMasukKasbon().toLocaleString("id-ID")}
          </span>
          <span class="simpan-summary-items">
            ({items().length}
            <br />
            item)
          </span>
        </div>
      </div>

      <button
        type="button"
        class="simpan-kasbon-btn"
        onClick={props.onSubmit}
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
        <span>Simpan Kasbon</span>
      </button>
    </div>
  );
}
