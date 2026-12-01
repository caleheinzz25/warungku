import { Accessor } from "solid-js";
import { formatRupiahCompact } from "../../store/kasbonStore";
import {
  bukuKasbonShowAllCards as showAllCards,
  setBukuKasbonShowAllCards as setShowAllCards,
} from "../../store/uiState";
import { useI18n } from "../../i18n";

interface BukuKasbonStatsRowProps {
  activeCount: Accessor<number>;
  totalPiutang: Accessor<number>;
  tempoMingguIni: Accessor<number>;
}

export function BukuKasbonStatsRow(props: BukuKasbonStatsRowProps) {
  const { t } = useI18n();

  return (
    <div class="warga-summary-scroll">
      {/* Card 1: Belum Lunas */}
      <div class="warga-summary-card">
        <div class="wsc-top">
          <span class="wsc-label">{t("kasbon.unpaid")}</span>
          <span class="wsc-badge-danger">! {props.activeCount()} {t("kasir.customerLabel")}</span>
        </div>
        <div class="wsc-amount wsc-amount-danger">
          {formatRupiahCompact(props.totalPiutang())}
        </div>
        <div class="wsc-bottom">
          <div class="wsc-bottom-left">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <polyline
                points="23 6 13.5 15.5 8.5 10.5 1 18"
                stroke="#dc2626"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <polyline
                points="17 6 23 6 23 12"
                stroke="#dc2626"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span>{t("kasbon.activeReceivables")}</span>
          </div>
          <button
            type="button"
            class="wsc-rincian-link"
            onClick={() => setShowAllCards(!showAllCards())}
          >
            {showAllCards() ? t("kasbon.compact") : t("kasbon.detail")}
          </button>
        </div>
      </div>

      {/* Card 2: Tempo Minggu Ini */}
      <div class="warga-summary-card">
        <div class="wsc-top">
          <span class="wsc-label">{t("kasbon.dueThisWeek")}</span>
        </div>
        <div class="wsc-amount wsc-amount-amber">
          {formatRupiahCompact(props.tempoMingguIni())}
        </div>
        <div class="wsc-bottom">
          <div class="wsc-bottom-left wsc-bottom-amber">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="#9a3412" stroke-width="2" />
              <polyline
                points="12 7 12 12 15 14"
                stroke="#9a3412"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
            <span>{t("kasbon.filterUpcoming")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
