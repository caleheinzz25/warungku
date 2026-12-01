import { Accessor, Show } from "solid-js";
import { CustomerKasbon, formatRupiah } from "../../store/kasbonStore";
import {
  kasirPaymentMethod as paymentMethod,
  setKasirPaymentMethod as setPaymentMethod,
  kasirCashReceived as cashReceived,
  setKasirCashReceived as setCashReceived,
  kasirIsGeneralBuyer as isGeneralBuyer,
  setKasirIsGeneralBuyer as setIsGeneralBuyer,
  kasirSendWa as sendWa,
  setKasirSendWa as setSendWa,
} from "../../store/uiState";
import { useI18n } from "../../i18n";

interface KasirPaymentSectionProps {
  totalBelanja: Accessor<number>;
  selisihBayar: Accessor<number>;
  selectedCustomer: Accessor<CustomerKasbon | undefined>;
}

export function KasirPaymentSection(props: KasirPaymentSectionProps) {
  const { t } = useI18n();

  return (
    <>
      {/* Section Pembayaran */}
      <section class="wb-card">
        <div class="wb-card-header">
          <div class="wb-card-title-group">
            <div class="section-icon section-icon-amber">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <rect
                  x="2"
                  y="6"
                  width="20"
                  height="12"
                  rx="2"
                  stroke="#9a3412"
                  stroke-width="2"
                />
                <circle cx="12" cy="12" r="2.5" stroke="#9a3412" stroke-width="2" />
              </svg>
            </div>
            <h2>{t("kasir.paymentMethod")} &amp; {t("kasir.change")}</h2>
          </div>
        </div>

        {/* Metode Pembayaran Selector */}
        <div class="kasir-method-grid">
          <button
            type="button"
            class={`kasir-method-btn ${paymentMethod() === "tunai" ? "selected" : ""}`}
            onClick={() => {
              setPaymentMethod("tunai");
              if (cashReceived() === 0) setCashReceived(200000);
            }}
          >
            <div class="method-title">{t("kasir.payCash")}</div>
            <div class="method-sub">{t("kasir.change")}</div>
          </button>

          <button
            type="button"
            class={`kasir-method-btn ${paymentMethod() === "qris" ? "selected" : ""}`}
            onClick={() => {
              setPaymentMethod("qris");
              setCashReceived(props.totalBelanja());
            }}
          >
            <div class="method-title">{t("kasir.payQris")}</div>
            <div class="method-sub">QRIS Instant</div>
          </button>

          <button
            type="button"
            class={`kasir-method-btn ${paymentMethod() === "kasbon" ? "selected" : ""}`}
            onClick={() => {
              setPaymentMethod("kasbon");
              setIsGeneralBuyer(false);
              setCashReceived(50000);
            }}
          >
            <div class="method-title">{t("nav.kasbon")}</div>
            <div class="method-sub">{t("kasbon.catatTitle")}</div>
          </button>
        </div>

        <div class="total-belanja-row">
          <span class="total-belanja-label">{t("kasir.totalPay")}</span>
          <span class="total-belanja-value">
            {formatRupiah(props.totalBelanja())}
          </span>
        </div>

        <Show
          when={paymentMethod() !== "qris"}
          fallback={
            <div class="qris-info-box">
              <div class="qris-badge-title">QRIS Kasir</div>
              <div class="qris-badge-sub">
                {t("kasir.exactCash")} <strong>{formatRupiah(props.totalBelanja())}</strong>
              </div>
            </div>
          }
        >
          <div class="dp-box">
            <div class="dp-box-header">
              <span class="dp-box-title">
                {t("kasir.cashReceived")}
              </span>
              <span class="dp-box-optional">
                ({t("kasir.customerLabel")})
              </span>
            </div>

            <div class="dp-input-wrapper">
              <span class="dp-rp-prefix">Rp</span>
              <input
                type="text"
                class="dp-input"
                value={cashReceived().toLocaleString("id-ID")}
                onInput={(e) => {
                  const raw = e.currentTarget.value.replace(/\D/g, "");
                  setCashReceived(raw ? parseInt(raw, 10) : 0);
                }}
              />
            </div>

            <div class="dp-quick-grid">
              <button
                type="button"
                class={`dp-quick-btn ${cashReceived() === props.totalBelanja() ? "active" : ""}`}
                onClick={() => setCashReceived(props.totalBelanja())}
              >
                {t("kasir.exactCash")}
              </button>
              <button
                type="button"
                class={`dp-quick-btn ${cashReceived() === 100000 ? "active" : ""}`}
                onClick={() => setCashReceived(100000)}
              >
                Rp 100.000
              </button>
              <button
                type="button"
                class={`dp-quick-btn ${cashReceived() === 200000 ? "active" : ""}`}
                onClick={() => setCashReceived(200000)}
              >
                Rp 200.000
              </button>
            </div>
          </div>
        </Show>

        {/* Banner Kembalian vs Sisa Masuk Kasbon */}
        <Show
          when={props.selisihBayar() >= 0 && paymentMethod() !== "kasbon"}
          fallback={
            <div class="total-masuk-kasbon-banner">
              <div>
                <div class="tmk-title">{t("kasir.shortage")} / {t("nav.kasbon")}</div>
                <div class="tmk-sub">
                  {props.selectedCustomer()?.name || t("kasir.customerLabel")}
                </div>
              </div>
              <div class="tmk-amount">
                {formatRupiah(Math.abs(props.selisihBayar()))}
              </div>
            </div>
          }
        >
          <div class="kembalian-hijau-banner">
            <div>
              <div class="kembalian-title">{t("kasir.change")}</div>
              <div class="kembalian-sub">
                {props.selisihBayar() === 0
                  ? t("kasir.exactCash")
                  : t("kasir.change")}
              </div>
            </div>
            <div class="kembalian-amount">
              {formatRupiah(props.selisihBayar())}
            </div>
          </div>
        </Show>
      </section>

      {/* WhatsApp Receipt Section */}
      <section class="wb-card wa-card">
        <div class="wa-card-left">
          <div class="section-icon section-icon-green">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                stroke="#0b6644"
                stroke-width="2"
              />
              <line x1="8" y1="9" x2="16" y2="9" stroke="#0b6644" stroke-width="2" stroke-linecap="round" />
              <line x1="8" y1="13" x2="13" y2="13" stroke="#0b6644" stroke-width="2" stroke-linecap="round" />
            </svg>
          </div>
          <div class="wa-card-text">
            <div class="wa-card-title">{t("kasir.sendReceiptWa")}</div>
            <div class="wa-card-sub">
              WhatsApp{" "}
              {isGeneralBuyer() ? t("kasir.generalBuyer") : (props.selectedCustomer()?.name || t("kasir.customerLabel"))}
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
    </>
  );
}
