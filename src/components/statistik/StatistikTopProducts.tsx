import { Accessor, For, Show } from "solid-js";
import { formatRupiah } from "../../store/kasbonStore";
import {
  statistikTopSort as topSort,
  setStatistikTopSort as setTopSort,
} from "../../store/uiState";
import { TopProductItem } from "../../types/statistik";

function TopProductThumbnail(props: { type: TopProductItem["thumbType"] }) {
  return (
    <div class={`stat-prod-thumb thumb-${props.type}`}>
      <Show when={props.type === "minyakita"}>
        <svg viewBox="0 0 56 56" width="44" height="44">
          <rect width="56" height="56" rx="10" fill="#fef3c7" />
          <rect x="6" y="36" width="44" height="14" fill="#d97706" opacity="0.25" />
          <path d="M19 15h18l3 29a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3l3-29z" fill="#f59e0b" />
          <rect x="21" y="10" width="14" height="5" rx="2" fill="#dc2626" />
          <rect x="20" y="22" width="16" height="12" rx="2" fill="#fef08a" />
          <circle cx="28" cy="28" r="3.5" fill="#ea580c" />
        </svg>
      </Show>

      <Show when={props.type === "beras"}>
        <svg viewBox="0 0 56 56" width="44" height="44">
          <rect width="56" height="56" rx="10" fill="#e2e8f0" />
          <rect x="8" y="8" width="40" height="40" rx="6" fill="#475569" />
          <rect x="15" y="11" width="26" height="34" rx="4" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2" />
          <rect x="18" y="17" width="20" height="6" rx="1.5" fill="#16a34a" />
          <rect x="20" y="26" width="16" height="4" rx="1" fill="#ef4444" />
          <circle cx="28" cy="36" r="3" fill="#eab308" />
        </svg>
      </Show>

      <Show when={props.type === "telur"}>
        <svg viewBox="0 0 56 56" width="44" height="44">
          <rect width="56" height="56" rx="10" fill="#fed7aa" />
          <rect x="7" y="29" width="42" height="19" rx="4" fill="#9a3412" opacity="0.25" />
          <ellipse cx="19" cy="26" rx="6.5" ry="8.5" fill="#ea580c" />
          <ellipse cx="29" cy="24" rx="6.5" ry="8.5" fill="#d97706" />
          <ellipse cx="38" cy="27" rx="6.5" ry="8.5" fill="#c2410c" />
          <ellipse cx="23" cy="33" rx="6.5" ry="8" fill="#f97316" />
          <ellipse cx="34" cy="33" rx="6.5" ry="8" fill="#ea580c" />
        </svg>
      </Show>

      <Show when={props.type === "gas"}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path d="M9 4h6v3H9V4z" stroke="#0b6644" stroke-width="1.9" stroke-linejoin="round" />
          <rect x="6" y="7" width="12" height="13" rx="4" stroke="#0b6644" stroke-width="1.9" />
          <path d="M6 13.5h12" stroke="#0b6644" stroke-width="1.7" stroke-linecap="round" />
        </svg>
      </Show>

      <Show when={props.type === "indomie"}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path d="M4 12h16a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7z" stroke="#9a3412" stroke-width="1.9" stroke-linejoin="round" />
          <path d="M7 9c1.5-1.5 3.5-1.5 5 0s3.5 1.5 5 0M5 6l14-2" stroke="#9a3412" stroke-width="1.8" stroke-linecap="round" />
        </svg>
      </Show>
    </div>
  );
}

interface StatistikTopProductsProps {
  products: Accessor<TopProductItem[]>;
  onNavigateToProduk: () => void;
}

export function StatistikTopProducts(props: StatistikTopProductsProps) {
  return (
    <section class="stat-white-card">
      <div class="swc-header-row">
        <div>
          <h2 class="swc-title">Produk Sembako Unggulan</h2>
          <p class="swc-subtitle">Kontribusi perputaran barang &amp; cuan</p>
        </div>
        <span class="stat-green-pill">Top 5</span>
      </div>

      {/* Segmented Switcher */}
      <div class="stat-segmented-tabs">
        <button
          type="button"
          class={`sst-btn ${topSort() === "volume" ? "active" : ""}`}
          onClick={() => setTopSort("volume")}
        >
          Paling Laris (Volume)
        </button>
        <button
          type="button"
          class={`sst-btn ${topSort() === "margin" ? "active" : ""}`}
          onClick={() => setTopSort("margin")}
        >
          Margin Laba Tertinggi
        </button>
      </div>

      {/* Top 5 Product List */}
      <div class="stat-top-products-list">
        <Show
          when={props.products().length > 0}
          fallback={
            <div style={{ "text-align": "center", padding: "24px 16px", color: "#64748b", "font-size": "13px" }}>
              Belum ada produk di database. Tambahkan produk di menu Produk untuk melihat peringkat terlaris.
            </div>
          }
        >
          <For each={props.products()}>
            {(prod) => (
              <div
                class="stat-top-prod-row"
                onClick={props.onNavigateToProduk}
              >
                <TopProductThumbnail type={prod.thumbType} />

                <div class="stpr-info">
                  <div class="stpr-name">{prod.name}</div>
                  <div class="stpr-sub">
                    {prod.soldText} • {prod.omzetText}
                  </div>
                </div>

                <div class="stpr-right">
                  <div class="stpr-profit">+{formatRupiah(prod.profit)}</div>
                  <div class="stpr-profit-label">Laba Bersih</div>
                </div>
              </div>
            )}
          </For>
        </Show>
      </div>
    </section>
  );
}
