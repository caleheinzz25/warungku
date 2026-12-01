import { createSignal } from "solid-js";
import type { SembakoItem, KasirSaleTransaction } from "./kasbonStore";

// ==========================================
// 1. KASIR PAGE STATE
// ==========================================
export const [kasirCart, setKasirCart] = createSignal<SembakoItem[]>([]);
export const [kasirItemSearch, setKasirItemSearch] = createSignal("");
export const [kasirSelectedCategory, setKasirSelectedCategory] = createSignal<
  "semua" | "pokok" | "minuman" | "dapur"
>("semua");
export const [kasirPaymentMethod, setKasirPaymentMethod] = createSignal<
  "tunai" | "qris" | "kasbon"
>("tunai");
export const [kasirCashReceived, setKasirCashReceived] = createSignal<number>(0);
export const [kasirIsGeneralBuyer, setKasirIsGeneralBuyer] = createSignal(false);
export const [kasirSendWa, setKasirSendWa] = createSignal(true);
export const [kasirLastReceipt, setKasirLastReceipt] =
  createSignal<KasirSaleTransaction | null>(null);

export const [kasirManualName, setKasirManualName] = createSignal("");
export const [kasirManualPrice, setKasirManualPrice] = createSignal("");
export const [kasirManualUnit, setKasirManualUnit] = createSignal("pcs");

export function resetKasirOrder() {
  setKasirLastReceipt(null);
  setKasirCart([]);
  setKasirCashReceived(0);
  setKasirManualName("");
  setKasirManualPrice("");
}

// ==========================================
// 2. PRODUK PAGE STATE
// ==========================================
export const [produkSearchQuery, setProdukSearchQuery] = createSignal("");
export const [produkActiveFilter, setProdukActiveFilter] = createSignal<
  "semua" | "kritis" | "beras" | "dapur"
>("semua");

// ==========================================
// 3. BUKU KASBON PAGE STATE
// ==========================================
export const [bukuKasbonSearchQuery, setBukuKasbonSearchQuery] =
  createSignal("");
export const [bukuKasbonActiveFilter, setBukuKasbonActiveFilter] = createSignal<
  "semua" | "lewat" | "mendekati"
>("semua");
export const [bukuKasbonSortByUrgent, setBukuKasbonSortByUrgent] =
  createSignal(true);
export const [bukuKasbonShowAllCards, setBukuKasbonShowAllCards] =
  createSignal(false);

// ==========================================
// 4. CATAT KASBON PAGE STATE
// ==========================================
export const [catatKasbonItems, setCatatKasbonItems] = createSignal<
  SembakoItem[]
>([]);
export const [catatKasbonItemSearch, setCatatKasbonItemSearch] =
  createSignal("");
export const [catatKasbonDpAmount, setCatatKasbonDpAmount] =
  createSignal<number>(0);
export const [catatKasbonDueOption, setCatatKasbonDueOption] = createSignal<
  "3hari" | "1minggu" | "gajian" | "custom"
>("1minggu");
export const [catatKasbonCustomDueDate, setCatatKasbonCustomDueDate] =
  createSignal("");
export const [catatKasbonNote, setCatatKasbonNote] = createSignal("");
export const [catatKasbonSendWa, setCatatKasbonSendWa] = createSignal(true);

export function resetCatatKasbonDraft() {
  setCatatKasbonItems([]);
  setCatatKasbonItemSearch("");
  setCatatKasbonDpAmount(0);
  setCatatKasbonDueOption("1minggu");
  setCatatKasbonCustomDueDate("");
  setCatatKasbonNote("");
}

// ==========================================
// 5. STATISTIK PAGE STATE
// ==========================================
export type PeriodFilter =
  | "hari_ini"
  | "7_hari"
  | "bulan_ini"
  | "pilih_tanggal";
export type TopProductSort = "volume" | "margin";

export const [statistikPeriod, setStatistikPeriod] =
  createSignal<PeriodFilter>("7_hari");
export const [statistikTopSort, setStatistikTopSort] =
  createSignal<TopProductSort>("volume");
