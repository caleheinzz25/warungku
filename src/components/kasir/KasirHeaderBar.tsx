import { Accessor } from "solid-js";
import { useI18n } from "../../i18n";

interface KasirHeaderBarProps {
  salesCount: Accessor<number>;
  printerConnected: Accessor<string | null>;
  onOpenPrinterModal: () => void;
}

export function KasirHeaderBar(props: KasirHeaderBarProps) {
  const { t } = useI18n();
  return (
    <div class="sub-nav-row">
      <div class="kasir-nota-pill">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <path
            d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z"
            stroke="currentColor"
            stroke-width="2"
          />
        </svg>
        <span>Nota #WB-0{42 + props.salesCount() - 2} • {t("profile.shiftMorning")}</span>
      </div>

      <button
        type="button"
        class="autosave-pill"
        style="cursor: pointer; background: transparent; border: 1px solid #d1fae5;"
        onClick={props.onOpenPrinterModal}
        title="Klik untuk pengaturan printer thermal Bluetooth/USB"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
          <polyline
            points="6 9 6 2 18 2 18 9"
            stroke={props.printerConnected() ? "#059669" : "currentColor"}
            stroke-width="2"
          />
          <path
            d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"
            stroke={props.printerConnected() ? "#059669" : "currentColor"}
            stroke-width="2"
          />
          <rect
            x="6"
            y="14"
            width="12"
            height="8"
            stroke={props.printerConnected() ? "#059669" : "currentColor"}
            stroke-width="2"
          />
        </svg>
        <span style={props.printerConnected() ? "color: #065f46; font-weight: 700;" : ""}>
          {props.printerConnected() ? props.printerConnected() : t("kasir.connectPrinter")}
        </span>
      </button>
    </div>
  );
}
