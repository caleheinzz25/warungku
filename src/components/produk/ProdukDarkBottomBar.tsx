import { Accessor, Show } from "solid-js";
import { InventoryProduct } from "../../store/kasbonStore";

interface ProdukDarkBottomBarProps {
  criticalProducts: Accessor<InventoryProduct[]>;
  onOpenKulak: (prod: InventoryProduct) => void;
}

export function ProdukDarkBottomBar(props: ProdukDarkBottomBarProps) {
  return (
    <Show when={props.criticalProducts().length > 0}>
      <div class="produk-dark-bottom-bar">
        <div class="pdb-left">
          <span class="pdb-dot" />
          <div>
            <div class="pdb-title">
              {props.criticalProducts().length} Barang Menipis
            </div>
            <div class="pdb-sub">
              {props.criticalProducts().map((p) => p.name).slice(0, 3).join(", ")}
            </div>
          </div>
        </div>

        <button
          type="button"
          class="pdb-kulakan-btn"
          onClick={() => {
            const firstCrit = props.criticalProducts()[0];
            if (firstCrit) {
              props.onOpenKulak(firstCrit);
            }
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <circle cx="9" cy="21" r="1.5" fill="currentColor" />
            <circle cx="19" cy="21" r="1.5" fill="currentColor" />
            <path
              d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h9.4a2 2 0 0 0 2-1.6L23 6H6"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>Kulakan</span>
        </button>
      </div>
    </Show>
  );
}
