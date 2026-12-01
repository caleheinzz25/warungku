import { Accessor } from "solid-js";
import { CustomerKasbon } from "../../store/kasbonStore";
import {
  catatKasbonSendWa as sendWa,
  setCatatKasbonSendWa as setSendWa,
} from "../../store/uiState";

interface CatatWaCardProps {
  selectedCustomer: Accessor<CustomerKasbon | undefined>;
}

export function CatatWaCard(props: CatatWaCardProps) {
  return (
    <section class="wb-card wa-card">
      <div class="wa-card-left">
        <div class="section-icon section-icon-green">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="#0b6644" stroke-width="2" />
            <line x1="8" y1="9" x2="16" y2="9" stroke="#0b6644" stroke-width="2" stroke-linecap="round" />
            <line x1="8" y1="13" x2="13" y2="13" stroke="#0b6644" stroke-width="2" stroke-linecap="round" />
          </svg>
        </div>
        <div class="wa-card-text">
          <div class="wa-card-title">Kirim Nota Kasbon via WhatsApp</div>
          <div class="wa-card-sub">
            Kirim rincian belanja langsung ke WA{" "}
            {props.selectedCustomer() ? props.selectedCustomer()!.name : "Pelanggan"}{" "}
            setelah dicatat
          </div>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={sendWa()}
        class={`wa-toggle ${sendWa() ? "on" : "off"}`}
        onClick={() => setSendWa(!sendWa())}
      >
        <span class="wa-toggle-thumb" />
      </button>
    </section>
  );
}
