import { createMemo, createSignal, onMount, Show } from "solid-js";
import {
  formatRupiah,
  KasirSaleTransaction,
  useKasbonStore,
} from "../store/kasbonStore";
import { useI18n } from "../i18n";
import {
  scanBarcode,
  openAppSettings,
  lookupProductDetails,
  isAndroidMobile,
} from "../services/scanner";
import {
  printReceiptThermal,
  scanPrinters,
  connectPrinter,
  disconnectPrinter,
  isPrinterConnected,
  getConnectedPrinterName,
  BtDevice,
  ReceiptData,
} from "../services/printer";
import {
  kasirCart as items,
  setKasirCart as setItems,
  kasirItemSearch as itemSearch,
  setKasirItemSearch as setItemSearch,
  kasirSelectedCategory as selectedCategory,
  kasirPaymentMethod as paymentMethod,
  kasirCashReceived as cashReceived,
  setKasirCashReceived as setCashReceived,
  kasirIsGeneralBuyer as isGeneralBuyer,
  kasirSendWa as sendWa,
  kasirLastReceipt as lastReceipt,
  setKasirLastReceipt as setLastReceipt,
  kasirManualName as manualName,
  setKasirManualName as setManualName,
  kasirManualPrice as manualPrice,
  setKasirManualPrice as setManualPrice,
  kasirManualUnit as manualUnit,
  resetKasirOrder,
} from "../store/uiState";
import {
  KasirHeaderBar,
  KasirQuickChips,
  KasirCartList,
  KasirManualItemForm,
  KasirCustomerSection,
  KasirPaymentSection,
  KasirHistorySection,
  KasirReceiptModal,
  KasirPrinterModal,
  KasirBottomSummary,
} from "./kasir";

