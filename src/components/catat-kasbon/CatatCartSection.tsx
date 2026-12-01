import { Accessor, For, Show } from "solid-js";
import { formatRupiah, SembakoItem } from "../../store/kasbonStore";
import {
  catatKasbonItems as items,
  catatKasbonItemSearch as itemSearch,
  setCatatKasbonItemSearch as setItemSearch,
} from "../../store/uiState";
import { ItemIcon } from "../common/ItemIcon";

interface CatatCartSectionProps {
  catalog: Accessor<Omit<SembakoItem, "qty">[]>;
  searchSuggestions: Accessor<Omit<SembakoItem, "qty">[]>;
  getProductStock: (id: string) => number;
  onQuickAddItem: (catalogId: string) => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  showManualForm: Accessor<boolean>;
  onToggleManualForm: () => void;
  manualName: Accessor<string>;
  setManualName: (v: string) => void;
  manualPrice: Accessor<string>;
  setManualPrice: (v: string) => void;
  manualUnit: Accessor<string>;
  setManualUnit: (v: string) => void;
  onAddManualItem: (e: Event) => void;
  onBarcodeClick: () => void;
}

export function CatatCartSection(props: CatatCartSectionProps) {
  return (
    <section class="wb-card">
      <div class="wb-card-header">
        <div class="wb-card-title-group">
          <div class="section-icon section-icon-green">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" stroke="#0b6644" stroke-width="2" />
              <line x1="3" y1="6" x2="21" y2="6" stroke="#0b6644" stroke-width="2" />
              <path d="M16 10a4 4 0 0 1-8 0" stroke="#0b6644" stroke-width="2" />
            </svg>
          </div>
          <h2>Daftar Belanjaan Sembako</h2>
        </div>

        <span class="badge-count">{items().length} Barang</span>
      </div>

      {/* Search Sembako + Barcode Button */}
      <div class="sembako-search-row">
        <div class="sembako-search-input">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <circle cx="11" cy="11" r="7" stroke="#64748b" stroke-width="2" />
            <path d="M20 20L16.5 16.5" stroke="#64748b" stroke-width="2" stroke-linecap="round" />
          </svg>
          <input
            type="text"
            placeholder="Ketik sembako..."
            value={itemSearch()}
            onInput={(e) => setItemSearch(e.currentTarget.value)}
          />
        </div>
        <button
          type="button"
          class="barcode-btn"
          title="Scan Barcode Sembako"
          onClick={props.onBarcodeClick}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M4 7V5a1 1 0 0 1 1-1h2M4 17v2a1 1 0 0 0 1 1h2M18 4h2a1 1 0 0 1 1 1v2M18 20h2a1 1 0 0 0 1-1v-2" stroke="#ffffff" stroke-width="2" stroke-linecap="round" />
            <line x1="8" y1="7" x2="8" y2="17" stroke="#ffffff" stroke-width="2" stroke-linecap="round" />
            <line x1="12" y1="7" x2="12" y2="17" stroke="#ffffff" stroke-width="2" stroke-linecap="round" />
            <line x1="16" y1="7" x2="16" y2="17" stroke="#ffffff" stroke-width="2" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <Show when={props.searchSuggestions().length > 0}>
        <div class="search-suggestions">
          <For each={props.searchSuggestions()}>
            {(sug) => {
              const inCart = () =>
                items().find((i) => i.id === sug.id)?.qty || 0;
              const stockAvail = () => sug.stock ?? 0;
              const isOutOfStock = () => stockAvail() <= 0;
              const isMaxReached = () => inCart() >= stockAvail();

              return (
                <button
                  type="button"
                  class="suggestion-row"
                  disabled={isOutOfStock() || isMaxReached()}
                  onClick={() => props.onQuickAddItem(sug.id)}
                >
                  <span>
                    {sug.name}{" "}
                    <span style={{ "font-size": "11px", color: isOutOfStock() || isMaxReached() ? "#dc2626" : "#64748b" }}>
                      ({isOutOfStock() ? "Habis" : isMaxReached() ? "Maksimal" : `Stok: ${stockAvail()}`})
                    </span>
                  </span>
                  <span class="suggestion-price">
                    + {formatRupiah(sug.unitPrice)}/{sug.unit}
                  </span>
                </button>
              );
            }}
          </For>
        </div>
      </Show>

      {/* Quick Add 1-Click */}
      <div class="quick-add-section">
        <div class="quick-add-label">
          Tambah <strong>Cepat 1-Klik:</strong>
        </div>
        <div class="quick-chips-row">
          <For each={props.catalog().slice(0, 8)}>
            {(catItem) => {
              const inCart = () =>
                items().find((i) => i.id === catItem.id)?.qty || 0;
              const stockAvail = () => catItem.stock ?? 0;
              const isOutOfStock = () => stockAvail() <= 0;
              const isRedLine = () => stockAvail() > 0 && stockAvail() <= 5;
              const isMaxReached = () => inCart() >= stockAvail();

              return (
                <button
                  type="button"
                  class="quick-chip"
                  classList={{
                    "chip-disabled": isOutOfStock() || isMaxReached(),
                    "chip-redline": isRedLine() && !isMaxReached(),
                  }}
                  disabled={isOutOfStock() || isMaxReached()}
                  onClick={() => props.onQuickAddItem(catItem.id)}
                  title={
                    isOutOfStock()
                      ? `Stok ${catItem.name} habis!`
                      : isRedLine()
                      ? `Red Line: Sisa ${stockAvail()} ${catItem.unit}!`
                      : isMaxReached()
                      ? `Semua stok sudah di kasbon (${stockAvail()} ${catItem.unit})`
                      : `Sisa stok: ${stockAvail()} ${catItem.unit}`
                  }
                >
                  <span class="plus-green">{isOutOfStock() ? "✕" : "+"}</span>{" "}
                  {catItem.name.split(" ").slice(0, 2).join(" ")}
                  <span
                    style={{
                      "font-size": "10.5px",
                      "font-weight": isRedLine() ? "800" : "600",
                      color: isRedLine() ? "#e11d48" : "inherit",
                      opacity: isRedLine() ? 1 : 0.75,
                      "margin-left": "2px",
                    }}
                  >
                    {isOutOfStock() ? "(Habis)" : `(${stockAvail()})`}
                  </span>
                </button>
              );
            }}
          </For>
        </div>
      </div>

      {/* Item Cards List */}
      <div class="sembako-items-list">
        <For each={items()}>
          {(item) => (
            <div class="sembako-item-card">
              <div class="sembako-item-top">
                <div class="sembako-item-info">
                  <ItemIcon type={item.iconType} imageUrl={item.imageUrl} />
                  <div>
                    <div class="sembako-item-name">{item.name}</div>
                    <div class="sembako-item-unit">
                      {formatRupiah(item.unitPrice)} / {item.unit}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  class="trash-btn"
                  onClick={() => props.onRemoveItem(item.id)}
                  aria-label="Hapus barang"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                    <line x1="10" y1="11" x2="10" y2="17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                    <line x1="14" y1="11" x2="14" y2="17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                  </svg>
                </button>
              </div>

              <div class="sembako-item-bottom">
                <div class="qty-stepper">
                  <button
                    type="button"
                    class="stepper-btn"
                    onClick={() => props.onUpdateQty(item.id, -1)}
                    aria-label="Kurangi jumlah"
                  >
                    −
                  </button>
                  <span class="stepper-value">{item.qty}</span>
                  <button
                    type="button"
                    class="stepper-btn"
                    disabled={item.qty >= props.getProductStock(item.id)}
                    onClick={() => props.onUpdateQty(item.id, 1)}
                    title={
                      item.qty >= props.getProductStock(item.id)
                        ? `Batas stok maksimal (${props.getProductStock(item.id)} ${item.unit})`
                        : "Tambah barang"
                    }
                    aria-label="Tambah jumlah"
                  >
                    +
                  </button>
                </div>

                <div style={{ "text-align": "right" }}>
                  <div class="sembako-subtotal">
                    {formatRupiah(item.unitPrice * item.qty)}
                  </div>
                  <Show when={!item.id.startsWith("manual-") && props.getProductStock(item.id) < 999999}>
                    <div
                      style={{
                        "font-size": "10.5px",
                        color:
                          item.qty >= props.getProductStock(item.id)
                            ? "#dc2626"
                            : props.getProductStock(item.id) <= 5
                            ? "#e11d48"
                            : "#64748b",
                        "font-weight": props.getProductStock(item.id) <= 5 ? "800" : "500",
                      }}
                    >
                      {item.qty >= props.getProductStock(item.id)
                        ? `Maksimal stok (${props.getProductStock(item.id)} ${item.unit})`
                        : props.getProductStock(item.id) <= 5
                        ? `Red Line: Sisa ${props.getProductStock(item.id)} ${item.unit}`
                        : `Stok toko: ${props.getProductStock(item.id)} ${item.unit}`}
                    </div>
                  </Show>
                </div>
              </div>
            </div>
          )}
        </For>
      </div>

      <Show when={props.showManualForm()}>
        <form class="inline-form" onSubmit={props.onAddManualItem}>
          <div class="inline-form-title">Tambah Barang Manual / Eceran</div>
          <input
            type="text"
            placeholder="Nama Barang (cth: Kopi Kapal Api Renceng)"
            value={props.manualName()}
            onInput={(e) => props.setManualName(e.currentTarget.value)}
            required
          />
          <div class="inline-form-row">
            <input
              type="number"
              placeholder="Harga Satuan (Rp)"
              value={props.manualPrice()}
              onInput={(e) => props.setManualPrice(e.currentTarget.value)}
              required
            />
            <input
              type="text"
              placeholder="Satuan (bks/kg/pcs)"
              value={props.manualUnit()}
              onInput={(e) => props.setManualUnit(e.currentTarget.value)}
            />
          </div>
          <div class="inline-form-actions">
            <button
              type="button"
              class="btn-secondary-sm"
              onClick={props.onToggleManualForm}
            >
              Batal
            </button>
            <button type="submit" class="btn-primary-sm">
              + Masukkan ke Daftar
            </button>
          </div>
        </form>
      </Show>

      {/* Manual Item Button */}
      <button
        type="button"
        class="manual-item-btn"
        onClick={props.onToggleManualForm}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" stroke-width="2" />
          <path d="M12 18v-6M9 15h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
        <span>+ Tambah Barang Manual / Eceran Lain</span>
      </button>
    </section>
  );
}
