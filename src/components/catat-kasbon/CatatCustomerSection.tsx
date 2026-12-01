import { Accessor, For, Show } from "solid-js";
import { CustomerKasbon, formatRupiah } from "../../store/kasbonStore";

interface CatatCustomerSectionProps {
  customers: Accessor<CustomerKasbon[]>;
  selectedCustomer: Accessor<CustomerKasbon | undefined>;
  showCustomerPicker: Accessor<boolean>;
  onToggleCustomerPicker: () => void;
  onOpenNewCustomerModal: () => void;
  onSelectCustomer: (id: string) => void;
}

export function CatatCustomerSection(props: CatatCustomerSectionProps) {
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
          <h2>Pelanggan / Tetangga</h2>
        </div>

        <button
          type="button"
          class="pill-btn-green"
          onClick={props.onOpenNewCustomerModal}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path
              d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
            />
            <circle cx="8.5" cy="7" r="4" stroke="currentColor" stroke-width="2.2" />
            <path
              d="M20 8v6M23 11h-6"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
            />
          </svg>
          <span>Pelanggan Baru</span>
        </button>
      </div>

      {/* Customer Search / Selector Bar */}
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
          <span>
            {props.selectedCustomer()
              ? props.selectedCustomer()!.name
              : "Pilih Pelanggan Kasbon"}
          </span>
        </div>
        <button type="button" class="ganti-btn">
          {props.showCustomerPicker() ? "Tutup" : "Ganti"}
        </button>
      </div>

      <Show when={props.showCustomerPicker()}>
        <div class="customer-dropdown-list">
          <Show when={props.customers().length === 0}>
            <div style={{ padding: "12px", "text-align": "center", color: "#64748b", "font-size": "0.875rem" }}>
              Belum ada data pelanggan di database.
            </div>
          </Show>
          <For each={props.customers()}>
            {(cust) => (
              <button
                type="button"
                class={`customer-dropdown-item ${
                  cust.id === props.selectedCustomer()?.id ? "active" : ""
                }`}
                onClick={() => props.onSelectCustomer(cust.id)}
              >
                <div class="cust-drop-left">
                  <span
                    class="cust-mini-avatar"
                    style={{
                      background: cust.avatarBg,
                      color: cust.avatarText,
                    }}
                  >
                    {cust.initials}
                  </span>
                  <div>
                    <div class="cust-drop-name">{cust.name}</div>
                    <div class="cust-drop-sub">
                      {cust.rtBlok} • {cust.phone}
                    </div>
                  </div>
                </div>
                <div class="cust-drop-right">
                  {formatRupiah(cust.activeKasbon)}
                </div>
              </button>
            )}
          </For>
        </div>
      </Show>

      {/* Selected Customer Card or Empty Placeholder */}
      <Show
        when={props.selectedCustomer()}
        fallback={
          <div
            class="selected-customer-card"
            style={{
              display: "flex",
              "flex-direction": "column",
              "align-items": "center",
              "justify-content": "center",
              padding: "24px 16px",
              "text-align": "center",
              background: "var(--color-bg-card, #ffffff)",
              "border-radius": "12px",
              border: "1px dashed var(--color-border-card, #cbd5e1)",
              gap: "10px",
            }}
          >
            <div style={{ color: "#64748b", "font-size": "0.9rem" }}>
              Belum ada pelanggan dipilih atau data pelanggan masih kosong.
            </div>
            <button
              type="button"
              class="btn-primary-sm"
              onClick={props.onOpenNewCustomerModal}
            >
              + Tambah Pelanggan Baru
            </button>
          </div>
        }
      >
        {(cust) => (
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
                  <span class="customer-name-trunc">
                    {cust().name.length > 10
                      ? cust().name.slice(0, 7) + "..."
                      : cust().name}
                  </span>
                  <Show when={cust().isLangganan}>
                    <span class="badge-langganan">Langganan</span>
                  </Show>
                  <span class="badge-rt">{cust().rtBlok}</span>
                </div>
                <div class="customer-phone-row">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"
                      stroke="currentColor"
                      stroke-width="2"
                    />
                  </svg>
                  <span>{cust().phone}</span>
                </div>
              </div>
            </div>

            <div class="kasbon-aktif-banner">
              <div class="kasbon-aktif-left">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <rect x="2" y="6" width="20" height="14" rx="2" stroke="#b45309" stroke-width="2" />
                  <path d="M16 13h2" stroke="#b45309" stroke-width="2" stroke-linecap="round" />
                  <path d="M6 6V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2" stroke="#b45309" stroke-width="1.8" />
                </svg>
                <span>Kasbon Aktif Berjalan:</span>
              </div>
              <span class="kasbon-aktif-amount">
                {formatRupiah(cust().activeKasbon)}
              </span>
            </div>
          </div>
        )}
      </Show>
    </section>
  );
}
