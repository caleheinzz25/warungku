import { useI18n } from "../../i18n";

interface BukuKasbonActionsProps {
  onCatatBaru: () => void;
}

export function BukuKasbonActions(props: BukuKasbonActionsProps) {
  const { t } = useI18n();

  return (
    <div class="warga-cta-grid">
      <button
        type="button"
        class="warga-btn-catat"
        onClick={props.onCatatBaru}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" />
          <path
            d="M12 8v8M8 12h8"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
        <span>{t("kasbon.btnNew")}</span>
      </button>
    </div>
  );
}
