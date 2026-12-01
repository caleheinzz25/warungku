import { createStore, useSelector } from "@tanstack/solid-store";
import { queryClient } from "../lib/queryClient";
import {
  insertData,
  updateData,
  selectData,
  getCurrentTokoId,
  getCurrentTokoName,
  getSessionUser,
  clearSessionUser,
  generateUUID,
  getLocalDevStore,
  mapDbBarangToSembako,
  mapDbSaleToKasirSale,
  buildCustomersWithRelations,
  mapDbToInventoryProduct,
  recordActivity,
} from "../services/database";
import { formatRupiah, formatRupiahCompact } from "../utils/formatters";
import type {
  SembakoItem,
  CicilanHistoryEntry,
  KasbonTransaction,
  KasirSaleTransaction,
  CustomerKasbon,
  InventoryProduct,
  ActiveUser,
} from "../types";

// Re-export domain types & mappers for backward compatibility
export type {
  SembakoItem,
  CicilanHistoryEntry,
  KasbonTransaction,
  KasirSaleTransaction,
  CustomerKasbon,
  InventoryProduct,
};
export {
  mapDbBarangToSembako,
  mapDbSaleToKasirSale,
  buildCustomersWithRelations,
  mapDbToInventoryProduct,
  formatRupiah,
  formatRupiahCompact,
};

export const INITIAL_CATALOG: Omit<SembakoItem, "qty">[] = [];
export const CATALOG_SEMBAKO: Omit<SembakoItem, "qty">[] = [];

export type NotificationTone = "info" | "success" | "warning" | "error";

