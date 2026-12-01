import { Accessor, Setter, Show, For } from "solid-js";
import { CustomerKasbon, formatRupiah, useKasbonStore } from "../../store/kasbonStore";

interface PelangganWaReminderProps {
  customer: Accessor<CustomerKasbon>;
  formattedPhoneIntl: Accessor<string>;
  waTone: Accessor<"ramah" | "wajar" | "tegas">;
  setWaTone: Setter<"ramah" | "wajar" | "tegas">;
  includeRekening: Accessor<boolean>;
  setIncludeRekening: Setter<boolean>;
  onCopyMessage: () => void;
  onSendWa: () => void;
  ref?: (el: HTMLElement) => void;
}

export function PelangganWaReminder(props: PelangganWaReminderProps) {
  const { currentTokoName } = useKasbonStore();
  const cust = () => props.customer();
  const storeTitle = () => currentTokoName() || "Warung";

  return (
    <section class="wb-card" ref={props.ref}>
      <div class="wb-card-header">
        <div class="wb-card-title-group">
          <div class="section-icon section-icon-green">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="5" width="18" height="14" rx="2" stroke="#0b6644" stroke-width="2" />
              <polyline points="3 7 12 13 21 7" stroke="#0b6644" stroke-width="2" />
            </svg>
          </div>
          <h2 class="wa-gen-heading">
            Pesan Tagihan
            <br />
            WhatsApp
          </h2>
        </div>

        <span class="autogen-badge">
          Auto-
          <br />
          Generate
        </span>
      </div>

      {/* Tone Selector Pills */}
      <div class="wa-tone-pills">
        <button
          type="button"
          class={`wa-tone-pill ${props.waTone() === "ramah" ? "active" : ""}`}
          onClick={() => props.setWaTone("ramah")}
        >
          Ramah &amp; Santun
        </button>
        <button
          type="button"
          class={`wa-tone-pill ${props.waTone() === "wajar" ? "active" : ""}`}
          onClick={() => props.setWaTone("wajar")}
        >
          Pengingat Wajar
        </button>
        <button
          type="button"
          class={`wa-tone-pill ${props.waTone() === "tegas" ? "active" : ""}`}
          onClick={() => props.setWaTone("tegas")}
        >
          Jatuh Tempo (Tegas)
        </button>
      </div>

      {/* WhatsApp Bubble Preview Container */}
      <div class="wa-preview-outer">
        <div class="wa-preview-meta">
          <span class="wa-preview-meta-left">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="#0b6644" stroke-width="2.2" />
            </svg>
            Pratinjau Pesan WA
          </span>
          <span class="wa-preview-meta-right">
            Kirim ke: {props.formattedPhoneIntl()}
          </span>
        </div>

        <div class="wa-green-bubble">
          <p class="wa-p">
            {props.waTone() === "ramah" &&
              `Assalamu'alaikum ${cust().name}, mohon maaf mengganggu waktunya 🙏.`}
            {props.waTone() === "wajar" &&
              `Halo ${cust().name}, selamat pagi/sore dari ${storeTitle()} 🙏.`}
            {props.waTone() === "tegas" &&
              `Yth. ${cust().name}, mengingatkan jadwal jatuh tempo kasbon di ${storeTitle()}:`}
          </p>

          <p class="wa-p">
            Sekadar menginformasikan catatan kasbon belanja di{" "}
            <strong>*{storeTitle()}*</strong>:
            <Show
              when={cust().rincianItems && cust().rincianItems.length > 0}
              fallback={
                <span>
                  <br />• {cust().itemsSummary || "Catatan belanja kasbon"}
                </span>
              }
            >
              <For each={cust().rincianItems}>
                {(it) => (
                  <span>
                    <br />• {it.name} ({it.qty} {it.unit || "pcs"}): {formatRupiah(it.unitPrice * it.qty)}
                  </span>
                )}
              </For>
            </Show>
          </p>

          <p class="wa-p wa-p-bold">
            *Total Kasbon: {formatRupiah(cust().totalInitialKasbon)}*
            <br />
            *Sudah Dicicil: {formatRupiah(cust().paidCicilan)}*
            <br />
            *Sisa Tagihan: {formatRupiah(cust().activeKasbon)}*
          </p>

          <Show when={props.includeRekening()}>
            <p class="wa-p">
              Pembayaran dapat dititipkan tunai langsung di kasir toko atau melalui QRIS / transfer yang tertera di warung.
            </p>
          </Show>

          <p class="wa-p">
            Terima kasih banyak {cust().name?.split(" ").slice(0, 2).join(" ")}, semoga selalu diberikan kelancaran rezeki 🤲
          </p>

          <div class="wa-bubble-timestamp">
            <span>09:15</span>
            <span class="wa-checks">✓✓</span>
          </div>
        </div>
      </div>

      {/* Toggle Rekening & QRIS */}
      <div class="wa-rekening-bar">
        <div class="wa-rekening-left">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <polygon points="12 2 2 7 22 7 12 2" stroke="#0b6644" stroke-width="2" stroke-linejoin="round" />
            <line x1="6" y1="10" x2="6" y2="17" stroke="#0b6644" stroke-width="2" />
            <line x1="12" y1="10" x2="12" y2="17" stroke="#0b6644" stroke-width="2" />
            <line x1="18" y1="10" x2="18" y2="17" stroke="#0b6644" stroke-width="2" />
            <line x1="3" y1="20" x2="21" y2="20" stroke="#0b6644" stroke-width="2" />
          </svg>
          <div>
            <div class="wa-rek-title">Cantumkan Rekening &amp; QRIS</div>
            <div class="wa-rek-sub">BCA 8920192831 a.n Ahmad</div>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={props.includeRekening()}
          class={`wa-toggle ${props.includeRekening() ? "on" : "off"}`}
          onClick={() => props.setIncludeRekening(!props.includeRekening())}
        >
          <span class="wa-toggle-thumb" />
        </button>
      </div>

      {/* Salin & Kirim via WhatsApp Buttons */}
      <div class="wa-bottom-actions">
        <button
          type="button"
          class="wa-btn-copy"
          onClick={props.onCopyMessage}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" stroke-width="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke="currentColor" stroke-width="2" />
          </svg>
          <span>Salin Pesan</span>
        </button>

        <button
          type="button"
          class="wa-btn-send"
          onClick={props.onSendWa}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <line x1="22" y1="2" x2="11" y2="13" stroke="currentColor" stroke-width="2" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
          </svg>
          <span>Kirim via WhatsApp</span>
        </button>
      </div>
    </section>
  );
}
