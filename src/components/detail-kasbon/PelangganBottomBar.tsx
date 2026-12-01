import { Accessor } from "solid-js";
import { CustomerKasbon, formatRupiah } from "../../store/kasbonStore";

interface PelangganBottomBarProps {
  customer: Accessor<CustomerKasbon>;
  onSendWa: () => void;
  onPayLunas: () => void;
}

export function PelangganBottomBar(props: PelangganBottomBarProps) {
  const cust = () => props.customer();

  return (
    <div class="detail-bottom-action-bar">
      <button
        type="button"
        class="detail-btn-kirim-wa"
        onClick={props.onSendWa}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path
            d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
            stroke="#0b6644"
            stroke-width="2"
          />
          <line x1="8" y1="9" x2="16" y2="9" stroke="#0b6644" stroke-width="2" stroke-linecap="round" />
          <line x1="8" y1="13" x2="13" y2="13" stroke="#0b6644" stroke-width="2" stroke-linecap="round" />
        </svg>
        <span>Kirim WA</span>
      </button>

      <button
        type="button"
        class="detail-btn-bayar-lunas"
        onClick={props.onPayLunas}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
          <rect x="2" y="6" width="20" height="12" rx="2" stroke="currentColor" stroke-width="2" />
          <circle cx="12" cy="12" r="2.5" stroke="currentColor" stroke-width="2" />
        </svg>
        <span>Bayar Lunas ({formatRupiah(cust().activeKasbon)})</span>
      </button>
    </div>
  );
}
