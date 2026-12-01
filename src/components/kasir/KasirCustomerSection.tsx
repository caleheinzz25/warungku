import { Accessor, For, Show } from "solid-js";
import { CustomerKasbon, formatRupiah } from "../../store/kasbonStore";
import { useI18n } from "../../i18n";
import {
  kasirIsGeneralBuyer as isGeneralBuyer,
  setKasirIsGeneralBuyer as setIsGeneralBuyer,
} from "../../store/uiState";

interface KasirCustomerSectionProps {
  customers: Accessor<CustomerKasbon[]>;
  selectedCustomer: Accessor<CustomerKasbon | undefined>;
  showCustomerPicker: Accessor<boolean>;
  onToggleCustomerPicker: () => void;
  onSelectCustomer: (id: string) => void;
}

export function KasirCustomerSection(props: KasirCustomerSectionProps) {
  const { t } = useI18n();
  return (
    <section class="wb-card">
      <div class="wb-card-header">
        <div class="wb-card-title-group">
          <div class="section-icon section-icon-amber">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
                stroke="#9a3412"
                stroke-width="2.2"
                stroke-linecap="round"
              />
              <circle cx="12" cy="7" r="4" stroke="#9a3412" stroke-width="2.2" />
            </svg>
          </div>
          <h2>{t("kasir.customerSectionTitle")}</h2>
        </div>

        <button
          type="button"
          class="pill-btn-green"
          onClick={() => setIsGeneralBuyer(!isGeneralBuyer())}
        >
          <span>{isGeneralBuyer() ? t("kasir.chooseRegular") : t("kasir.setGeneralBuyer")}</span>
        </button>
      </div>

      <Show
        when={!isGeneralBuyer()}
        fallback={
          <div class="general-buyer-card">
            <div>
              <div class="general-buyer-title">Pembeli Umum (Walk-in)</div>
              <div class="general-buyer-sub">
                Transaksi langsung lunas tanpa pencatatan buku kasbon
              </div>
            </div>
            <button
              type="button"
              class="ganti-btn"
              onClick={() => setIsGeneralBuyer(false)}
            >
              Pilih Tetangga
            </button>
          </div>
        }
      >
        <Show
          when={props.selectedCustomer()}
          fallback={
            <div
              style={{
                padding: "16px",
                "text-align": "center",
                color: "#64748b",
                "font-size": "0.875rem",
                background: "var(--color-bg-subtle, #f8fafc)",
                "border-radius": "10px",
                margin: "10px 0",
                border: "1px dashed var(--color-border-card, #cbd5e1)",
              }}
            >
              Belum ada data pelanggan di database. Gunakan mode{" "}
              <strong>Pembeli Umum</strong> atau tambahkan pelanggan baru di menu Buku Kasbon.
            </div>
          }
        >
          {(cust) => (
            <>
              <div
                class="customer-selector-bar"
                onClick={props.onToggleCustomerPicker}
              >
                <div class="selector-left">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <circle cx="11" cy="11" r="7" stroke="#64748b" stroke-width="2" />
                    <path
                      d="M20 20L16.5 16.5"
                      stroke="#64748b"
                      stroke-width="2"
                      stroke-linecap="round"
                    />
                  </svg>
                  <span>{cust().name}</span>
                </div>
                <button type="button" class="ganti-btn">
                  {props.showCustomerPicker() ? "Tutup" : "Ganti"}
                </button>
              </div>

              <Show when={props.showCustomerPicker()}>
                <div class="customer-dropdown-list">
                  <For each={props.customers()}>
                    {(c) => (
                      <button
                        type="button"
                        class={`customer-dropdown-item ${
                          c.id === cust().id ? "active" : ""
                        }`}
                        onClick={() => props.onSelectCustomer(c.id)}
                      >
                        <div class="cust-drop-left">
                          <span
                            class="cust-mini-avatar"
                            style={{
                              background: c.avatarBg,
                              color: c.avatarText,
                            }}
                          >
                            {c.initials}
                          </span>
                          <div>
                            <div class="cust-drop-name">{c.name}</div>
                            <div class="cust-drop-sub">
                              {c.rtBlok} • {c.phone}
                            </div>
                          </div>
                        </div>
                        <div class="cust-drop-right">
                          {formatRupiah(c.activeKasbon)}
                        </div>
                      </button>
                    )}
                  </For>
                </div>
              </Show>

              <div class="selected-customer-card">
                <div class="selected-customer-top">
                  <div
                    class="customer-avatar"
                    style={{
                      background: cust().avatarBg,
                      color: cust().avatarText,
                    }}
                  >
                    {cust().initials}
                  </div>
                  <div class="customer-meta">
                    <div class="customer-name-row">
                      <span class="customer-name-trunc">{cust().name}</span>
                      <Show when={cust().isLangganan}>
                        <span class="badge-langganan">Langganan</span>
                      </Show>
                      <span class="badge-rt">{cust().rtBlok}</span>
                    </div>
                    <div class="customer-phone-row">
                      <span>{cust().phone}</span>
                    </div>
                  </div>
                </div>

                <div class="kasbon-aktif-banner">
                  <div class="kasbon-aktif-left">
                    <span>Kasbon Aktif Berjalan:</span>
                  </div>
                  <span class="kasbon-aktif-amount">
                    {formatRupiah(cust().activeKasbon)}
                  </span>
                </div>
              </div>
            </>
          )}
        </Show>
      </Show>
    </section>
  );
}
