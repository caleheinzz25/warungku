import { useI18n } from "../../i18n";

export function BukuKasbonHeroBanner() {
  const { t } = useI18n();

  return (
    <section class="warga-hero-banner">
      <div class="warga-hero-left">
        <div class="warga-book-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect
              x="5"
              y="3"
              width="14"
              height="18"
              rx="2"
              stroke="#9a3412"
              stroke-width="2"
            />
            <line
              x1="9"
              y1="7"
              x2="15"
              y2="7"
              stroke="#9a3412"
              stroke-width="2"
              stroke-linecap="round"
            />
            <line
              x1="9"
              y1="11"
              x2="15"
              y2="11"
              stroke="#9a3412"
              stroke-width="2"
              stroke-linecap="round"
            />
            <circle cx="12" cy="16" r="1.3" fill="#9a3412" />
          </svg>
        </div>
        <div class="warga-hero-text">
          <h1>{t("kasbon.title")}</h1>
          <p>{t("kasbon.subtitle")}</p>
        </div>
      </div>

      <div class="sinkron-pill">
        <span class="sinkron-dot" />
        <span>{t("produk.sync")}</span>
      </div>
    </section>
  );
}
