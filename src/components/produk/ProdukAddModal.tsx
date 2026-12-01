import { Accessor, For, Show, createSignal } from "solid-js";
import type { SupplierItem } from "../../services/database";
import { ProductThumbnail } from "../common/ProductThumbnail";

interface ProdukAddModalProps {
  show: Accessor<boolean>;
  onClose: () => void;
  form: any;
  suppliers: Accessor<SupplierItem[]>;
  isSearchingBarcode: Accessor<boolean>;
  barcodeFoundSource: Accessor<string | null>;
  productPreview?: Accessor<{
    imageUrl?: string;
    brand?: string;
    quantity?: string;
    source?: string;
  } | null>;
  onQueryBarcode: (val?: string) => void;
  onScanBarcode: () => void;
}

export function ProdukAddModal(props: ProdukAddModalProps) {
  return (
    <Show when={props.show()}>
      <div class="wb-modal-backdrop" onClick={props.onClose}>
        <form
          class="wb-modal-card"
          onClick={(e) => e.stopPropagation()}
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            props.form.handleSubmit();
          }}
        >
          <div class="wb-modal-header">
            <h3>Tambah Produk Sembako</h3>
            <button
              type="button"
              class="modal-close-btn"
              onClick={props.onClose}
            >
              ✕
            </button>
          </div>

          <div class="inline-form">
            {/* Kartu Informasi Pratinjau dari Open Food Facts / Barcode Database */}
            <Show when={props.productPreview && props.productPreview()}>
              {(prev) => (
                <div
                  class="off-product-preview-card"
                  style="display: flex; gap: 12px; align-items: center; background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 8px; padding: 10px 12px; margin-bottom: 14px;"
                >
                  <Show
                    when={prev().imageUrl}
                    fallback={
                      <div style="width: 46px; height: 46px; border-radius: 6px; background: #dcfce7; display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0;">
                        🍱
                      </div>
                    }
                  >
                    <img
                      src={prev().imageUrl}
                      alt="Foto Produk"
                      style="width: 46px; height: 46px; object-fit: contain; border-radius: 6px; background: white; border: 1px solid #cbd5e1; flex-shrink: 0;"
                    />
                  </Show>
                  <div style="flex: 1; min-width: 0;">
                    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                      <span style="font-size: 11px; font-weight: 700; color: #047857; background: #d1fae5; padding: 2px 6px; border-radius: 4px;">
                        ✓ {prev().source || "Open Food Facts"}
                      </span>
                      <Show when={prev().brand}>
                        <span style="font-size: 11px; color: #334155; font-weight: 600;">
                          Merek: {prev().brand}
                        </span>
                      </Show>
                      <Show when={prev().quantity}>
                        <span style="font-size: 11px; color: #64748b;">
                          ({prev().quantity})
                        </span>
                      </Show>
                    </div>
                    <div style="font-size: 11px; color: #059669; margin-top: 3px;">
                      Data JSON berhasil diisikan ke kolom form produk secara otomatis.
                    </div>
                  </div>
                </div>
              )}
            </Show>

            {/* Section 1: Informasi Dasar */}
            <div class="form-section-title">Informasi Barang</div>
            <props.form.Field
              name="name"
              validators={{
                onChange: ({ value }: { value: string }) =>
                  !value.trim()
                    ? "Nama barang wajib diisi"
                    : value.trim().length < 3
                    ? "Minimal 3 karakter"
                    : undefined,
              }}
              children={(field: any) => (
                <div class="form-field-group">
                  <label class="form-field-label">Nama Barang / Produk *</label>
                  <input
                    type="text"
                    placeholder="cth: Telur Ayam Negeri 1kg / Minyakita 2L"
                    value={field().state.value}
                    onInput={(e) => field().handleChange(e.currentTarget.value)}
                    onBlur={field().handleBlur}
                    required
                  />
                  <Show when={field().state.meta.errors.length > 0}>
                    <div class="form-field-error">
                      {String(field().state.meta.errors[0])}
                    </div>
                  </Show>
                </div>
              )}
            />

            <props.form.Field
              name="visualType"
              children={(field: any) => (
                <div class="form-field-group">
                  <label class="form-field-label">Ikon Visual Kartu *</label>
                  <select
                    value={field().state.value}
                    onChange={(e) => field().handleChange(e.currentTarget.value as any)}
                  >
                    <option value="minyak">🛢️ Minyak Goreng</option>
                    <option value="beras">🌾 Beras &amp; Biji-bijian</option>
                    <option value="telur">🥚 Telur Ayam</option>
                    <option value="gula">🧂 Gula Pasir</option>
                    <option value="indomie">🍜 Indomie &amp; Mie Instan</option>
                    <option value="gas">🔋 Gas Elpiji</option>
                    <option value="snack">🍪 Snack &amp; Biskuit</option>
                    <option value="minuman">🧃 Minuman &amp; Kopi/Teh</option>
                    <option value="sabun">🧼 Sabun &amp; Kebersihan</option>
                    <option value="rokok">🚬 Rokok &amp; Korek</option>
                    <option value="roti">🍞 Roti &amp; Kue</option>
                    <option value="kaleng">🥫 Makanan Kaleng / Sarden</option>
                    <option value="tepung">🌾 Tepung Terigu</option>
                    <option value="bumbu">🌶️ Bumbu Dapur &amp; Sambal</option>
                    <option value="obat">💊 Obat &amp; Suplemen</option>
                    <option value="air">💧 Air Mineral &amp; Galon</option>
                    <option value="custom">📦 Produk Lainnya / Umum</option>
                  </select>
                </div>
              )}
            />

            {/* Live Visual Preview & Pengaturan Gambar / Ikon */}
            <div
              class="visual-preview-section"
              style="display: flex; gap: 12px; align-items: center; background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 10px 12px; margin-bottom: 12px;"
            >
              <ProductThumbnail
                type={props.form.getFieldValue("visualType")}
                imageUrl={props.form.getFieldValue("imageUrl")}
                size={54}
              />
              <div style="flex: 1; min-width: 0;">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                  <span style="font-size: 12px; font-weight: 600; color: #f8fafc;">
                    {props.form.getFieldValue("imageUrl")
                      ? "📸 Foto Aktif (dari API / URL)"
                      : "🎨 Menggunakan Ikon Visual"}
                  </span>
                  <Show when={props.form.getFieldValue("imageUrl")}>
                    <button
                      type="button"
                      onClick={() => props.form.setFieldValue("imageUrl", "")}
                      style="background: transparent; border: 1px solid #ef4444; color: #f87171; border-radius: 4px; padding: 2px 6px; font-size: 11px; cursor: pointer;"
                    >
                      Hapus Foto &amp; Pakai Ikon
                    </button>
                  </Show>
                </div>
                <div style="margin-top: 4px;">
                  <props.form.Field
                    name="imageUrl"
                    children={(field: any) => (
                      <input
                        type="text"
                        placeholder="URL Gambar Produk (opsional, otomatis terisi dari API)..."
                        value={field().state.value || ""}
                        onInput={(e) => field().handleChange(e.currentTarget.value)}
                        style="width: 100%; font-size: 11px; padding: 5px 8px; background: #1e293b; border: 1px solid #475569; border-radius: 6px; color: #cbd5e1;"
                      />
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Kolom Tag Kategori / Categories (Terpisah, Input dengan Enter & X chip) */}
            <props.form.Field
              name="categories"
              children={(field: any) => {
                const [tagInput, setTagInput] = createSignal("");
                const tags = () =>
                  (Array.isArray(field().state.value)
                    ? field().state.value
                    : []) as string[];

                const addTag = (text: string) => {
                  const trimmed = text.trim();
                  if (!trimmed) return;
                  const current = tags();
                  const parts = trimmed
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const updated = [...current];
                  for (const p of parts) {
                    if (
                      !updated.some(
                        (t) => t.toLowerCase() === p.toLowerCase()
                      )
                    ) {
                      updated.push(p);
                    }
                  }
                  field().handleChange(updated);
                  setTagInput("");
                };

                const removeTag = (indexToRemove: number) => {
                  const updated = tags().filter((_, i) => i !== indexToRemove);
                  field().handleChange(updated);
                };

                const handleKeyDown = (e: KeyboardEvent) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    e.stopPropagation();
                    addTag(tagInput());
                  } else if (
                    e.key === "Backspace" &&
                    !tagInput() &&
                    tags().length > 0
                  ) {
                    removeTag(tags().length - 1);
                  }
                };

                return (
                  <div class="form-field-group" style="margin-top: 4px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                      <label class="form-field-label" style="margin-bottom: 0;">
                        Categories / Label Tag Produk
                      </label>
                      <span style="font-size: 11px; color: #94a3b8;">
                        Tekan Enter atau koma untuk buat tag
                      </span>
                    </div>

                    <div
                      class="tag-input-container"
                      style="display: flex; flex-wrap: wrap; gap: 6px; padding: 6px 10px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; min-height: 44px; align-items: center;"
                    >
                      <For each={tags()}>
                        {(tag, idx) => (
                          <span
                            class="category-tag-chip"
                            style="display: inline-flex; align-items: center; gap: 4px; background: rgba(16, 185, 129, 0.16); border: 1px solid rgba(16, 185, 129, 0.4); color: #34d399; font-size: 12px; font-weight: 500; padding: 2px 8px; border-radius: 6px;"
                          >
                            <span>{tag}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                removeTag(idx());
                              }}
                              style="background: transparent; border: none; color: #6ee7b7; cursor: pointer; padding: 0 2px; font-size: 12px; font-weight: bold; line-height: 1; display: inline-flex; align-items: center;"
                              title={`Hapus tag ${tag}`}
                            >
                              ✕
                            </button>
                          </span>
                        )}
                      </For>

                      <input
                        type="text"
                        placeholder={
                          tags().length === 0
                            ? "Ketik tag lalu tekan Enter (cth: Snack, Wafer, Cokelat)..."
                            : "+ Tambah tag..."
                        }
                        value={tagInput()}
                        onInput={(e) => setTagInput(e.currentTarget.value)}
                        onKeyDown={handleKeyDown}
                        onBlur={() => {
                          if (tagInput().trim()) addTag(tagInput());
                        }}
                        style="flex: 1; min-width: 130px; background: transparent; border: none; color: #f8fafc; font-size: 13px; outline: none; padding: 3px 4px;"
                      />
                    </div>
                  </div>
                );
              }}
            />

            {/* Section 2: Identifikasi & Barcode */}
            <div class="form-section-title">Kode &amp; Barcode</div>

            {/* Barcode Fisik (Full-width dengan aksi Cari & Scan yang lapang dan proporsional) */}
            <props.form.Field
              name="barcode"
              children={(field: any) => (
                <div class="form-field-group">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                    <label class="form-field-label" style="margin-bottom: 0;">
                      Barcode Fisik
                    </label>
                    <button
                      type="button"
                      class="btn-cari-barcode"
                      style="background: #0284c7; color: white; border: none; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;"
                      disabled={props.isSearchingBarcode()}
                      onClick={() => props.onQueryBarcode(field().state.value)}
                    >
                      <Show
                        when={props.isSearchingBarcode()}
                        fallback={
                          <>
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="2.5"
                            >
                              <circle cx="11" cy="11" r="8" />
                              <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                            <span>Cari di Open Food Facts</span>
                          </>
                        }
                      >
                        <span>Mencari data...</span>
                      </Show>
                    </button>
                  </div>

                  <div style="display: flex; gap: 8px; align-items: center;">
                    <input
                      type="text"
                      placeholder="Ketik/scan barcode (cth: 89988661100)"
                      value={field().state.value}
                      onInput={(e) => field().handleChange(e.currentTarget.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          props.onQueryBarcode(field().state.value);
                        }
                      }}
                      style="flex: 1;"
                    />
                    <button
                      type="button"
                      title="Pindai Kamera"
                      style="background: #0b6644; color: white; border: none; border-radius: 8px; height: 42px; padding: 0 14px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-size: 13px; font-weight: 600; flex-shrink: 0;"
                      onClick={props.onScanBarcode}
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M4 7V5a1 1 0 0 1 1-1h2M4 17v2a1 1 0 0 0 1 1h2M18 4h2a1 1 0 0 1 1 1v2M18 20h2a1 1 0 0 0 1-1v-2"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                        />
                        <line
                          x1="9"
                          y1="7"
                          x2="9"
                          y2="17"
                          stroke="currentColor"
                          stroke-width="2"
                        />
                        <line
                          x1="14"
                          y1="7"
                          x2="14"
                          y2="17"
                          stroke="currentColor"
                          stroke-width="2"
                        />
                      </svg>
                      <span>Scan</span>
                    </button>
                  </div>

                  <Show when={props.barcodeFoundSource()}>
                    <span style="font-size: 11px; color: #38bdf8; font-weight: 600; margin-top: 4px; display: block;">
                      ✓ Terisi otomatis dari: {props.barcodeFoundSource()}
                    </span>
                  </Show>
                </div>
              )}
            />

            {/* SKU (Kode Barang) */}
            <props.form.Field
              name="sku"
              children={(field: any) => (
                <div class="form-field-group" style="margin-top: 6px;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                    <label class="form-field-label" style="margin-bottom: 0;">
                      SKU (Kode Barang)
                    </label>
                    <span style="font-size: 11px; color: #94a3b8;">
                      Otomatis dibuat jika kosong
                    </span>
                  </div>
                  <input
                    type="text"
                    placeholder="cth: SKU-DAP-01 (opsional)"
                    value={field().state.value}
                    onInput={(e) => field().handleChange(e.currentTarget.value)}
                  />
                </div>
              )}
            />

            {/* Section 3: Harga & Margin */}
            <div class="form-section-title">Harga Modal &amp; Jual</div>
            <div class="inline-form-row">
              <props.form.Field
                name="modalPrice"
                children={(field: any) => (
                  <div class="form-field-group">
                    <label class="form-field-label">Harga Modal (Rp) *</label>
                    <input
                      type="number"
                      placeholder="24500"
                      value={field().state.value}
                      onInput={(e) => field().handleChange(e.currentTarget.value)}
                      required
                    />
                  </div>
                )}
              />
              <props.form.Field
                name="sellPrice"
                children={(field: any) => (
                  <div class="form-field-group">
                    <label class="form-field-label">Harga Jual (Rp) *</label>
                    <input
                      type="number"
                      placeholder="28000"
                      value={field().state.value}
                      onInput={(e) => field().handleChange(e.currentTarget.value)}
                      required
                    />
                  </div>
                )}
              />
            </div>

            {/* Section 4: Persediaan & Satuan */}
            <div class="form-section-title">Stok &amp; Satuan</div>
            <div class="inline-form-row">
              <props.form.Field
                name="stock"
                children={(field: any) => (
                  <div class="form-field-group">
                    <label class="form-field-label">Stok Awal *</label>
                    <input
                      type="number"
                      placeholder="20"
                      value={field().state.value}
                      onInput={(e) => field().handleChange(e.currentTarget.value)}
                      required
                    />
                  </div>
                )}
              />
              <props.form.Field
                name="unit"
                children={(field: any) => {
                  const baseUnits = ["pcs", "dus", "box", "pack", "renteng", "kg", "liter", "sak", "pouch", "botol", "bungkus", "lusin"];
                  const currentVal = () => String(field().state.value || "pcs").trim();
                  return (
                    <div class="form-field-group">
                      <label class="form-field-label">Satuan Jual / Unit *</label>
                      <select
                        value={currentVal()}
                        onChange={(e) => field().handleChange(e.currentTarget.value)}
                        required
                      >
                        <Show when={currentVal() && !baseUnits.includes(currentVal())}>
                          <option value={currentVal()}>{currentVal()}</option>
                        </Show>
                        {baseUnits.map((u) => (
                          <option value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                  );
                }}
              />
            </div>

            <div class="inline-form-row">
              <props.form.Field
                name="minSafeStock"
                children={(field: any) => (
                  <div class="form-field-group">
                    <label class="form-field-label">Batas Stok Kritis</label>
                    <input
                      type="number"
                      placeholder="5"
                      value={field().state.value}
                      onInput={(e) => field().handleChange(e.currentTarget.value)}
                    />
                  </div>
                )}
              />
              <props.form.Field
                name="stepSize"
                children={(field: any) => (
                  <div class="form-field-group">
                    <label class="form-field-label">Kelipatan +/- Stepper</label>
                    <input
                      type="number"
                      placeholder="1"
                      value={field().state.value}
                      onInput={(e) => field().handleChange(e.currentTarget.value)}
                    />
                  </div>
                )}
              />
            </div>

            {/* Section 5: Pemasok / Supplier */}
            <div class="form-section-title">Pemasok / Agen Kulakan (Opsional)</div>
            <props.form.Field
              name="supplierName"
              children={(field: any) => (
                <div class="form-field-group">
                  <label class="form-field-label">Nama Pemasok Kulakan (Opsional)</label>
                  <select
                    value={field().state.value}
                    onChange={(e) => field().handleChange(e.currentTarget.value)}
                  >
                    <option value="">-- Tidak dipilih (Opsional) --</option>
                    <For each={props.suppliers()}>
                      {(sup) => <option value={sup.name}>{sup.name}</option>}
                    </For>
                    <Show
                      when={
                        field().state.value &&
                        !props.suppliers().some((s) => s.name === field().state.value)
                      }
                    >
                      <option value={field().state.value}>{field().state.value}</option>
                    </Show>
                  </select>
                  <span style="font-size: 11px; color: #64748b; margin-top: 3px; display: block;">
                    Daftarkan banyak pemasok di halaman Profil.
                  </span>
                </div>
              )}
            />
          </div>

          <div class="wb-modal-footer">
            <button
              type="button"
              class="btn-secondary-sm"
              onClick={props.onClose}
            >
              Batal
            </button>
            <button type="submit" class="simpan-kasbon-btn">
              Simpan Produk
            </button>
          </div>
        </form>
      </div>
    </Show>
  );
}