export default function KasirPage() {
  const { t } = useI18n();
  const {
    catalog,
    inventoryProducts,
    customers,
    selectedCustomerId,
    setSelectedCustomerId,
    addKasbonTransaction,
    kasirSales,
    addKasirSale,
    showToast,
    showNotification,
    syncWarungStoreWithDb,
    currentUser,
    currentTokoName,
  } = useKasbonStore();

  const [isPrinting, setIsPrinting] = createSignal(false);
  const [printerConnected, setPrinterConnected] = createSignal<string | null>(
    getConnectedPrinterName()
  );
  const [showPrinterModal, setShowPrinterModal] = createSignal(false);
  const [scannedPrinters, setScannedPrinters] = createSignal<BtDevice[]>([]);
  const [isScanningPrinters, setIsScanningPrinters] = createSignal(false);
  const [connectingId, setConnectingId] = createSignal<string | null>(null);

  const [showManualForm, setShowManualForm] = createSignal(false);
  const [showCustomerPicker, setShowCustomerPicker] = createSignal(false);

  onMount(() => {
    syncWarungStoreWithDb();
    isPrinterConnected().then((connected) => {
      if (connected) {
        setPrinterConnected(getConnectedPrinterName() || "Printer Thermal");
      }
    });
  });

  const selectedCustomer = createMemo(
    () =>
      customers().find((c) => c.id === selectedCustomerId()) || customers()[0]
  );

  const totalBelanja = createMemo(() =>
    items().reduce((acc, item) => acc + item.unitPrice * item.qty, 0)
  );

  const selisihBayar = createMemo(() => {
    if (paymentMethod() === "qris") return 0;
    return cashReceived() - totalBelanja();
  });

  const filteredCatalog = createMemo(() => {
    const q = itemSearch().trim().toLowerCase();
    return catalog().filter((c) => {
      const matchCat =
        selectedCategory() === "semua" || c.category === selectedCategory();
      const matchQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        ((c as any).barcode && (c as any).barcode.toLowerCase().includes(q)) ||
        ((c as any).sku && (c as any).sku.toLowerCase().includes(q));
      return matchCat && matchQ;
    });
  });

  const todayOmzet = createMemo(() =>
    kasirSales().reduce((sum, s) => sum + s.totalBelanja, 0)
  );

  const getProductStock = (id: string): number => {
    const c = catalog().find((x) => x.id === id);
    if (c && c.stock !== undefined) return c.stock;
    const inv = inventoryProducts().find((x) => x.id === id);
    if (inv && inv.stock !== undefined) return inv.stock;
    return 999999;
  };

  const updateQty = (id: string, delta: number) => {
    if (delta > 0) {
      const maxStock = getProductStock(id);
      const existing = items().find((it) => it.id === id);
      const currentQty = existing ? existing.qty : 0;
      if (currentQty + delta > maxStock) {
        showToast(
          `Stok tidak mencukupi (tersedia: ${maxStock} ${existing?.unit || "pcs"})!`
        );
        return;
      }
    }

    setItems((prev) =>
      prev
        .map((it) =>
          it.id === id ? { ...it, qty: Math.max(0, it.qty + delta) } : it
        )
        .filter((it) => it.qty > 0)
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const quickAddItem = (catalogId: string) => {
    const found = catalog().find((c) => c.id === catalogId);
    if (!found) return;

    const maxStock = getProductStock(catalogId);
    if (maxStock <= 0) {
      showToast(`Stok ${found.name} habis (0 ${found.unit || "pcs"})!`);
      return;
    }

    const existing = items().find((it) => it.id === catalogId);
    const currentQty = existing ? existing.qty : 0;
    if (currentQty >= maxStock) {
      showToast(
        `Stok ${found.name} tidak mencukupi (tersedia: ${maxStock} ${found.unit || "pcs"})!`
      );
      return;
    }

    setItems((prev) => {
      if (existing) {
        return prev.map((it) =>
          it.id === catalogId ? { ...it, qty: it.qty + 1 } : it
        );
      }
      return [...prev, { ...found, qty: 1 }];
    });
    setItemSearch("");
  };

  const handleBarcodeScan = async () => {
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
        "Pindai Barcode Kasir (Desktop): Masukkan angka barcode produk:"
      );
      if (input) scanned = input.trim();
    }
    if (!scanned) return;

    const found = inventoryProducts().find(
      (p) => p.barcode === scanned || p.sku.toLowerCase() === scanned.toLowerCase()
    );

    if (found) {
      const maxStock = found.stock ?? 999999;
      if (maxStock <= 0) {
        showToast(`Stok ${found.name} habis (0 ${found.unit})!`);
        return;
      }

      const existing = items().find((it) => it.id === found.id);
      const currentQty = existing ? existing.qty : 0;
      if (currentQty >= maxStock) {
        showToast(
          `Stok ${found.name} tidak mencukupi (tersedia: ${maxStock} ${found.unit})!`
        );
        return;
      }

      setItems((prev) => {
        if (existing) {
          return prev.map((it) =>
            it.id === found.id ? { ...it, qty: it.qty + 1 } : it
          );
        }
        return [
          ...prev,
          {
            id: found.id,
            name: found.name,
            unitPrice: found.sellPrice,
            unit: found.unit,
            qty: 1,
            iconType:
              found.visualType === "beras"
                ? "rice"
                : found.visualType === "minyak"
                ? "oil"
                : found.visualType === "telur"
                ? "egg"
                : found.visualType === "gula"
                ? "sugar"
                : "custom",
          },
        ];
      });
      showToast(`+1 ${found.name} (Tersedia: ${maxStock - (currentQty + 1)})`);
      return;
    }

    showToast(`Mencari barcode ${scanned} di database eksternal...`);
    const ext = await lookupProductDetails(scanned);
    if (ext) {
      setItems((prev) => [
        ...prev,
        {
          id: `ext-${Date.now()}`,
          name: ext.name,
          unitPrice: ext.suggestedSellPrice,
          unit: ext.unit,
          qty: 1,
          iconType:
            ext.visualType === "beras"
              ? "rice"
              : ext.visualType === "minyak"
              ? "oil"
              : ext.visualType === "telur"
              ? "egg"
              : ext.visualType === "gula"
              ? "sugar"
              : "custom",
        },
      ]);
      showToast(`Ditemukan dari ${ext.source}: +1 ${ext.name}`);
    } else {
      showToast(`Barcode ${scanned} tidak ditemukan di database manapun.`);
    }
  };

  const handleAddManualItem = (e: Event) => {
    e.preventDefault();
    const name = manualName().trim();
    const price = parseInt(manualPrice().replace(/\D/g, ""), 10);
    if (!name || isNaN(price) || price <= 0) return;

    setItems((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        name,
        unitPrice: price,
        unit: manualUnit() || "pcs",
        qty: 1,
        iconType: "custom",
      },
    ]);
    setManualName("");
    setManualPrice("");
    setShowManualForm(false);
  };

  const handleProcessSale = () => {
    if (items().length === 0) {
      showToast("Keranjang kasir masih kosong");
      return;
    }

    if (paymentMethod() === "kasbon" || selisihBayar() < 0) {
      const cust = selectedCustomer();
      if (!cust) {
        showToast("Pilih pelanggan untuk mencatat transaksi kasbon");
        return;
      }
      const dp =
        paymentMethod() === "kasbon"
          ? Math.min(cashReceived(), totalBelanja())
          : Math.max(0, cashReceived());
      const sisa = Math.max(0, totalBelanja() - dp);

      const now = new Date();
      const d7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const d7Label = `${d7.getDate()} ${d7.toLocaleString("id-ID", { month: "short" })}`;

      addKasbonTransaction(cust.id, {
        dueDate: d7Label,
        dueDateLabel: "1 Minggu",
        items: items(),
        totalBelanja: totalBelanja(),
        dpAmount: dp,
        sisaKasbon: sisa,
        note: "Dicatat langsung dari Kasir Warung",
        sendWa: sendWa(),
      });

      const sale = addKasirSale({
        customerName: cust.name,
        method: "kasbon",
        items: items(),
        totalBelanja: totalBelanja(),
        cashReceived: dp,
        changeAmount: 0,
      });

      setLastReceipt(sale);
      setItems([]);
      setCashReceived(0);
      showToast(
        `Transaksi selesai! Sisa ${formatRupiah(sisa)} masuk Buku Kasbon ${cust.name}`
      );
      return;
    }

    const sale = addKasirSale({
      customerName: isGeneralBuyer()
        ? "Pembeli Umum"
        : (selectedCustomer()?.name || "Pembeli Umum"),
      method: paymentMethod(),
      items: items(),
      totalBelanja: totalBelanja(),
      cashReceived:
        paymentMethod() === "qris" ? totalBelanja() : cashReceived(),
      changeAmount: Math.max(0, selisihBayar()),
    });

    setLastReceipt(sale);
    setItems([]);
    setCashReceived(0);
    showToast(`Transaksi ${sale.invoiceNo} berhasil dibayar!`);
  };

  const handleScanPrinters = async () => {
    setIsScanningPrinters(true);
    try {
      const devices = await scanPrinters();
      setScannedPrinters(devices);
      if (devices.length === 0) {
        showToast("Tidak ada printer Bluetooth ditemukan.");
      }
    } catch (err: any) {
      showToast(`Scan printer gagal: ${err?.message || err}`);
    } finally {
      setIsScanningPrinters(false);
    }
  };

  const handleConnectPrinter = async (dev: BtDevice) => {
    setConnectingId(dev.id);
    try {
      await connectPrinter(dev.id);
      setPrinterConnected(dev.name || dev.id);
      showToast(`Terhubung ke ${dev.name || dev.id}`);
      setShowPrinterModal(false);
    } catch (err: any) {
      showToast(`Gagal menyambung printer: ${err?.message || err}`);
    } finally {
      setConnectingId(null);
    }
  };

  const handleDisconnectPrinter = async () => {
    try {
      await disconnectPrinter();
      setPrinterConnected(null);
      showToast("Printer Bluetooth berhasil diputus.");
    } catch (err: any) {
      showToast(`Gagal memutus printer: ${err?.message || err}`);
    }
  };

  const handlePrintReceipt = async (receipt: KasirSaleTransaction) => {
    setIsPrinting(true);
    try {
      const today = new Date().toLocaleDateString("id-ID");
      const receiptData: ReceiptData = {
        transactionId: receipt.invoiceNo,
        date: `${today} ${receipt.time}`,
        cashier: currentUser()?.fullname || currentUser()?.username || "Kasir Utama",
        customerName: receipt.customerName,
        paymentMethod: receipt.method.toUpperCase(),
        items: receipt.items.map((it) => ({
          name: it.name,
          sku: it.id,
          price: it.unitPrice,
          quantity: it.qty,
          unit: it.unit,
        })),
        subtotal: receipt.totalBelanja,
        total: receipt.totalBelanja,
        cashPaid: receipt.cashReceived,
        change: receipt.changeAmount,
        storeName: currentTokoName() || "Warung Saya",
        storeAddress: "Aplikasi POS Warungku",
        storePhone: "",
        notes: receipt.method === "kasbon" ? "Kasbon Warungku" : undefined,
      };

      const result = await printReceiptThermal(receiptData);
      if (result.success) {
        if (result.method === "bluetooth") {
          showToast(`Berhasil mencetak ke ${printerConnected() || "Printer Thermal"}!`);
        } else {
          showToast("Membuka dialog cetak thermal (USB/Sistem)...");
        }
      } else {
        showToast(result.message || "Gagal mencetak struk.");
      }
    } catch (err: any) {
      showToast(`Gagal print: ${err?.message || err}`);
    } finally {
      setIsPrinting(false);
    }
  };

  const handleResetNewOrder = () => {
    resetKasirOrder();
  };

  return (
    <div class="kasbon-page">
      {/* Subheader Row */}
      <KasirHeaderBar
        salesCount={() => kasirSales().length}
        printerConnected={printerConnected}
        onOpenPrinterModal={() => {
          setShowPrinterModal(true);
          if (!printerConnected() && scannedPrinters().length === 0) {
            handleScanPrinters();
          }
        }}
      />

      {/* Main Heading */}
      <div class="page-heading">
        <h1>{t("kasir.pageTitle")}</h1>
        <p>{t("kasir.pageSubtitle")}</p>
      </div>

      {/* CARD 1: Daftar Belanjaan Sembako */}
      <section class="wb-card">
        <div class="wb-card-header">
          <div class="wb-card-title-group">
            <div class="section-icon section-icon-green">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"
                  stroke="#0b6644"
                  stroke-width="2"
                />
                <line
                  x1="3"
                  y1="6"
                  x2="21"
                  y2="6"
                  stroke="#0b6644"
                  stroke-width="2"
                />
                <path
                  d="M16 10a4 4 0 0 1-8 0"
                  stroke="#0b6644"
                  stroke-width="2"
                />
              </svg>
            </div>
            <h2>{t("kasir.groceryList")}</h2>
          </div>

          <div class="kasir-header-badges">
            <Show when={items().length > 0}>
              <button
                type="button"
                class="reset-cart-link"
                onClick={() => setItems([])}
              >
                Reset
              </button>
            </Show>
            <span class="badge-count">{items().length} {t("kasir.itemsUnit")}</span>
          </div>
        </div>

        <KasirQuickChips
          catalog={catalog}
          filteredCatalog={filteredCatalog}
          getProductStock={getProductStock}
          onQuickAddItem={quickAddItem}
          onBarcodeScan={handleBarcodeScan}
        />

        <KasirCartList
          getProductStock={getProductStock}
          onUpdateQty={updateQty}
          onRemoveItem={removeItem}
        />

        <KasirManualItemForm
          showForm={showManualForm}
          onToggleForm={() => setShowManualForm(!showManualForm())}
          onSubmit={handleAddManualItem}
        />
      </section>

      {/* CARD 2: Pelanggan / Tetangga */}
      <KasirCustomerSection
        customers={customers}
        selectedCustomer={selectedCustomer}
        showCustomerPicker={showCustomerPicker}
        onToggleCustomerPicker={() => setShowCustomerPicker(!showCustomerPicker())}
        onSelectCustomer={(id) => {
          setSelectedCustomerId(id);
          setShowCustomerPicker(false);
        }}
      />

      {/* CARD 3: Pembayaran & Kembalian */}
      <KasirPaymentSection
        totalBelanja={totalBelanja}
        selisihBayar={selisihBayar}
        selectedCustomer={selectedCustomer}
      />

      {/* CARD 4: Riwayat Kasir Hari Ini */}
      <KasirHistorySection
        kasirSales={kasirSales}
        todayOmzet={todayOmzet}
      />

      {/* Modal Struk Selesai */}
      <KasirReceiptModal
        receipt={lastReceipt}
        currentTokoName={currentTokoName}
        cashierName={() => currentUser()?.fullname || currentUser()?.username || "Kasir Utama"}
        isPrinting={isPrinting}
        onPrintReceipt={handlePrintReceipt}
        onOpenPrinterModal={() => {
          setShowPrinterModal(true);
          if (!printerConnected() && scannedPrinters().length === 0) {
            handleScanPrinters();
          }
        }}
        onResetNewOrder={handleResetNewOrder}
      />

      {/* Modal Pengaturan Printer Thermal */}
      <KasirPrinterModal
        show={showPrinterModal}
        onClose={() => setShowPrinterModal(false)}
        printerConnected={printerConnected}
        scannedPrinters={scannedPrinters}
        isScanning={isScanningPrinters}
        connectingId={connectingId}
        onScanPrinters={handleScanPrinters}
        onConnectPrinter={handleConnectPrinter}
        onDisconnectPrinter={handleDisconnectPrinter}
      />

      {/* Sticky Bottom Summary CTA */}
      <KasirBottomSummary
        totalBelanja={totalBelanja}
        selisihBayar={selisihBayar}
        onSubmitSale={handleProcessSale}
      />
    </div>
  );
}
