import { Accessor, For } from "solid-js";
import { CustomerKasbon, formatRupiah } from "../../store/kasbonStore";

interface PelangganCicilanHistoryProps {
  customer: Accessor<CustomerKasbon>;
  cicilanCount: Accessor<number>;
}

export function PelangganCicilanHistory(props: PelangganCicilanHistoryProps) {
  const cust = () => props.customer();

  return (
    <section class="wb-card">
      <div class="wb-card-header">
        <div class="wb-card-title-group">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
              stroke="#0b6644"
              stroke-width="2"
              stroke-linecap="round"
            />
            <polyline points="3 3 3 8 8 8" stroke="#0b6644" stroke-width="2" stroke-linecap="round" />
            <polyline points="12 7 12 12 15 15" stroke="#0b6644" stroke-width="2" stroke-linecap="round" />
          </svg>
          <h2 class="wa-gen-heading">
            Riwayat Pembayaran
            <br />
            Cicilan
          </h2>
        </div>

        <span class="cicilan-masuk-count">
          {props.cicilanCount()} Kali
          <br />
          Masuk
        </span>
      </div>

      <div class="cicilan-timeline">
        <For each={cust().cicilanHistory}>
          {(entry) => (
            <div class="timeline-item">
              <div class="timeline-rail">
                <span
                  class={`timeline-dot ${
                    entry.type === "awal" ? "dot-brown" : "dot-green-dark"
                  }`}
                />
                <span class="timeline-line" />
              </div>

              <div
                class={`timeline-card ${
                  entry.type === "awal" ? "card-awal" : ""
                }`}
              >
                <div class="tc-top">
                  <span
                    class={`tc-amount ${
                      entry.type === "awal" ? "tc-amount-dark" : ""
                    }`}
                  >
                    {entry.type === "awal"
                      ? `Kasbon Dibuat: ${formatRupiah(entry.amount)}`
                      : `+ ${formatRupiah(entry.amount)}`}
                  </span>
                  <span
                    class={`tc-method-badge badge-method-${entry.methodBadgeType}`}
                  >
                    {entry.methodLabel}
                  </span>
                </div>

                <div class="tc-subtitle">{entry.subtitle}</div>

                <div class="tc-bottom">
                  <span class="tc-datetime">{entry.dateTime}</span>
                  <span
                    class={`tc-meta-right ${
                      entry.rightMetaDanger ? "meta-danger" : ""
                    }`}
                  >
                    {entry.rightMeta}
                  </span>
                </div>
              </div>
            </div>
          )}
        </For>
      </div>
    </section>
  );
}