export interface UniversalNotification {
  id: string;
  title?: string;
  message: string;
  tone: NotificationTone;
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export interface WarungStoreState {
  catalog: Omit<SembakoItem, "qty">[];
  inventoryProducts: InventoryProduct[];
  customers: CustomerKasbon[];
  selectedCustomerId: string;
  kasirSales: KasirSaleTransaction[];
  toastMessage: string | null;
  activeNotification: UniversalNotification | null;
  isLoading: boolean;
  isInitialized: boolean;
  lastSyncedAt: number;
  currentUser: ActiveUser | null;
  currentTokoName: string;
}

export const warungStore = createStore<WarungStoreState>({
  catalog: [],
  inventoryProducts: [],
  customers: [],
  selectedCustomerId: "",
  kasirSales: [],
  toastMessage: null,
  activeNotification: null,
  isLoading: true,
  isInitialized: false,
  lastSyncedAt: 0,
  currentUser: getSessionUser(),
  currentTokoName: getCurrentTokoName() || "Warung Saya",
});

let activeNotificationTimer: ReturnType<typeof setTimeout> | null = null;

function inferNotificationTone(msg: string): NotificationTone {
  const lower = msg.toLowerCase();
  if (
    lower.includes("gagal") ||
    lower.includes("error") ||
    lower.includes("kendala") ||
    lower.includes("tidak valid") ||
    lower.includes("tidak ditemukan") ||
    lower.includes("ditolak") ||
    lower.includes("belum terdaftar")
  ) {
    return "error";
  }
  if (
    lower.includes("habis") ||
    lower.includes("wajib") ||
    lower.includes("batas maksimal") ||
    lower.includes("dibatalkan") ||
    lower.includes("dibatasi") ||
    lower.includes("kosong") ||
    lower.includes("terlebih dahulu") ||
    lower.includes("pilih ")
  ) {
    return "warning";
  }
  if (
    lower.includes("berhasil") ||
    lower.includes("selamat datang") ||
    lower.includes("disimpan") ||
    lower.includes("ditautkan") ||
    lower.includes("dihubungkan") ||
    lower.includes("tersinkron") ||
    lower.includes("terhubung") ||
    lower.includes("ditemukan") ||
    lower.includes("disalin")
  ) {
    return "success";
  }
  return "info";
}

export function dismissNotification(id?: string) {
  if (activeNotificationTimer) {
    clearTimeout(activeNotificationTimer);
    activeNotificationTimer = null;
  }
  warungStore.setState((prev) => {
    if (id && prev.activeNotification?.id !== id) return prev;
    return {
      ...prev,
      toastMessage: null,
      activeNotification: null,
    };
  });
}

export function showNotification(
  input:
    | string
    | {
        message: string;
        title?: string;
        tone?: NotificationTone;
        durationMs?: number;
        actionLabel?: string;
        onAction?: () => void;
        secondaryActionLabel?: string;
        onSecondaryAction?: () => void;
      },
) {
  const payload =
    typeof input === "string"
      ? { message: input }
      : input;
  const tone = payload.tone ?? inferNotificationTone(payload.message);
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const durationMs =
    payload.durationMs ?? (payload.actionLabel ? 0 : tone === "error" || tone === "warning" ? 5000 : 3500);

  if (activeNotificationTimer) {
    clearTimeout(activeNotificationTimer);
    activeNotificationTimer = null;
  }

  warungStore.setState((prev) => ({
    ...prev,
    toastMessage: payload.message,
    activeNotification: {
      id,
      title: payload.title,
      message: payload.message,
      tone,
      durationMs,
      actionLabel: payload.actionLabel,
      onAction: payload.onAction,
      secondaryActionLabel: payload.secondaryActionLabel,
      onSecondaryAction: payload.onSecondaryAction,
    },
  }));

  if (durationMs > 0) {
    activeNotificationTimer = setTimeout(() => {
      dismissNotification(id);
    }, durationMs);
  }
}

export function showToast(
  msg: string,
  options?: { title?: string; tone?: NotificationTone; durationMs?: number },
) {
  showNotification({
    message: msg,
    title: options?.title,
    tone: options?.tone,
    durationMs: options?.durationMs,
  });
}

export function deductStock(items: SembakoItem[]) {
  if (!items || items.length === 0) return;

  const qtyMap = new Map<string, number>();
  for (const it of items) {
    if (!it.id || it.id.startsWith("manual-") || !it.qty) continue;
    qtyMap.set(it.id, (qtyMap.get(it.id) || 0) + it.qty);
  }
  if (qtyMap.size === 0) return;

  warungStore.setState((prev) => {
    const nextCatalog = prev.catalog.map((c) => {
      const soldQty = qtyMap.get(c.id);
      if (soldQty) {
        const currentStock = c.stock ?? 0;
        return { ...c, stock: Math.max(0, currentStock - soldQty) };
      }
      return c;
    });

    const nextInventory = prev.inventoryProducts.map((p) => {
      const soldQty = qtyMap.get(p.id);
      if (soldQty) {
        const currentStock = p.stock ?? 0;
        return { ...p, stock: Math.max(0, currentStock - soldQty) };
      }
      return p;
    });

    return {
      ...prev,
      catalog: nextCatalog,
      inventoryProducts: nextInventory,
    };
  });

  for (const [id] of qtyMap.entries()) {
    const prod = warungStore.state.inventoryProducts.find((p) => p.id === id);
    if (prod) {
      updateData(
        "barang",
        { id: `eq.${id}` },
        { stock: prod.stock }
      ).catch((err) =>
        console.warn(`[kasbonStore] Update stock for barang ${id} failed:`, err)
      );
    }
  }
}

export function useKasbonStore() {
  const catalog = useSelector(warungStore, (s) => s.catalog);
  const inventoryProducts = useSelector(warungStore, (s) => s.inventoryProducts);
  const customers = useSelector(warungStore, (s) => s.customers);
  const selectedCustomerId = useSelector(
    warungStore,
    (s) => s.selectedCustomerId
  );
  const kasirSales = useSelector(warungStore, (s) => s.kasirSales);
  const toastMessage = useSelector(warungStore, (s) => s.toastMessage);
  const activeNotification = useSelector(warungStore, (s) => s.activeNotification);
  const isLoading = useSelector(warungStore, (s) => s.isLoading);
  const isInitialized = useSelector(warungStore, (s) => s.isInitialized);
  const currentUser = useSelector(warungStore, (s) => s.currentUser);
  const currentTokoName = useSelector(warungStore, (s) => s.currentTokoName);

  const setCurrentUser = (user: ActiveUser | null) => {
    warungStore.setState((prev) => ({
      ...prev,
      currentUser: user,
      currentTokoName: user?.toko_name || prev.currentTokoName,
    }));
  };

  const logout = () => {
    clearSessionUser();
    warungStore.setState((prev) => ({
      ...prev,
      currentUser: null,
    }));
    showToast("Berhasil keluar dari akun.");
  };

  const setInventoryProducts = (
    updater: (prev: InventoryProduct[]) => InventoryProduct[]
  ) => {
    warungStore.setState((prev) => {
      const nextInv = updater(prev.inventoryProducts);
      const invMap = new Map(nextInv.map((p) => [p.id, p]));
      const nextCat = prev.catalog.map((c) => {
        const inv = invMap.get(c.id);
        if (inv) {
          return {
            ...c,
            name: inv.name,
            unitPrice: inv.sellPrice,
            unit: inv.unit,
            stock: inv.stock,
          };
        }
        return c;
      });
      return {
        ...prev,
        inventoryProducts: nextInv,
        catalog: nextCat,
      };
    });
  };

  const setSelectedCustomerId = (id: string) => {
    warungStore.setState((prev) => ({
      ...prev,
      selectedCustomerId: id,
    }));
  };

  const activeCount = () =>
    customers().filter((c) => c.activeKasbon > 0).length;

  const overdueCount = () =>
    customers().filter((c) => c.dueStatus === "lewat" && c.activeKasbon > 0)
      .length;

  const mendekatiCount = () =>
    customers().filter((c) => c.dueStatus === "mendekati" && c.activeKasbon > 0)
      .length;

  const totalPiutang = () =>
    customers().reduce((sum, c) => sum + c.activeKasbon, 0);

  const addKasbonTransaction = (
    customerId: string,
    tx: Omit<KasbonTransaction, "id" | "date">
  ) => {
    const newTx: KasbonTransaction = {
      ...tx,
      id: generateUUID(),
      date: "Hari ini",
    };

    let updatedKasbon = 0;
    let updatedTotal = 0;
    let updatedCicilan = 0;

    warungStore.setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => {
        if (c.id !== customerId) return c;
        updatedKasbon = c.activeKasbon + tx.sisaKasbon;
        updatedTotal = c.totalInitialKasbon + tx.totalBelanja;
        updatedCicilan = c.paidCicilan + tx.dpAmount;
        return {
          ...c,
          activeKasbon: updatedKasbon,
          totalInitialKasbon: updatedTotal,
          paidCicilan: updatedCicilan,
          dueDate: tx.dueDate,
          dueBadgeText: `Tempo ${tx.dueDate}`,
          txDateLabel: "Belanja baru saja",
          txRightLabel: `${tx.items.length} jenis barang`,
          itemsSummary: tx.items.map((i) => `${i.name}`).join(", "),
          rincianItems: [...tx.items, ...c.rincianItems],
          lastUpdated: "Baru saja",
          note: tx.note || c.note,
          transactions: [newTx, ...c.transactions],
        };
      }),
    }));

    // Async background persistence to backend
    insertData("kasbon_transaksi", {
      id: newTx.id,
      pelanggan_id: customerId,
      toko_id: getCurrentTokoId(),
      date: newTx.date,
      due_date: tx.dueDate,
      due_date_label: tx.dueDateLabel || `Tempo ${tx.dueDate}`,
      total_belanja: tx.totalBelanja,
      dp_amount: tx.dpAmount,
      sisa_kasbon: tx.sisaKasbon,
      note: tx.note || "",
      send_wa: tx.sendWa || false,
      items: tx.items,
    }).catch((err) => console.warn("[kasbonStore] Persist tx failed:", err));

    updateData(
      "pelanggan",
      { id: `eq.${customerId}` },
      {
        active_kasbon: updatedKasbon,
        total_initial_kasbon: updatedTotal,
        paid_cicilan: updatedCicilan,
        due_date: tx.dueDate,
        last_updated: "Baru saja",
      }
    ).catch((err) => console.warn("[kasbonStore] Update pelanggan failed:", err));

    deductStock(tx.items);

    const custObj = customers().find((c) => c.id === customerId);
    recordActivity({
      action_type: "kasbon_baru",
      title: "Tambah Kasbon Pelanggan",
      description: `Mencatat belanja kasbon ${formatRupiah(tx.totalBelanja)} untuk ${custObj?.name || "Pelanggan"} (Sisa: ${formatRupiah(tx.sisaKasbon)})`,
      amount: tx.totalBelanja,
      ref_id: customerId,
      metadata: { customerName: custObj?.name, itemsCount: tx.items.length },
    }).catch(() => {});

    queryClient.invalidateQueries({ queryKey: ["warung-stats"] });
  };

  const payKasbon = (
    customerId: string,
    amount: number,
    method: "tunai" | "qris" = "tunai"
  ) => {
    let remaining = 0;
    let prevCicilan = 0;
    let newEntry: CicilanHistoryEntry = {
      id: generateUUID(),
      type: "cicilan",
      amount,
      methodLabel: method === "qris" ? "QRIS Toko" : "Tunai Warung",
      methodBadgeType: method,
      subtitle:
        method === "qris"
          ? "Scan QRIS dinamis kasir"
          : `Diterima oleh ${getSessionUser()?.fullname || "Kasir"}`,
      dateTime: "Hari ini • Baru saja",
      rightMeta: `Sisa saat itu: ${formatRupiah(0)}`,
    };

    warungStore.setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => {
        if (c.id !== customerId) return c;
        remaining = Math.max(0, c.activeKasbon - amount);
        prevCicilan = c.paidCicilan || 0;
        newEntry = {
          ...newEntry,
          rightMeta: `Sisa saat itu: ${formatRupiah(remaining)}`,
        };
        const status =
          remaining === 0
            ? "lunas"
            : c.dueStatus === "lewat"
            ? "lewat"
            : "aman";
        return {
          ...c,
          activeKasbon: remaining,
          paidCicilan: prevCicilan + amount,
          dueStatus: status,
          dueBadgeText:
            remaining === 0
              ? "Lunas"
              : c.dueBadgeText.replace("Lewat", "Sisa"),
          dueBadgeType: remaining === 0 ? "mint" : c.dueBadgeType,
          borderAccent: remaining === 0 ? "emerald" : c.borderAccent,
          lastCicilLabel: "Hari ini",
          lastUpdated: "Baru saja",
          cicilanHistory: [newEntry, ...c.cicilanHistory],
        };
      }),
    }));

    // Async background persistence to backend
    insertData("kasbon_cicilan", {
      id: newEntry.id,
      pelanggan_id: customerId,
      toko_id: getCurrentTokoId(),
      type: newEntry.type,
      amount: newEntry.amount,
      method_label: newEntry.methodLabel,
      method_badge_type: newEntry.methodBadgeType,
      subtitle: newEntry.subtitle,
      date_time: newEntry.dateTime,
      right_meta: newEntry.rightMeta,
      right_meta_danger: false,
    }).catch((err) => console.warn("[kasbonStore] Persist cicilan failed:", err));

    updateData(
      "pelanggan",
      { id: `eq.${customerId}` },
      {
        active_kasbon: remaining,
        paid_cicilan: prevCicilan + amount,
        last_updated: "Baru saja",
      }
    ).catch((err) => console.warn("[kasbonStore] Update pelanggan failed:", err));

    const targetCust = customers().find((c) => c.id === customerId);
    recordActivity({
      action_type: "kasbon_cicilan",
      title: "Penerimaan Cicilan Kasbon",
      description: `Menerima setoran ${formatRupiah(amount)} dari ${targetCust?.name || "Pelanggan"} (${newEntry.methodLabel})`,
      amount,
      ref_id: customerId,
      metadata: { method: newEntry.methodLabel, customerName: targetCust?.name },
    }).catch(() => {});

    queryClient.invalidateQueries({ queryKey: ["warung-stats"] });
  };

  const addPelanggan = (
    data: {
      name: string;
      rtBlok?: string;
      phone?: string;
      isLangganan?: boolean;
      activeKasbon?: number;
      totalInitialKasbon?: number;
      dueDate?: string;
      dueLimitDate?: string;
      dueStatus?: CustomerKasbon["dueStatus"];
      dueBadgeText?: string;
      dueBadgeType?: CustomerKasbon["dueBadgeType"];
      borderAccent?: CustomerKasbon["borderAccent"];
      addressLabel?: string;
      avatarBg?: string;
      avatarText?: string;
      note?: string;
      initialKasbonItems?: SembakoItem[];
    }
  ) => {
    const id = generateUUID();
    const initials = data.name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

    const rtBlok = data.rtBlok || "RT 01";
    const phone = data.phone || "-";
    const dueDate = data.dueDate || "-";
    const activeKasbon = data.activeKasbon || 0;
    const totalInitialKasbon = data.totalInitialKasbon || 0;

    const initialTx: KasbonTransaction[] =
      data.initialKasbonItems && data.initialKasbonItems.length > 0
        ? [
            {
              id: generateUUID(),
              date: "Hari ini",
              dueDate: dueDate,
              dueDateLabel: `Tempo ${dueDate}`,
              items: data.initialKasbonItems,
              totalBelanja: totalInitialKasbon,
              dpAmount: 0,
              sisaKasbon: activeKasbon,
              note: data.note || "Kasbon awal pembukaan catatan",
              sendWa: true,
            },
          ]
        : [];

    const initialCicilan: CicilanHistoryEntry[] =
      totalInitialKasbon > 0
        ? [
            {
              id: generateUUID(),
              type: "awal",
              amount: totalInitialKasbon,
              methodLabel: "Buka Buku Kasbon",
              methodBadgeType: "awal",
              subtitle: "Total tagihan awal saat dicatat",
              dateTime: "Hari ini • Baru saja",
              rightMeta: `Sisa: ${formatRupiah(activeKasbon)}`,
              rightMetaDanger: true,
            },
          ]
        : [];

    const newCust: CustomerKasbon = {
      ...data,
      id,
      initials,
      displayName: data.name,
      rtBlok,
      phone,
      activeKasbon,
      totalInitialKasbon,
      dueDate,
      addressLabel: data.addressLabel || `Warga ${rtBlok}`,
      isLangganan: data.isLangganan ?? true,
      paidCicilan: 0,
      lastCicilLabel: "Belum dicicil",
      dueStatus: data.dueStatus || "aman",
      dueBadgeText: data.dueBadgeText || `Jatuh Tempo ${dueDate}`,
      dueBadgeType: data.dueBadgeType || "neutral",
      borderAccent: data.borderAccent || "emerald",
      dueLimitDate: data.dueLimitDate || dueDate,
      txCode: `#KB-202410-0${customers().length + 1}`,
      txCreatedDateTime: "Hari ini • Baru saja",
      txCashierName: getSessionUser()?.fullname ? `Kasir (${getSessionUser()?.fullname})` : "Kasir",
      txDateLabel: "Belanja baru saja",
      txRightLabel: data.initialKasbonItems ? `${data.initialKasbonItems.length} jenis barang` : "Belanja awal",
      txRightColor: "green",
      txIconType: "bag",
      itemsSummary: data.initialKasbonItems
        ? data.initialKasbonItems.map((i) => `${i.name} (${i.qty})`).join(", ")
        : "Catatan kasbon baru",
      rincianItems: data.initialKasbonItems || [],
      cicilanHistory: initialCicilan,
      amountLabel: "Total Kasbon",
      amountColor: "danger",
      lastUpdated: "Baru saja",
      avatarBg: data.avatarBg || "#e0e7ff",
      avatarText: data.avatarText || "#4338ca",
      transactions: initialTx,
    };

    warungStore.setState((prev) => ({
      ...prev,
      customers: [newCust, ...prev.customers],
      selectedCustomerId: id,
    }));

    // Async background persistence to backend
    insertData("pelanggan", {
      id: newCust.id,
      name: newCust.name,
      initials: newCust.initials,
      phone: newCust.phone,
      rt_blok: newCust.rtBlok,
      is_langganan: newCust.isLangganan,
      active_kasbon: newCust.activeKasbon,
      total_initial_kasbon: newCust.totalInitialKasbon,
      paid_cicilan: 0,
      due_date: newCust.dueDate,
      due_status: newCust.dueStatus,
      due_badge_text: newCust.dueBadgeText,
      due_badge_type: newCust.dueBadgeType,
      border_accent: newCust.borderAccent,
      avatar_bg: newCust.avatarBg,
      avatar_text: newCust.avatarText,
      note: newCust.note || "",
      toko_id: getCurrentTokoId(),
    }).catch((err) => console.warn("[kasbonStore] Persist customer failed:", err));

    if (initialTx.length > 0) {
      insertData("kasbon_transaksi", {
        id: initialTx[0].id,
        pelanggan_id: newCust.id,
        toko_id: getCurrentTokoId(),
        date: initialTx[0].date,
        due_date: initialTx[0].dueDate,
        due_date_label: initialTx[0].dueDateLabel,
        total_belanja: initialTx[0].totalBelanja,
        dp_amount: 0,
        sisa_kasbon: initialTx[0].sisaKasbon,
        note: initialTx[0].note,
        send_wa: true,
        items: initialTx[0].items,
      }).catch((err) => console.warn("[kasbonStore] Persist init tx failed:", err));
      deductStock(initialTx[0].items);
    }

    if (activeKasbon > 0) {
      recordActivity({
        action_type: "kasbon_baru",
        title: "Pencatatan Kasbon Baru",
        description: `Buka buku kasbon ${formatRupiah(activeKasbon)} untuk ${data.name} (Tempo: ${dueDate})`,
        amount: activeKasbon,
        ref_id: newCust.id,
        metadata: { customerName: data.name, dueDate },
      }).catch(() => {});
    }

    if (initialCicilan.length > 0) {
      insertData("kasbon_cicilan", {
        id: initialCicilan[0].id,
        pelanggan_id: newCust.id,
        toko_id: getCurrentTokoId(),
        type: initialCicilan[0].type,
        amount: initialCicilan[0].amount,
        method_label: initialCicilan[0].methodLabel,
        method_badge_type: initialCicilan[0].methodBadgeType,
        subtitle: initialCicilan[0].subtitle,
        date_time: initialCicilan[0].dateTime,
        right_meta: initialCicilan[0].rightMeta,
        right_meta_danger: true,
      }).catch((err) => console.warn("[kasbonStore] Persist init cicilan failed:", err));
    }

    queryClient.invalidateQueries({ queryKey: ["warung-stats"] });
    return newCust;
  };

  const getCustomer = (id: string) =>
    customers().find((c) => c.id === id);

  const addKasirSale = (sale: Omit<KasirSaleTransaction, "id" | "invoiceNo" | "time">) => {
    const id = generateUUID();
    const createdAt = new Date().toISOString();
    const invoiceNo = `#TX-${createdAt.slice(0, 10).replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`;
    const time = "Baru saja";

    const newSale: KasirSaleTransaction = {
      ...sale,
      id,
      invoiceNo,
      time,
      createdAt,
    };

    warungStore.setState((prev) => ({
      ...prev,
      kasirSales: [newSale, ...prev.kasirSales],
    }));

    // Async background persistence to backend
    insertData("transaksi", {
      id: newSale.id,
      invoice_number: newSale.invoiceNo,
      cashier_name: warungStore.state.currentUser?.fullname || "Kasir",
      customer_name: newSale.customerName,
      total_price: newSale.totalBelanja,
      grand_total: newSale.totalBelanja,
      payment_method: newSale.method,
      cash_received: newSale.cashReceived,
      change_returned: newSale.changeAmount,
      items: newSale.items,
      toko_id: getCurrentTokoId(),
      created_at: createdAt,
    }).catch((err) => console.warn("[kasbonStore] Persist sale failed:", err));

    deductStock(sale.items);

    recordActivity({
      action_type: "pos_sale",
      title: `Transaksi Kasir ${newSale.invoiceNo}`,
      description: `Penjualan ${sale.items.length} jenis sembako (${sale.customerName ? `Pelanggan: ${sale.customerName}` : "Pelanggan Umum"}) via ${sale.method.toUpperCase()}`,
      amount: newSale.totalBelanja,
      ref_id: newSale.invoiceNo,
      metadata: { invoiceNo: newSale.invoiceNo, paymentMethod: sale.method, itemCount: sale.items.length },
    }).catch(() => {});

    queryClient.invalidateQueries({ queryKey: ["warung-stats"] });
    return newSale;
  };

  return {
    catalog,
    inventoryProducts,
    setInventoryProducts,
    customers,
    selectedCustomerId,
    setSelectedCustomerId,
    kasirSales,
    toastMessage,
    activeNotification,
    showNotification,
    dismissNotification,
    isLoading,
    isInitialized,
    currentUser,
    setCurrentUser,
    currentTokoName,
    activeCount,
    overdueCount,
    mendekatiCount,
    totalPiutang,
    addKasbonTransaction,
    payKasbon,
    addPelanggan,
    addCustomer: addPelanggan,
    getCustomer,
    addKasirSale,
    showToast,
    deductStock,
    logout,
    syncWarungStoreWithDb,
  };
}

