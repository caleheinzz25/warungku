import { Show } from "solid-js";
import { CustomerKasbon, formatRupiah } from "../../store/kasbonStore";
import { useI18n } from "../../i18n";

interface BukuKasbonCustomerCardProps {
  customer: CustomerKasbon;
  onCardClick: () => void;
  onTagihWa: () => void;
  onOpenPayModal: () => void;
}

export function BukuKasbonCustomerCard(props: BukuKasbonCustomerCardProps) {
  const { t } = useI18n();
  const cust = () => props.customer;
  const totalWithCicilan = () => cust().activeKasbon + (cust().paidCicilan || 0);
  const cicilanPercent = () =>
    cust().paidCicilan
      ? Math.round((cust().paidCicilan! / totalWithCicilan()) * 100)
      : 0;

  return (
    <article
      class={`warga-kasbon-card clickable-card accent-${cust().borderAccent}`}
      onClick={props.onCardClick}
    >
      {/* Top Row: Avatar, Name/Phone, Due Badge */}
      <div class="wkc-top-row">
        <div class="wkc-user-left">
          <div
            class="wkc-avatar"
            style={{
              background: cust().avatarBg,
              color: cust().avatarText,
            }}
          >
            {cust().initials}
          </div>
          <div class="wkc-user-info">
            <h3 class="wkc-user-name">
              {cust().displayName || cust().name}
            </h3>
            <div class="wkc-user-phone">
              <span>{cust().phone}</span>
            </div>
          </div>
        </div>

        <span class={`wkc-due-badge badge-${cust().dueBadgeType}`}>
          <span>{t(cust().dueBadgeText)}</span>
        </span>
      </div>

      {/* Inner Gray-Blue Box */}
      <div class="wkc-items-box">
        <div class="wkc-items-header">
          <div class="wkc-items-date">
            <span>{cust().txDateLabel}</span>
          </div>

          <span class={`wkc-items-tag tag-color-${cust().txRightColor}`}>
            {t(cust().txRightLabel)}
          </span>
        </div>

        <div class="wkc-items-summary">{cust().itemsSummary}</div>

        {/* Cicilan Progress Bar */}
        <Show when={cust().paidCicilan && cust().paidCicilan! > 0}>
          <div class="wkc-cicilan-wrap">
            <div class="wkc-cicilan-labels">
              <span>{t("kasbon.history")} {formatRupiah(cust().paidCicilan || 0)}</span>
              <strong>{t("kasbon.remaining")}: {formatRupiah(cust().activeKasbon)}</strong>
            </div>
            <div class="wkc-cicilan-track">
              <div
                class="wkc-cicilan-fill"
                style={{ width: `${cicilanPercent()}%` }}
              />
            </div>
          </div>
        </Show>
      </div>

      {/* Bottom Row: Amount + Tagih WA & Terima Bayar */}
      <div class="wkc-bottom-row">
        <div class="wkc-amount-block">
          <div class="wkc-amount-label">{t(cust().amountLabel)}</div>
          <Show
            when={cust().amountStacked}
            fallback={
              <div class={`wkc-amount-val val-${cust().amountColor} inline-val`}>
                Rp {cust().activeKasbon.toLocaleString("id-ID")}
              </div>
            }
          >
            <div class={`wkc-amount-val val-${cust().amountColor}`}>
              Rp
              <br />
              {cust().activeKasbon.toLocaleString("id-ID")}
            </div>
          </Show>
        </div>

        <div class="wkc-actions-right">
          <button
            type="button"
            class="wkc-btn-wa"
            onClick={(e) => {
              e.stopPropagation();
              props.onTagihWa();
            }}
          >
            <span>{t("kasbon.waReminder")}</span>
          </button>

          <button
            type="button"
            class="wkc-btn-bayar"
            onClick={(e) => {
              e.stopPropagation();
              props.onOpenPayModal();
            }}
          >
            <span>{t("kasbon.confirmPay")}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
