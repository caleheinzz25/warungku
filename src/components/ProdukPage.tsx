import { createMemo, createSignal, For, Show, onMount, onCleanup } from "solid-js";
import { createForm } from "@tanstack/solid-form";
import {
  useKasbonStore,
  type InventoryProduct,
  mapDbToInventoryProduct,
} from "../store/kasbonStore";
import {
  insertData,
  updateData,
  getCurrentTokoId,
  generateUUID,
  recordActivity,
  getSuppliers,
  type SupplierItem,
} from "../services/database";
import {
  produkSearchQuery as searchQuery,
  setProdukSearchQuery as setSearchQuery,
  produkActiveFilter as activeFilter,
  setProdukActiveFilter as setActiveFilter,
} from "../store/uiState";
import {
  scanBarcode,
  openAppSettings,
  lookupProductDetails,
  isAndroidMobile,
} from "../services/scanner";
import {
  ProdukHeaderSummary,
  ProdukMendesakSection,
  ProdukFilterBar,
  ProdukItemCard,
  ProdukDarkBottomBar,
  ProdukKulakModal,
  ProdukEditModal,
  ProdukAddModal,
} from "./produk";

export { type InventoryProduct, mapDbToInventoryProduct };

export default function ProdukPage() {
  const {
    showToast,
    showNotification,
    inventoryProducts: products,
    setInventoryProducts: setProducts,
    syncWarungStoreWithDb,
  } = useKasbonStore();

  const [showAddModal, setShowAddModal] = createSignal(false);
  const [suppliers, setSuppliers] = createSignal<SupplierItem[]>(
    getSuppliers(getCurrentTokoId())
  );

  const refreshSuppliers = () => {
    setSuppliers(getSuppliers(getCurrentTokoId()));
  };

  onMount(() => {
    refreshSuppliers();
    window.addEventListener("warungku-suppliers-changed", refreshSuppliers);
    window.addEventListener("warungku-toko-changed", refreshSuppliers);
    onCleanup(() => {
      window.removeEventListener("warungku-suppliers-changed", refreshSuppliers);
      window.removeEventListener("warungku-toko-changed", refreshSuppliers);
    });
  });
  const [editingProduct, setEditingProduct] =
    createSignal<InventoryProduct | null>(null);
  const [kulakanProduct, setKulakanProduct] =
    createSignal<InventoryProduct | null>(null);
  const [kulakQty, setKulakQty] = createSignal(15);
  const [isSyncing, setIsSyncing] = createSignal(false);

  const handleRefresh = async () => {
    setIsSyncing(true);
    try {
      await syncWarungStoreWithDb(true);
      showToast("Data inventaris berhasil disinkronkan!");
    } catch (err: any) {
      showToast(`Gagal sinkron: ${err?.message || err}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const RED_LINE_STOCK = 5;

  const criticalProducts = createMemo(() =>
    products().filter(
      (p) =>
        p.stock <= Math.max(p.minSafeStock || RED_LINE_STOCK, RED_LINE_STOCK)
    )
  );

  const berasCount = createMemo(
    () => products().filter((p) => p.category === "beras").length
  );

  const dapurCount = createMemo(
    () =>
      products().filter((p) => p.category === "dapur" || p.category === "gas")
        .length
  );

  const totalAssetValue = createMemo(() =>
    products().reduce((sum, p) => sum + p.modalPrice * p.stock, 0)
  );

  const assetDisplay = createMemo(() => {
    const val = totalAssetValue();
    if (val >= 1_000_000) {
      const millions = val / 1_000_000;
      return millions % 1 === 0
        ? `${millions.toFixed(0)}jt`
        : `${millions.toFixed(1)}jt`;
    }
    if (val >= 1_000) {
      return `${Math.round(val / 1_000)}rb`;
    }
    return `${val}`;
  });

  const filteredProducts = createMemo(() => {
    const q = searchQuery().trim().toLowerCase();
    return products().filter((p) => {
      const matchTags =
        p.categories?.some((t) => t.toLowerCase().includes(q)) ?? false;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        matchTags;
      if (!matchQ) return false;

      if (activeFilter() === "kritis")
        return (
          p.stock <= Math.max(p.minSafeStock || RED_LINE_STOCK, RED_LINE_STOCK)
        );
      if (activeFilter() === "beras") return p.category === "beras";
      if (activeFilter() === "dapur")
        return p.category === "dapur" || p.category === "gas";
      return true;
    });
  });

  onMount(() => {
    syncWarungStoreWithDb();
  });

  // @tanstack/solid-form: Type-safe form with validation for adding new products
  const addProductForm = createForm(() => ({
    defaultValues: {
      name: "",
      sku: "",
      barcode: "",
      category: "dapur" as InventoryProduct["category"],
      categories: [] as string[],
      visualType: "minyak" as InventoryProduct["visualType"],
      imageUrl: "",
      modalPrice: "15000",
      sellPrice: "18000",
      stock: "20",
      minSafeStock: "5",
      unit: "pcs",
      stepSize: "1",
      supplierName: "",
    },
    onSubmit: async ({ value }) => {
      const name = value.name.trim();
      if (!name) return;
      const modal =
        parseInt(String(value.modalPrice).replace(/\D/g, ""), 10) || 0;
      const sell =
        parseInt(String(value.sellPrice).replace(/\D/g, ""), 10) || 0;
      const stk = parseInt(String(value.stock).replace(/\D/g, ""), 10) || 0;
      const minStock =
        parseInt(String(value.minSafeStock).replace(/\D/g, ""), 10) || 5;
      const step =
        parseInt(String(value.stepSize).replace(/\D/g, ""), 10) || 1;

      const finalCategories = Array.isArray(value.categories)
        ? value.categories
        : [];

      // Otomatis tentukan kategori sistem berdasarkan visual & tag
      const derivedCategory: InventoryProduct["category"] =
        value.visualType === "beras" ||
        finalCategories.some((c) => c.toLowerCase().includes("beras"))
          ? "beras"
          : value.visualType === "indomie" ||
            finalCategories.some((c) => c.toLowerCase().includes("mie"))
          ? "mie"
          : value.visualType === "gas" ||
            finalCategories.some((c) => c.toLowerCase().includes("gas"))
          ? "gas"
          : "dapur";

      const catCode = derivedCategory.slice(0, 3).toUpperCase();
      const randomSuffix = Math.floor(10 + Math.random() * 90);
      const finalSku =
        value.sku.trim() ||
        `SKU-${catCode}-${products().length + 1}${randomSuffix}`;
      const finalBarcode = value.barcode.trim() || "Tanpa Barcode";
      const finalSupplier = value.supplierName.trim();
      const finalUnit = value.unit.trim() || "pcs";

      const newItem: InventoryProduct = {
        id: generateUUID(),
        name,
        sku: finalSku,
        barcode: finalBarcode,
        modalPrice: modal,
        sellPrice: sell,
        stock: stk,
        minSafeStock: minStock,
        unit: finalUnit,
        stepSize: step,
        category: derivedCategory,
        categories: finalCategories,
        supplierName: finalSupplier,
        visualType: value.visualType,
        imageUrl: value.imageUrl?.trim() || undefined,
      };

      setProducts((prev) => [newItem, ...prev]);

      const insertPayload: Record<string, any> = {
        id: newItem.id,
        sku: newItem.sku,
        name: newItem.name,
        category: newItem.category,
        toko_id: getCurrentTokoId(),
        harga_beli: newItem.modalPrice,
        harga_jual: newItem.sellPrice,
        stock: newItem.stock,
        min_stock: newItem.minSafeStock,
        unit: newItem.unit,
        barcode: newItem.barcode,
        visual_type: newItem.visualType,
        step_size: newItem.stepSize,
        supplier: newItem.supplierName,
        categories: newItem.categories,
        image_url: newItem.imageUrl,
      };

      insertData("barang", insertPayload).catch((err) => {
        if (String(err).includes("categories")) {
          const { categories: _omit, ...rest } = insertPayload;
          insertData("barang", rest).catch((e) =>
            console.warn("[ProdukPage] Retry insert failed:", e)
          );
        } else {
          console.warn("[ProdukPage] Persist product failed:", err);
        }
      });

      recordActivity({
        action_type: "stok_tambah",
        title: "Tambah Produk Baru",
        description: `Menambahkan produk ${name} ke katalog (Stok awal: ${stk} ${finalUnit})`,
        amount: modal * stk,
        ref_id: newItem.id,
        metadata: { productName: name, stock: stk, unit: finalUnit },
      }).catch(() => {});

      addProductForm.reset();
      setBarcodeFoundSource(null);
      setProductPreview(null);
      setShowAddModal(false);
      showToast(`Produk "${name}" berhasil ditambahkan ke inventaris!`);
    },
  }));

  const [isSearchingBarcode, setIsSearchingBarcode] = createSignal(false);
  const [barcodeFoundSource, setBarcodeFoundSource] = createSignal<
    string | null
  >(null);
  const [productPreview, setProductPreview] = createSignal<{
    imageUrl?: string;
    brand?: string;
    quantity?: string;
    source?: string;
  } | null>(null);

  const handleQueryBarcode = async (barcodeVal?: string) => {
    const code =
      barcodeVal !== undefined
        ? barcodeVal
        : addProductForm.getFieldValue("barcode");
    if (!code || !code.trim()) {
      showToast("Ketik atau scan barcode terlebih dahulu!");
      return;
    }

    setIsSearchingBarcode(true);
    setBarcodeFoundSource(null);
    setProductPreview(null);
    try {
      const res = await lookupProductDetails(code.trim());
      if (res) {
        addProductForm.setFieldValue("name", res.name);
        addProductForm.setFieldValue("barcode", res.barcode);
        addProductForm.setFieldValue("category", res.category);
        addProductForm.setFieldValue("visualType", res.visualType);
        addProductForm.setFieldValue("unit", res.unit);
        addProductForm.setFieldValue(
          "modalPrice",
          String(res.suggestedModalPrice)
        );
        addProductForm.setFieldValue(
          "sellPrice",
          String(res.suggestedSellPrice)
        );
        addProductForm.setFieldValue("stepSize", String(res.stepSize));
        addProductForm.setFieldValue("minSafeStock", String(res.minSafeStock));
        if (res.categories && res.categories.length > 0) {
          addProductForm.setFieldValue("categories", res.categories);
        } else {
          addProductForm.setFieldValue("categories", []);
        }
        if (res.imageUrl) {
          addProductForm.setFieldValue("imageUrl", res.imageUrl);
        } else {
          addProductForm.setFieldValue("imageUrl", "");
        }
        if (res.brand) {
          addProductForm.setFieldValue(
            "supplierName",
            `Distributor ${res.brand}`
          );
        }
        setBarcodeFoundSource(res.source);
        setProductPreview({
          imageUrl: res.imageUrl,
          brand: res.brand,
          quantity: res.rawQuantity,
          source: res.source,
        });
        showToast(`Ditemukan dari ${res.source}: ${res.name}`);
      } else {
        showToast(
          "Barcode tidak ditemukan di katalog lokal / Open Food Facts / UPC. Silakan lengkapi manual."
        );
      }
    } catch (err) {
      console.warn("[ProdukPage] Lookup barcode error:", err);
      showToast("Gagal menghubungi server database barcode.");
    } finally {
      setIsSearchingBarcode(false);
    }
  };

  const handleScanBarcodeForAdd = async () => {
    showToast("Membuka scanner kamera...");
    const scanned = await scanBarcode({
      onPermissionDenied: () => {
        showNotification({
          title: "Izin Kamera Diperlukan",
          message:
            "Izin kamera belum aktif di HP Anda. Silakan buka Pengaturan HP untuk mengaktifkan izin kamera agar scanner barcode dapat berjalan.",
          tone: "warning",
          actionLabel: "Buka Pengaturan HP",
          onAction: () => {
            openAppSettings();
          },
          secondaryActionLabel: "Tutup",
        });
      },
    });
    if (scanned) {
      addProductForm.setFieldValue("barcode", scanned);
      await handleQueryBarcode(scanned);
    } else {
      if (!isAndroidMobile()) {
        const manualCode = window.prompt(
          "Pindai Barcode (Desktop): Masukkan angka barcode (contoh: 89988661100):"
        );
        if (manualCode) {
          addProductForm.setFieldValue("barcode", manualCode.trim());
          await handleQueryBarcode(manualCode.trim());
        }
      }
    }
  };

  const handleMainScan = async () => {
    let scanned = await scanBarcode({
      onPermissionDenied: () => {
        showNotification({
          title: "Izin Kamera Diperlukan",
          message:
            "Izin kamera belum aktif di HP Anda. Silakan buka Pengaturan HP untuk mengaktifkan izin kamera agar scanner barcode dapat berjalan.",
          tone: "warning",
          actionLabel: "Buka Pengaturan HP",
          onAction: () => {
            openAppSettings();
          },
          secondaryActionLabel: "Tutup",
        });
      },
    });
    if (!scanned && !isAndroidMobile()) {
      const input = window.prompt(
        "Pindai Barcode Sembako: Masukkan angka barcode produk:"
      );
      if (input) scanned = input.trim();
    }

    if (!scanned) return;

    const existing = products().find(
      (p) => p.barcode === scanned || p.sku === scanned
    );
    if (existing) {
      setSearchQuery(existing.name);
      showToast(
        `Produk ditemukan di inventaris: ${existing.name} (Stok: ${existing.stock} ${existing.unit})`
      );
    } else {
      setShowAddModal(true);
      addProductForm.reset();
      addProductForm.setFieldValue("barcode", scanned);
      await handleQueryBarcode(scanned);
    }
  };

  // Debounce maps untuk update stok produk (delay 3 detik agar tidak spam request berulang)
  const stockDebounceTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const pendingStockUpdates = new Map<string, number>();

  const adjustStock = (
    id: string,
    delta: number,
    immediate: boolean = false
  ) => {
    let finalStock = 0;
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          finalStock = Math.max(0, p.stock + delta);
          return { ...p, stock: finalStock };
        }
        return p;
      })
    );

    pendingStockUpdates.set(id, finalStock);

    const existingTimer = stockDebounceTimers.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      stockDebounceTimers.delete(id);
    }

    if (immediate) {
      const stockToUpdate = pendingStockUpdates.get(id);
      pendingStockUpdates.delete(id);
      if (stockToUpdate !== undefined) {
        updateData(
          "barang",
          { id: `eq.${id}` },
          { stock: stockToUpdate }
        ).catch((err) => console.warn("[ProdukPage] Update stock failed:", err));
      }
      return;
    }

    const timer = setTimeout(() => {
      stockDebounceTimers.delete(id);
      const stockToUpdate = pendingStockUpdates.get(id);
      pendingStockUpdates.delete(id);

      if (stockToUpdate !== undefined) {
        updateData(
          "barang",
          { id: `eq.${id}` },
          { stock: stockToUpdate }
        ).catch((err) =>
          console.warn("[ProdukPage] Debounced update stock failed:", err)
        );
      }
    }, 3000);

    stockDebounceTimers.set(id, timer);
  };

  onCleanup(() => {
    stockDebounceTimers.forEach((timer, id) => {
      clearTimeout(timer);
      const stockToUpdate = pendingStockUpdates.get(id);
      if (stockToUpdate !== undefined) {
        updateData(
          "barang",
          { id: `eq.${id}` },
          { stock: stockToUpdate }
        ).catch((err) =>
          console.warn("[ProdukPage] Flush pending stock update failed:", err)
        );
      }
    });
    stockDebounceTimers.clear();
    pendingStockUpdates.clear();
  });

  const handleOpenKulak = (prod: InventoryProduct) => {
    setKulakanProduct(prod);
    setKulakQty(Math.max(10, prod.minSafeStock * 2));
  };

  const handleConfirmKulak = (e: Event) => {
    e.preventDefault();
    const prod = kulakanProduct();
    if (!prod) return;
    adjustStock(prod.id, kulakQty(), true);
    setKulakanProduct(null);
    showToast(
      `Stok ${prod.name} bertambah +${kulakQty()} ${prod.unit} dari ${prod.supplierName}`
    );
  };

  const handleSaveEdit = (e: Event) => {
    e.preventDefault();
    const prod = editingProduct();
    if (!prod) return;

    const derivedCategory: InventoryProduct["category"] =
      prod.visualType === "beras" ||
      (prod.categories || []).some((c) => c.toLowerCase().includes("beras"))
        ? "beras"
        : prod.visualType === "indomie" ||
          (prod.categories || []).some((c) => c.toLowerCase().includes("mie"))
        ? "mie"
        : prod.visualType === "gas" ||
          (prod.categories || []).some((c) => c.toLowerCase().includes("gas"))
        ? "gas"
        : prod.category || "dapur";

    const updatedProd = { ...prod, category: derivedCategory };
    setProducts((prev) => prev.map((p) => (p.id === prod.id ? updatedProd : p)));

    const updatePayload: Record<string, any> = {
      name: updatedProd.name,
      sku: updatedProd.sku,
      barcode: updatedProd.barcode,
      category: updatedProd.category,
      visual_type: updatedProd.visualType,
      harga_beli: updatedProd.modalPrice,
      harga_jual: updatedProd.sellPrice,
      stock: updatedProd.stock,
      min_stock: updatedProd.minSafeStock,
      unit: updatedProd.unit,
      step_size: updatedProd.stepSize,
      supplier: updatedProd.supplierName,
      categories: updatedProd.categories,
      image_url: updatedProd.imageUrl,
    };

    updateData(
      "barang",
      { id: `eq.${prod.id}` },
      updatePayload
    ).catch((err) => {
      if (String(err).includes("categories")) {
        const { categories: _omit, ...rest } = updatePayload;
        updateData("barang", { id: `eq.${prod.id}` }, rest).catch((e) =>
          console.warn("[ProdukPage] Retry update failed:", e)
        );
      } else {
        console.warn("[ProdukPage] Update product failed:", err);
      }
    });

    setEditingProduct(null);
    showToast(`Data produk "${prod.name}" berhasil diperbarui!`);
  };

  return (
    <div class="produk-page">
      {/* CARD 1: Inventaris Sembako Header Summary */}
      <ProdukHeaderSummary
        products={products}
        criticalProducts={criticalProducts}
        assetDisplay={assetDisplay}
        isSyncing={isSyncing}
        onRefresh={handleRefresh}
        onOpenAddModal={() => setShowAddModal(true)}
        onMainScan={handleMainScan}
        onFilterCritical={() => setActiveFilter("kritis")}
      />

      {/* SECTION 2: Mendesak! Kulakan Hari Ini */}
      <ProdukMendesakSection
        criticalProducts={criticalProducts}
        onOpenKulak={handleOpenKulak}
      />

      {/* Search Box & Category Filters */}
      <ProdukFilterBar
        totalCount={() => products().length}
        criticalCount={() => criticalProducts().length}
        berasCount={berasCount}
        dapurCount={dapurCount}
      />

      {/* Product Inventory Cards List */}
      <div class="produk-cards-list">
        <Show
          when={filteredProducts().length > 0}
          fallback={
            <div class="produk-empty-card">
              <h3 class="produk-empty-title">
                {searchQuery()
                  ? "Produk Tidak Ditemukan"
                  : "Belum Ada Produk di Inventaris"}
              </h3>
              <p style="font-size: 12px; color: #64748b; margin: 0 0 16px;">
                {searchQuery()
                  ? `Tidak ada barang yang cocok dengan kata kunci "${searchQuery()}"`
                  : "Tekan tombol '+ Tambah Produk' di atas untuk mulai mengisi stok."}
              </p>
              <Show when={!searchQuery()}>
                <button
                  type="button"
                  class="simpan-kasbon-btn"
                  style="margin: 0 auto; display: inline-flex;"
                  onClick={() => setShowAddModal(true)}
                >
                  + Tambah Produk Sekarang
                </button>
              </Show>
            </div>
          }
        >
          <For each={filteredProducts()}>
            {(prod, index) => (
              <ProdukItemCard
                product={prod}
                index={index()}
                onAdjustStock={adjustStock}
                onEdit={(p) => setEditingProduct(p)}
                onOpenKulak={handleOpenKulak}
              />
            )}
          </For>
        </Show>
      </div>

      {/* Floating Dark Kulakan Summary Bar */}
      <ProdukDarkBottomBar
        criticalProducts={criticalProducts}
        onOpenKulak={handleOpenKulak}
      />

      {/* Modal Catat Kulakan / Restock */}
      <ProdukKulakModal
        product={kulakanProduct}
        onClose={() => setKulakanProduct(null)}
        kulakQty={kulakQty}
        setKulakQty={setKulakQty}
        onConfirm={handleConfirmKulak}
      />

      {/* Modal Tambah Produk Baru */}
      <ProdukAddModal
        show={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setProductPreview(null);
        }}
        form={addProductForm}
        suppliers={suppliers}
        isSearchingBarcode={isSearchingBarcode}
        barcodeFoundSource={barcodeFoundSource}
        productPreview={productPreview}
        onQueryBarcode={handleQueryBarcode}
        onScanBarcode={handleScanBarcodeForAdd}
      />

      {/* Modal Ubah Produk */}
      <ProdukEditModal
        product={editingProduct}
        setProduct={setEditingProduct}
        suppliers={suppliers}
        onClose={() => setEditingProduct(null)}
        onSave={handleSaveEdit}
      />
    </div>
  );
}
