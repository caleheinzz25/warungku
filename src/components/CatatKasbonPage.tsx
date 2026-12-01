import { createMemo, createSignal, onMount } from "solid-js";
import { Link, useNavigate } from "@tanstack/solid-router";
import {
  formatRupiah,
  useKasbonStore,
} from "../store/kasbonStore";
import { validateIndonesianPhone } from "../utils/phoneValidation";
import {
  catatKasbonItems as items,
  setCatatKasbonItems as setItems,
  catatKasbonItemSearch as itemSearch,
  setCatatKasbonItemSearch as setItemSearch,
  catatKasbonDpAmount as dpAmount,
  catatKasbonDueOption as dueOption,
  catatKasbonCustomDueDate as customDueDate,
  catatKasbonNote as note,
  catatKasbonSendWa as sendWa,
  resetCatatKasbonDraft,
} from "../store/uiState";
import {
  CatatNewCustomerModal,
  CatatCustomerSection,
  CatatCartSection,
  CatatPaymentSection,
  CatatDueSection,
  CatatWaCard,
  CatatBottomSummary,
} from "./catat-kasbon";
import { useI18n } from "../i18n";

export default function CatatKasbonPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const {
    catalog,
    customers,
    selectedCustomerId,
    setSelectedCustomerId,
    addKasbonTransaction,
    addCustomer,
    showToast,
    syncWarungStoreWithDb,
  } = useKasbonStore();

  onMount(() => {
    syncWarungStoreWithDb();
  });

  const [showCustomerPicker, setShowCustomerPicker] = createSignal(false);
  const [showNewCustomerModal, setShowNewCustomerModal] = createSignal(false);
  const [newCustName, setNewCustName] = createSignal("");
  const [newCustRt, setNewCustRt] = createSignal("");
  const [newCustPhone, setNewCustPhone] = createSignal("");

  const [showManualForm, setShowManualForm] = createSignal(false);
  const [manualName, setManualName] = createSignal("");
  const [manualPrice, setManualPrice] = createSignal("");
  const [manualUnit, setManualUnit] = createSignal("pcs");

  const selectedCustomer = createMemo(
    () =>
      customers().find((c) => c.id === selectedCustomerId()) || customers()[0]
  );

  const totalBelanja = createMemo(() =>
    items().reduce((acc, item) => acc + item.unitPrice * item.qty, 0)
  );

  const totalMasukKasbon = createMemo(() =>
    Math.max(0, totalBelanja() - dpAmount())
  );

  const searchSuggestions = createMemo(() => {
    const q = itemSearch().trim().toLowerCase();
    if (!q) return [];
    return catalog().filter((c) => c.name.toLowerCase().includes(q));
  });

  const getProductStock = (id: string): number => {
    const c = catalog().find((x) => x.id === id);
    if (c && c.stock !== undefined) return c.stock;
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

  const handleCreateCustomer = (e: Event) => {
    e.preventDefault();
    if (!newCustName().trim()) return;

    let cleanCustPhone = newCustPhone().trim();
    if (cleanCustPhone) {
      const check = validateIndonesianPhone(cleanCustPhone);
      if (!check.valid) {
        showToast(check.error || "Nomor WhatsApp pelanggan tidak valid.");
        return;
      }
      cleanCustPhone = check.normalized;
    }

    addCustomer({
      name: newCustName().trim(),
      rtBlok: newCustRt().trim() || "RT 03 / Blok B1",
      phone: cleanCustPhone || "0812-3456-0000",
      isLangganan: true,
    });
    setNewCustName("");
    setNewCustRt("");
    setNewCustPhone("");
    setShowNewCustomerModal(false);
    showToast("Pelanggan baru berhasil ditambahkan");
  };

  const handleSimpanKasbon = () => {
    const cust = selectedCustomer();
    if (!cust) {
      showToast("Pilih atau buat pelanggan terlebih dahulu");
      return;
    }
    if (items().length === 0) {
      showToast("Tambahkan minimal 1 barang belanjaan");
      return;
    }

    const now = new Date();
    const d3 = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const d7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const fmt = (d: Date) =>
      `${d.getDate()} ${d.toLocaleString("id-ID", { month: "short" })}`;

    const dueMap = {
      "3hari": { date: fmt(d3), label: "3 Hari Lagi" },
      "1minggu": { date: fmt(d7), label: "1 Minggu" },
      gajian: { date: "Tanggal 25", label: "Pas Gajian" },
      custom: { date: customDueDate() || fmt(d7), label: "Pilih Tanggal" },
    }[dueOption()];

    addKasbonTransaction(cust.id, {
      dueDate: dueMap.date,
      dueDateLabel: dueMap.label,
      items: items(),
      totalBelanja: totalBelanja(),
      dpAmount: dpAmount(),
      sisaKasbon: totalMasukKasbon(),
      note: note(),
      sendWa: sendWa(),
    });

    showToast(
      `Kasbon ${cust.name} sebesar ${formatRupiah(
        totalMasukKasbon()
      )} berhasil disimpan!`
    );
    resetCatatKasbonDraft();
    navigate({ to: "/buku-kasbon" });
  };

  return (
    <div class="kasbon-page">
      {/* Subheader Navigation Row */}
      <div class="sub-nav-row">
        <Link to="/buku-kasbon" class="back-link-green">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M19 12H5M5 12L12 19M5 12L12 5"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>{t("nav.kasbon")}</span>
        </Link>

        <div class="autosave-pill">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <path
              d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"
              stroke="currentColor"
              stroke-width="2"
            />
            <polyline
              points="17 21 17 13 7 13 7 21"
              stroke="currentColor"
              stroke-width="2"
            />
            <polyline
              points="7 3 7 8 15 8"
              stroke="currentColor"
              stroke-width="2"
            />
          </svg>
          <span>{t("produk.sync")}</span>
        </div>
      </div>

      {/* Main Heading */}
      <div class="page-heading">
        <h1>{t("kasbon.catatTitle")}</h1>
        <p>{t("kasbon.catatSub")}</p>
      </div>

      {/* CARD 1: Pelanggan / Tetangga */}
      <CatatCustomerSection
        customers={customers}
        selectedCustomer={selectedCustomer}
        showCustomerPicker={showCustomerPicker}
        onToggleCustomerPicker={() => setShowCustomerPicker(!showCustomerPicker())}
        onOpenNewCustomerModal={() => setShowNewCustomerModal(true)}
        onSelectCustomer={(id) => {
          setSelectedCustomerId(id);
          setShowCustomerPicker(false);
        }}
      />

      {/* Form Tambah Pelanggan Baru (Modal / Inline) */}
      <CatatNewCustomerModal
        show={showNewCustomerModal}
        onClose={() => setShowNewCustomerModal(false)}
        name={newCustName}
        setName={setNewCustName}
        rt={newCustRt}
        setRt={setNewCustRt}
        phone={newCustPhone}
        setPhone={setNewCustPhone}
        onSubmit={handleCreateCustomer}
      />

      {/* CARD 2: Daftar Belanjaan Sembako */}
      <CatatCartSection
        catalog={catalog}
        searchSuggestions={searchSuggestions}
        getProductStock={getProductStock}
        onQuickAddItem={quickAddItem}
        onUpdateQty={updateQty}
        onRemoveItem={removeItem}
        showManualForm={showManualForm}
        onToggleManualForm={() => setShowManualForm(!showManualForm())}
        manualName={manualName}
        setManualName={setManualName}
        manualPrice={manualPrice}
        setManualPrice={setManualPrice}
        manualUnit={manualUnit}
        setManualUnit={setManualUnit}
        onAddManualItem={handleAddManualItem}
        onBarcodeClick={() => showToast("Scanner barcode siap digunakan")}
      />

      {/* CARD 3: Pembayaran Awal & Kasbon */}
      <CatatPaymentSection
        totalBelanja={totalBelanja}
        totalMasukKasbon={totalMasukKasbon}
      />

      {/* CARD 4: Janji Bayar (Jatuh Tempo) */}
      <CatatDueSection />

      {/* CARD 5: Kirim Nota Kasbon via WhatsApp */}
      <CatatWaCard selectedCustomer={selectedCustomer} />

      {/* Bottom Summary CTA */}
      <CatatBottomSummary
        totalMasukKasbon={totalMasukKasbon}
        onSubmit={handleSimpanKasbon}
      />
    </div>
  );
}
