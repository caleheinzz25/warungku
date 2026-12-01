import { Accessor, For } from "solid-js";
import { Link } from "@tanstack/solid-router";
import { formatRupiah, KasirSaleTransaction } from "../../store/kasbonStore";

interface KasirHistorySectionProps {
  kasirSales: Accessor<KasirSaleTransaction[]>;
  todayOmzet: Accessor<number>;
}

export function KasirHistorySection(props: KasirHistorySectionProps) {
  return (
    <section class="wb-card">
      <div class="wb-card-header">
        <div class="wb-card-title-group">
          <div class="section-icon section-icon-blue">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="#0369a1" stroke-width="2" />
              <polyline
                points="12 7 12 12 15 15"
                stroke="#0369a1"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
          </div>
          <h2>Riwayat Kasir Hari Ini</h2>
        </div>
        <span class="badge-count">{formatRupiah(props.todayOmzet())}</span>
      </div>

      <div class="kasir-history-list">
        <For each={props.kasirSales().slice(0, 4)}>
          {(sale) => (
            <div class="kasir-history-item">
              <div>
                <div class="kh-top-line">
                  <strong>{sale.invoiceNo}</strong> • {sale.customerName}
                </div>
                <div class="kh-sub-line">
                  {sale.time} • {sale.items.length} jenis barang
                </div>
              </div>
              <div class="kh-right">
                <span class={`kh-method-pill kh-method-${sale.method}`}>
                  {sale.method.toUpperCase()}
                </span>
                <div class="kh-amount">{formatRupiah(sale.totalBelanja)}</div>
              </div>
            </div>
          )}
        </For>
      </div>

      <Link to="/catat-kasbon" class="manual-item-btn link-no-decor">
        <span>Buka Halaman Catat Kasbon Baru →</span>
      </Link>
    </section>
  );
}