let isSyncingPromise: Promise<void> | null = null;

export async function syncWarungStoreWithDb(force: boolean = false): Promise<void> {
  // Jika data sudah pernah di-load dari DB dan bukan refresh paksa, gunakan state di memory!
  if (!force && warungStore.state.isInitialized) {
    return;
  }

  // Jika sedang fetch, gabung ke in-flight promise agar tidak duplikasi query
  if (isSyncingPromise) {
    return isSyncingPromise;
  }

  isSyncingPromise = (async () => {
    try {
      const activeTokoId = getCurrentTokoId();
      if (!activeTokoId) {
        // Jika belum ada warung aktif terpilih, kosongkan state demi isolasi data per warung
        warungStore.setState((prev) => ({
          ...prev,
          catalog: [],
          inventory: [],
          sales: [],
          customers: [],
          isInitialized: true,
        }));
        return;
      }
      const tokoFilter = { toko_id: `eq.${activeTokoId}` };

      const [dbBarang, dbCustomers, dbSales, dbKasbonTx, dbCicilan] =
        await Promise.allSettled([
          selectData<any[]>("barang", tokoFilter),
          selectData<any[]>("pelanggan", tokoFilter),
          selectData<any[]>("transaksi", tokoFilter),
          selectData<any[]>("kasbon_transaksi", tokoFilter),
          selectData<any[]>("kasbon_cicilan", tokoFilter),
        ]);

      let newCatalog: Omit<SembakoItem, "qty">[] = [];
      let newInventory: InventoryProduct[] = [];
      if (
        dbBarang.status === "fulfilled" &&
        Array.isArray(dbBarang.value)
      ) {
        newCatalog = dbBarang.value.map(mapDbBarangToSembako);
        newInventory = dbBarang.value.map(mapDbToInventoryProduct);
      } else {
        const fallbackBarang = getLocalDevStore("barang").filter(
          (b) => b.toko_id === activeTokoId
        );
        if (Array.isArray(fallbackBarang)) {
          newCatalog = fallbackBarang.map(mapDbBarangToSembako);
          newInventory = fallbackBarang.map(mapDbToInventoryProduct);
        }
      }

      let newSales: KasirSaleTransaction[] = [];
      if (
        dbSales.status === "fulfilled" &&
        Array.isArray(dbSales.value)
      ) {
        newSales = dbSales.value.map(mapDbSaleToKasirSale);
      } else {
        const fallbackSales = getLocalDevStore("transaksi").filter(
          (s) => s.toko_id === activeTokoId
        );
        if (Array.isArray(fallbackSales)) {
          newSales = fallbackSales.map(mapDbSaleToKasirSale);
        }
      }

      let newCustomers: CustomerKasbon[] = [];
      if (
        dbCustomers.status === "fulfilled" &&
        Array.isArray(dbCustomers.value)
      ) {
        const rawTx =
          dbKasbonTx.status === "fulfilled" && Array.isArray(dbKasbonTx.value)
            ? dbKasbonTx.value
            : [];
        const rawCicilan =
          dbCicilan.status === "fulfilled" && Array.isArray(dbCicilan.value)
            ? dbCicilan.value
            : [];
        newCustomers = buildCustomersWithRelations(
          dbCustomers.value,
          rawTx,
          rawCicilan
        );
      } else {
        const fallbackCust = getLocalDevStore("pelanggan").filter(
          (c) => c.toko_id === activeTokoId
        );
        const rawTx = getLocalDevStore("kasbon_transaksi").filter(
          (t) => t.toko_id === activeTokoId
        );
        const rawCicilan = getLocalDevStore("kasbon_cicilan").filter(
          (ci) => ci.toko_id === activeTokoId
        );
        newCustomers = buildCustomersWithRelations(
          fallbackCust,
          rawTx,
          rawCicilan
        );
      }

      warungStore.setState((prev) => ({
        ...prev,
        catalog: newCatalog,
        inventoryProducts: newInventory,
        customers: newCustomers,
        kasirSales: newSales,
        isLoading: false,
        isInitialized: true,
        lastSyncedAt: Date.now(),
      }));
    } catch (e) {
      console.warn("[kasbonStore] syncWarungStoreWithDb fallback:", e);
      warungStore.setState((prev) => ({
        ...prev,
        isLoading: false,
        isInitialized: true,
      }));
    } finally {
      isSyncingPromise = null;
    }
  })();

  return isSyncingPromise;
}

// Auto-trigger sync with database on client start
if (typeof window !== "undefined") {
  setTimeout(() => {
    syncWarungStoreWithDb().catch(() => {});
  }, 10);

  window.addEventListener("warungku-toko-changed", (e: any) => {
    const detail = e.detail;
    warungStore.setState((prev) => ({
      ...prev,
      currentUser: getSessionUser(),
      currentTokoName: detail?.toko_name || getCurrentTokoName() || prev.currentTokoName,
      isInitialized: false,
    }));
    syncWarungStoreWithDb(true).catch(console.warn);
  });

  window.addEventListener("warungku-session-changed", () => {
    warungStore.setState((prev) => ({
      ...prev,
      currentUser: getSessionUser(),
      currentTokoName: getCurrentTokoName() || prev.currentTokoName,
      isInitialized: false,
    }));
    syncWarungStoreWithDb(true).catch(console.warn);
  });
}
