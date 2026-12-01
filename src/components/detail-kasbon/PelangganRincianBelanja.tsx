import { Accessor, For } from "solid-js";
import { CustomerKasbon, formatRupiah } from "../../store/kasbonStore";
import { ItemIcon } from "../common/ItemIcon";

interface PelangganRincianBelanjaProps {
  customer: Accessor<CustomerKasbon>;
}

export function PelangganRincianBelanja(props: PelangganRincianBelanjaProps) {
  const cust = () => props.customer();

  return (
    <section class="wb-card">
      <div class="rincian-card-header">
        <div>
          <h2 class="rincian-title">Rincian Belanjaan</h2>
          <div class="rincian-sub">Transaksi {cust().txCode}</div>
        </div>
        <span class="badge-count">
          {cust().rincianItems?.length || 0} Macam Barang
        </span>
      </div>

      <div class="rincian-items-list">
        <For each={cust().rincianItems}>
          {(item) => (
            <div class="rincian-item-row">
              <div class="rincian-item-left">
                <ItemIcon type={item.iconType} imageUrl={item.imageUrl} />
                <div>
                  <div class="rincian-item-name">{item.name}</div>
                  <div class="rincian-item-desc">
                    {item.subtitle ||
                      `${item.qty} ${item.unit} • ${formatRupiah(
                        item.unitPrice
                      )} / ${item.unit}`}
                  </div>
                </div>
              </div>
              <div class="rincian-item-price">
                {formatRupiah(item.unitPrice * item.qty)}
              </div>
            </div>
          )}
        </For>
      </div>

      <div class="rincian-footer-meta">
        <span class="rincian-cashier">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <path
              d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
              stroke="#0b6644"
              stroke-width="2"
            />
            <circle cx="8.5" cy="7" r="4" stroke="#0b6644" stroke-width="2" />
            <polyline points="17 11 19 13 23 9" stroke="#0b6644" stroke-width="2" />
          </svg>
          {cust().txCashierName}
        </span>
        <strong class="rincian-datetime">
          {cust().txCreatedDateTime}
        </strong>
      </div>
    </section>
  );
}
