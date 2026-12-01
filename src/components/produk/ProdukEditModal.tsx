import { Accessor, For, Setter, Show, createSignal } from "solid-js";
import { InventoryProduct } from "../../store/kasbonStore";
import type { SupplierItem } from "../../services/database";
import { ProductThumbnail } from "../common/ProductThumbnail";

interface ProdukEditModalProps {
  product: Accessor<InventoryProduct | null>;
  setProduct: Setter<InventoryProduct | null>;
  suppliers: Accessor<SupplierItem[]>;
  onClose: () => void;
  onSave: (e: Event) => void;
}

export function ProdukEditModal(props: ProdukEditModalProps) {
  return (
    <Show when={props.product()}>
      {(prod) => (
        <div class="wb-modal-backdrop" onClick={props.onClose}>
          <form
            class="wb-modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={props.onSave}
          >
            <div class="wb-modal-header">
              <h3>Ubah Data &amp; Stok Produk</h3>
              <button
                type="button"
                class="modal-close-btn"
                onClick={props.onClose}
              >
                ✕
              </button>
            </div>

            <div class="inline-form">
              <div class="form-section-title">Informasi Barang</div>
              <div class="form-field-group">
                <label class="form-field-label">Nama Barang / Produk *</label>
                <input
                  type="text"
                  value={prod().name}
                  onInput={(e) =>
                    props.setProduct({ ...prod(), name: e.currentTarget.value })
                  }
                  required
                />
              </div>

              <div class="form-field-group">
                <label class="form-field-label">Ikon Visual *</label>
                <select
                  value={prod().visualType}
                  onChange={(e) =>
                    props.setProduct({
                      ...prod(),
                      visualType: e.currentTarget.value as any,
                    })
                  }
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

              {/* Live Visual Preview & Pengaturan Gambar / Ikon */}
              <div
                class="visual-preview-section"
                style="display: flex; gap: 12px; align-items: center; background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 10px 12px; margin-bottom: 12px;"
              >
                <ProductThumbnail
                  type={prod().visualType}
                  imageUrl={prod().imageUrl}
                  size={54}
                />
                <div style="flex: 1; min-width: 0;">
                  <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                    <span style="font-size: 12px; font-weight: 600; color: #f8fafc;">
                      {prod().imageUrl
                        ? "📸 Foto Aktif (dari API / URL)"
                        : "🎨 Menggunakan Ikon Visual"}
                    </span>
                    <Show when={prod().imageUrl}>
                      <button
                        type="button"
                        onClick={() =>
                          props.setProduct({ ...prod(), imageUrl: undefined })
                        }
                        style="background: transparent; border: 1px solid #ef4444; color: #f87171; border-radius: 4px; padding: 2px 6px; font-size: 11px; cursor: pointer;"
                      >
                        Hapus Foto &amp; Pakai Ikon
                      </button>
                    </Show>
                  </div>
                  <div style="margin-top: 4px;">
                    <input
                      type="text"
                      placeholder="URL Gambar Produk (opsional)..."
                      value={prod().imageUrl || ""}
                      onInput={(e) =>
                        props.setProduct({
                          ...prod(),
                          imageUrl: e.currentTarget.value.trim() || undefined,
                        })
                      }
                      style="width: 100%; font-size: 11px; padding: 5px 8px; background: #1e293b; border: 1px solid #475569; border-radius: 6px; color: #cbd5e1;"
                    />
                  </div>
                </div>
              </div>

              {/* Kolom Tag Kategori / Categories (Terpisah, Input dengan Enter & X chip) */}
              {(() => {
                const [tagInput, setTagInput] = createSignal("");
                const tags = () =>
                  (Array.isArray(prod().categories)
                    ? prod().categories!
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
                  props.setProduct({ ...prod(), categories: updated });
                  setTagInput("");
                };

                const removeTag = (indexToRemove: number) => {
                  const updated = tags().filter((_, i) => i !== indexToRemove);
                  props.setProduct({ ...prod(), categories: updated });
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
              })()}

              <div class="form-section-title">Kode &amp; Barcode</div>
              <div class="inline-form-row">
                <div class="form-field-group">
                  <label class="form-field-label">SKU (Kode Barang)</label>
                  <input
                    type="text"
                    value={prod().sku}
                    onInput={(e) =>
                      props.setProduct({ ...prod(), sku: e.currentTarget.value })
                    }
                  />
                </div>
                <div class="form-field-group">
                  <label class="form-field-label">Barcode Fisik</label>
                  <input
                    type="text"
                    value={prod().barcode}
                    onInput={(e) =>
                      props.setProduct({ ...prod(), barcode: e.currentTarget.value })
                    }
                  />
                </div>
              </div>

              <div class="form-section-title">Harga &amp; Keuntungan</div>
              <div class="inline-form-row">
                <div class="form-field-group">
                  <label class="form-field-label">Harga Modal (Rp)</label>
                  <input
                    type="number"
                    value={prod().modalPrice}
                    onInput={(e) =>
                      props.setProduct({
                        ...prod(),
                        modalPrice: parseInt(e.currentTarget.value, 10) || 0,
                      })
                    }
                    required
                  />
                </div>
                <div class="form-field-group">
                  <label class="form-field-label">Harga Jual (Rp)</label>
                  <input
                    type="number"
                    value={prod().sellPrice}
                    onInput={(e) =>
                      props.setProduct({
                        ...prod(),
                        sellPrice: parseInt(e.currentTarget.value, 10) || 0,
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div class="form-section-title">Stok, Satuan &amp; Stepper</div>
              <div class="inline-form-row">
                <div class="form-field-group">
                  <label class="form-field-label">Stok Saat Ini</label>
                  <input
                    type="number"
                    value={prod().stock}
                    onInput={(e) =>
                      props.setProduct({
                        ...prod(),
                        stock: parseInt(e.currentTarget.value, 10) || 0,
                      })
                    }
                    required
                  />
                </div>
                <div class="form-field-group">
                  <label class="form-field-label">Satuan Jual / Unit</label>
                  <select
                    value={prod().unit || "pcs"}
                    onChange={(e) =>
                      props.setProduct({ ...prod(), unit: e.currentTarget.value })
                    }
                    required
                  >
                    <Show
                      when={
                        prod().unit &&
                        !["pcs", "dus", "box", "pack", "renteng", "kg", "liter", "sak", "pouch", "botol", "bungkus", "lusin"].includes(prod().unit)
                      }
                    >
                      <option value={prod().unit}>{prod().unit}</option>
                    </Show>
                    {["pcs", "dus", "box", "pack", "renteng", "kg", "liter", "sak", "pouch", "botol", "bungkus", "lusin"].map((u) => (
                      <option value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div class="inline-form-row">
                <div class="form-field-group">
                  <label class="form-field-label">Batas Stok Kritis</label>
                  <input
                    type="number"
                    value={prod().minSafeStock}
                    onInput={(e) =>
                      props.setProduct({
                        ...prod(),
                        minSafeStock: parseInt(e.currentTarget.value, 10) || 0,
                      })
                    }
                  />
                </div>
                <div class="form-field-group">
                  <label class="form-field-label">Kelipatan +/- Stepper</label>
                  <input
                    type="number"
                    value={prod().stepSize}
                    onInput={(e) =>
                      props.setProduct({
                        ...prod(),
                        stepSize: parseInt(e.currentTarget.value, 10) || 1,
                      })
                    }
                  />
                </div>
              </div>

              <div class="form-section-title">Pemasok / Agen Kulakan (Opsional)</div>
              <div class="form-field-group">
                <label class="form-field-label">Nama Pemasok Kulakan (Opsional)</label>
                <select
                  value={prod().supplierName}
                  onChange={(e) =>
                    props.setProduct({
                      ...prod(),
                      supplierName: e.currentTarget.value,
                    })
                  }
                >
                  <option value="">-- Tidak dipilih (Opsional) --</option>
                  <For each={props.suppliers()}>
                    {(sup) => <option value={sup.name}>{sup.name}</option>}
                  </For>
                  <Show
                    when={
                      prod().supplierName &&
                      !props.suppliers().some((s) => s.name === prod().supplierName)
                    }
                  >
                    <option value={prod().supplierName}>{prod().supplierName}</option>
                  </Show>
                </select>
              </div>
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
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}
    </Show>
  );
}
